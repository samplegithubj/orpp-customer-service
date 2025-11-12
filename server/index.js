const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const admin = require('firebase-admin');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Firebase Admin
try {
    // For development, you can use environment variables instead of service account file
    admin.initializeApp({
        credential: admin.credential.cert({
            type: "service_account",
            project_id: process.env.FIREBASE_PROJECT_ID,
            private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
                private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
                    client_email: process.env.FIREBASE_CLIENT_EMAIL,
                    client_id: process.env.FIREBASE_CLIENT_ID,
                    auth_uri: "https://accounts.google.com/o/oauth2/auth",
                    token_uri: "https://oauth2.googleapis.com/token",
                    auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
                    client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
        })
    });
    console.log('✅ Firebase Admin initialized');
} catch (error) {
    console.log('⚠️ Firebase Admin initialization skipped (optional for basic sync)');
}

const db = admin.firestore?.();

// MySQL connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Health check
app.get('/health', async (req, res) => {
    try {
        await pool.execute('SELECT 1');
        const firebaseStatus = db ? 'Connected' : 'Not configured';
        res.json({ status: 'OK', database: 'Connected', firebase: firebaseStatus });
    } catch (error) {
        res.status(500).json({ status: 'Error', database: 'Disconnected', error: error.message });
    }
});

// Initialize database tables
app.get('/init', async (req, res) => {
    try {
        const connection = await pool.getConnection();

        // Create customer_entries table
        await connection.execute(`
        CREATE TABLE IF NOT EXISTS customer_entries (
            id VARCHAR(255) PRIMARY KEY,
                                                     ticket_number INT,
                                                     id_no VARCHAR(50),
                                                     name VARCHAR(255),
                                                     phone_number VARCHAR(20),
                                                     hq_region VARCHAR(100),
                                                     floor VARCHAR(50),
                                                     department VARCHAR(255),
                                                     person_to_see VARCHAR(255),
                                                     reason_for_visit TEXT,
                                                     time_in VARCHAR(10),
                                                     time_out VARCHAR(10),
                                                     date DATE,
                                                     status VARCHAR(50) DEFAULT 'Pending',
                                                     officer_remarks TEXT,
                                                     service_rating INT,
                                                     service_time_minutes INT DEFAULT 0,
                                                     escalated_department VARCHAR(255),
                                                     escalated_person VARCHAR(255),
                                                     escalation_reason TEXT,
                                                     created_at DATETIME,
                                                     updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                                     firebase_id VARCHAR(255),
                                                     INDEX idx_date (date),
                                                     INDEX idx_status (status)
        )
        `);

        // Create observations table
        await connection.execute(`
        CREATE TABLE IF NOT EXISTS observations (
            id INT AUTO_INCREMENT PRIMARY KEY,
            observation_text TEXT NOT NULL,
            date DATE NOT NULL,
            type VARCHAR(50),
                                                 created_by VARCHAR(255),
                                                 created_at DATETIME,
                                                 firebase_id VARCHAR(255),
                                                 INDEX idx_date (date)
        )
        `);

        // Create ticket_counters table
        await connection.execute(`
        CREATE TABLE IF NOT EXISTS ticket_counters (
            id VARCHAR(255) PRIMARY KEY,
                                                    date DATE NOT NULL,
                                                    location VARCHAR(100) NOT NULL,
                                                    used_tickets JSON,
                                                    created_at DATETIME,
                                                    INDEX idx_date_location (date, location)
        )
        `);

        connection.release();
        res.json({ message: 'Database tables initialized successfully' });
    } catch (error) {
        console.error('Database initialization error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Helper function to ensure no undefined values
function sanitizeValue(value) {
    if (value === undefined || value === null) {
        return null;
    }
    return value;
}

// Sync customer entry to MySQL
app.post('/sync/customer-entry', async (req, res) => {
    try {
        const entry = req.body;

        // Create safe values array with explicit null checks
        const values = [
            sanitizeValue(entry.id) || generateMySQLId(),
         sanitizeValue(entry.ticketNumber),
         sanitizeValue(entry.idNo),
         sanitizeValue(entry.name),
         sanitizeValue(entry.phoneNumber),
         sanitizeValue(entry.hqRegion),
         sanitizeValue(entry.floor),
         sanitizeValue(entry.department),
         sanitizeValue(entry.personToSee),
         sanitizeValue(entry.reasonForVisit),
         sanitizeValue(entry.timeIn),
         sanitizeValue(entry.timeOut),
         sanitizeValue(entry.date),
         sanitizeValue(entry.status) || 'Pending',
         sanitizeValue(entry.officerRemarks),
         sanitizeValue(entry.serviceRating),
         sanitizeValue(entry.escalatedDepartment),
         sanitizeValue(entry.escalatedPerson),
         sanitizeValue(entry.escalationReason),
         entry.createdAt ? new Date(entry.createdAt) : new Date(),
         sanitizeValue(entry.firebaseId) || sanitizeValue(entry.id) || generateMySQLId()
        ];

        console.log('Syncing customer entry:', entry.name || 'Unknown');

        const query = `
        INSERT INTO customer_entries (
            id, ticket_number, id_no, name, phone_number, hq_region, floor,
            department, person_to_see, reason_for_visit, time_in, time_out,
            date, status, officer_remarks, service_rating, escalated_department,
            escalated_person, escalation_reason, created_at, firebase_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        ticket_number = VALUES(ticket_number),
         status = VALUES(status),
         time_out = VALUES(time_out),
         officer_remarks = VALUES(officer_remarks),
         service_rating = VALUES(service_rating),
         escalated_department = VALUES(escalated_department),
         escalated_person = VALUES(escalated_person),
         escalation_reason = VALUES(escalation_reason),
         updated_at = CURRENT_TIMESTAMP
         `;

         await pool.execute(query, values);
         console.log('✅ Customer entry synced to MySQL:', entry.name || 'Unknown');
         res.json({ success: true, message: 'Customer entry synced to MySQL' });
    } catch (error) {
        console.error('MySQL sync error:', error);
        console.error('Error details:', error.message);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update existing customer entry (PUT endpoint)
app.put('/sync/customer-entry/:id', async (req, res) => {
    try {
        const entryId = req.params.id;
        const updates = req.body;

        console.log('🔄 Updating customer entry:', entryId, 'Status:', updates.status);

        const query = `
        UPDATE customer_entries
        SET
        status = ?,
        time_out = ?,
        officer_remarks = ?,
        service_rating = ?,
        service_time_minutes = ?,
        updated_at = CURRENT_TIMESTAMP
        WHERE firebase_id = ? OR id = ?
        `;

        const values = [
            sanitizeValue(updates.status),
        sanitizeValue(updates.timeOut),
        sanitizeValue(updates.officerRemarks),
        sanitizeValue(updates.serviceRating),
        sanitizeValue(updates.serviceTimeMinutes),
        entryId,
        entryId
        ];

        const [result] = await pool.execute(query, values);

        if (result.affectedRows === 0) {
            console.log('⚠️ No entry found with ID:', entryId);
            return res.status(404).json({ success: false, error: 'Entry not found' });
        }

        console.log('✅ Customer entry updated in MySQL:', entryId, 'Status:', updates.status);
        res.json({ success: true, message: 'Customer entry updated in MySQL' });
    } catch (error) {
        console.error('MySQL update error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Bulk status updates sync
app.post('/sync/status-updates', async (req, res) => {
    try {
        const updates = req.body;
        console.log('🔄 Bulk status updates received:', updates.length);

        let updatedCount = 0;

        for (const update of updates) {
            try {
                const query = `
                UPDATE customer_entries
                SET
                status = ?,
                time_out = ?,
                officer_remarks = ?,
                service_rating = ?,
                updated_at = CURRENT_TIMESTAMP
                WHERE firebase_id = ?
                `;

                const values = [
                    sanitizeValue(update.status),
         sanitizeValue(update.timeOut),
         sanitizeValue(update.officerRemarks),
         sanitizeValue(update.serviceRating),
         update.firebaseId
                ];

                const [result] = await pool.execute(query, values);
                if (result.affectedRows > 0) {
                    updatedCount++;
                }
            } catch (error) {
                console.error(`❌ Failed to update entry ${update.firebaseId}:`, error.message);
            }
        }

        console.log(`✅ Bulk update completed: ${updatedCount}/${updates.length} entries updated`);
        res.json({ success: true, updated: updatedCount, total: updates.length });
    } catch (error) {
        console.error('Bulk status update error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Sync observation to MySQL
app.post('/sync/observation', async (req, res) => {
    try {
        const observation = req.body;

        const values = [
            sanitizeValue(observation.observationText),
         sanitizeValue(observation.date),
         sanitizeValue(observation.type),
         sanitizeValue(observation.createdBy),
         observation.createdAt ? new Date(observation.createdAt) : new Date(),
         sanitizeValue(observation.firebaseId) || sanitizeValue(observation.id) || generateMySQLId()
        ];

        const query = `
        INSERT INTO observations (
            observation_text, date, type, created_by, created_at, firebase_id
        ) VALUES (?, ?, ?, ?, ?, ?)
        `;

        await pool.execute(query, values);
        console.log('✅ Observation synced to MySQL');
        res.json({ success: true, message: 'Observation synced to MySQL' });
    } catch (error) {
        console.error('MySQL observation sync error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Sync ticket counter to MySQL
app.post('/sync/ticket-counter', async (req, res) => {
    try {
        const counter = req.body;

        const id = `${sanitizeValue(counter.date)}_${sanitizeValue(counter.location)}`;
        const values = [
            id,
            sanitizeValue(counter.date),
         sanitizeValue(counter.location),
         JSON.stringify(counter.used || []),
         new Date()
        ];

        const query = `
        INSERT INTO ticket_counters (id, date, location, used_tickets, created_at)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        used_tickets = VALUES(used_tickets),
         created_at = VALUES(created_at)
         `;

         await pool.execute(query, values);
         console.log('✅ Ticket counter synced to MySQL:', id);
         res.json({ success: true, message: 'Ticket counter synced to MySQL' });
    } catch (error) {
        console.error('MySQL ticket counter sync error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Separate function for handling Firebase updates
async function handleFirebaseUpdate(entry, entryId) {
    try {
        console.log('🔄 Detected update in Firebase:', entry.name || 'Unknown', '- Status:', entry.status);

        const values = [
            entryId,
            sanitizeValue(entry.ticketNumber),
            sanitizeValue(entry.idNo),
            sanitizeValue(entry.name),
            sanitizeValue(entry.phoneNumber),
            sanitizeValue(entry.hqRegion),
            sanitizeValue(entry.floor),
            sanitizeValue(entry.department),
            sanitizeValue(entry.personToSee),
            sanitizeValue(entry.reasonForVisit),
            sanitizeValue(entry.timeIn),
            sanitizeValue(entry.timeOut),
            sanitizeValue(entry.date),
            sanitizeValue(entry.status) || 'Pending',
            sanitizeValue(entry.officerRemarks),
            sanitizeValue(entry.serviceRating),
            sanitizeValue(entry.escalatedDepartment),
            sanitizeValue(entry.escalatedPerson),
            sanitizeValue(entry.escalationReason),
            entry.createdAt ? new Date(entry.createdAt) : new Date(),
            entryId
        ];

        const query = `
        INSERT INTO customer_entries (
            id, ticket_number, id_no, name, phone_number, hq_region, floor,
            department, person_to_see, reason_for_visit, time_in, time_out,
            date, status, officer_remarks, service_rating, escalated_department,
            escalated_person, escalation_reason, created_at, firebase_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        ticket_number = VALUES(ticket_number),
        status = VALUES(status),
        time_out = VALUES(time_out),
        officer_remarks = VALUES(officer_remarks),
        service_rating = VALUES(service_rating),
        escalated_department = VALUES(escalated_department),
        escalated_person = VALUES(escalated_person),
        escalation_reason = VALUES(escalation_reason),
        updated_at = CURRENT_TIMESTAMP
        `;

        await pool.execute(query, values);
        console.log('✅ Updated customer entry in MySQL:', entry.name || 'Unknown', '- Status:', entry.status);
    } catch (error) {
        console.error('❌ Failed to sync update to MySQL:', error.message);
    }
}

// Real-time sync from Firebase to MySQL
async function setupFirebaseListeners() {
    if (!db) {
        console.log('⚠️ Firebase not configured - real-time updates disabled');
        return;
    }

    try {
        console.log('🔍 Setting up Firebase real-time listeners...');

        // Add connection error handling
        db.collection('customerEntries')
        .onSnapshot(
            (snapshot) => {
                snapshot.docChanges().forEach(async (change) => {
                    if (change.type === 'modified') {
                        await handleFirebaseUpdate(change.doc.data(), change.doc.id);
                    }
                });
            },
            (error) => {
                console.error('❌ Firebase listener error:', error);
                // Optional: Implement retry logic here
            }
        );

        console.log('✅ Firebase real-time listeners active');
    } catch (error) {
        console.error('❌ Error setting up Firebase listeners:', error);
    }
}

// Manual sync endpoint for updates
app.post('/sync/updates', async (req, res) => {
    try {
        console.log('🔄 Manual sync triggered');

        if (!db) {
            return res.status(400).json({ success: false, error: 'Firebase not configured' });
        }

        // Get recent updates from Firebase (last 24 hours)
        const twentyFourHoursAgo = new Date();
        twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

        const snapshot = await db.collection('customerEntries')
        .where('updatedAt', '>=', twentyFourHoursAgo)
        .get();

        let syncedCount = 0;

        for (const doc of snapshot.docs) {
            const entry = doc.data();
            const entryId = doc.id;

            try {
                const values = [
                    entryId,
                    sanitizeValue(entry.ticketNumber),
         sanitizeValue(entry.idNo),
         sanitizeValue(entry.name),
         sanitizeValue(entry.phoneNumber),
         sanitizeValue(entry.hqRegion),
         sanitizeValue(entry.floor),
         sanitizeValue(entry.department),
         sanitizeValue(entry.personToSee),
         sanitizeValue(entry.reasonForVisit),
         sanitizeValue(entry.timeIn),
         sanitizeValue(entry.timeOut),
         sanitizeValue(entry.date),
         sanitizeValue(entry.status) || 'Pending',
         sanitizeValue(entry.officerRemarks),
         sanitizeValue(entry.serviceRating),
         sanitizeValue(entry.escalatedDepartment),
         sanitizeValue(entry.escalatedPerson),
         sanitizeValue(entry.escalationReason),
         entry.createdAt ? new Date(entry.createdAt) : new Date(),
         entryId
                ];

                const query = `
                INSERT INTO customer_entries (
                    id, ticket_number, id_no, name, phone_number, hq_region, floor,
                    department, person_to_see, reason_for_visit, time_in, time_out,
                    date, status, officer_remarks, service_rating, escalated_department,
                    escalated_person, escalation_reason, created_at, firebase_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                ticket_number = VALUES(ticket_number),
         status = VALUES(status),
         time_out = VALUES(time_out),
         officer_remarks = VALUES(officer_remarks),
         service_rating = VALUES(service_rating),
         escalated_department = VALUES(escalated_department),
         escalated_person = VALUES(escalated_person),
         escalation_reason = VALUES(escalation_reason),
         updated_at = CURRENT_TIMESTAMP
         `;

         await pool.execute(query, values);
         syncedCount++;
            } catch (error) {
                console.error(`❌ Failed to sync entry ${entryId}:`, error.message);
            }
        }

        console.log(`✅ Manual sync completed: ${syncedCount} entries updated`);
        res.json({ success: true, message: `Synced ${syncedCount} entries` });
    } catch (error) {
        console.error('❌ Manual sync error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

function generateMySQLId() {
    return 'mysql_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`✅ MySQL Sync Server running on port ${PORT}`);
    console.log(`🔍 Health check: http://localhost:${PORT}/health`);
    console.log(`🗃  Init DB: http://localhost:${PORT}/init`);

    // Start Firebase listeners
    setupFirebaseListeners();
});

// Debug endpoint to see what data is being received
app.post('/debug/customer-entry', async (req, res) => {
    console.log('📦 Received data:', JSON.stringify(req.body, null, 2));

    // Check for undefined values
    const hasUndefined = Object.values(req.body).some(val => val === undefined);
    console.log('❓ Contains undefined:', hasUndefined);

    // Show sanitized values
    const sanitized = {};
    Object.entries(req.body).forEach(([key, value]) => {
        sanitized[key] = sanitizeValue(value);
    });
    console.log('🧹 Sanitized data:', JSON.stringify(sanitized, null, 2));

    res.json({
        received: req.body,
        hasUndefined: hasUndefined,
        sanitized: sanitized
    });
});
