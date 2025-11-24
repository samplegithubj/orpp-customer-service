// setup-database.js - Run this once to initialize database
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js';
import { getFirestore, doc, setDoc, serverTimestamp, getDocs, collection } from 'https://www.gstatic.com/firebasejs/9.6.10/firebase-firestore.js';

const firebaseConfig = {
    apiKey: "AIzaSyBQXkCkRrlb8uXuOlfvliabCmoocF18zHw",
    authDomain: "orpp-customer-service.firebaseapp.com",
    projectId: "orpp-customer-service",
    storageBucket: "orpp-customer-service.firebasestorage.app",
    messagingSenderId: "945235769891",
    appId: "1:945235769891:web:60a0c68884f88a4c154f96"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

class DatabaseSetup {
    constructor() {
        this.db = db;
        this.auth = auth;
    }

    // Check if setup has already been run
    async isSetupCompleted() {
        try {
            const usersSnapshot = await getDocs(collection(this.db, 'users'));
            return !usersSnapshot.empty;
        } catch (error) {
            console.error('Error checking setup status:', error);
            return false;
        }
    }

    // Create initial HOD user
    async createHODUser() {
        try {
            const userCredential = await createUserWithEmailAndPassword(
                this.auth,
                'hod@orpp.or.ke',
                'TempHOD123!' // Change this immediately after setup
            );

            const user = userCredential.user;

            const userData = {
                uid: user.uid,
                email: 'hod@orpp.or.ke',
                name: 'Head of Department',
                role: 'HOD',
                department: 'All',
                designation: 'Head of Department',
                permissions: {
                    can_view_analytics: true,
                    can_manage_users: true,
                    can_view_all_customers: true,
                    can_export_reports: true,
                    can_serve_customers: false
                },
                isActive: true,
                createdAt: serverTimestamp(),
                createdBy: 'system'
            };

            await setDoc(doc(this.db, 'users', user.uid), userData);
            console.log('✅ HOD user created successfully');

            return userData;
        } catch (error) {
            console.error('❌ Error creating HOD user:', error);
            throw error;
        }
    }

    // Create serving officers
    async createServingOfficers() {
        const officers = [
            {
                email: 'ict.support@orpp.or.ke',
                password: 'TempICT456!',
                userData: {
                    name: 'ICT Support Officer',
                    role: 'serving_officer',
                    department: 'ICT',
                    designation: 'ICT Support Officer',
                    permissions: {
                        can_view_analytics: false,
                        can_manage_users: false,
                        can_view_all_customers: false,
                        can_export_reports: false,
                        can_serve_customers: true
                    },
                    isActive: true
                }
            },
            {
                email: 'registration@orpp.or.ke',
                password: 'TempREG789!',
                userData: {
                    name: 'Registration Officer',
                    role: 'serving_officer',
                    department: 'Registration',
                    designation: 'Registration Officer',
                    permissions: {
                        can_view_analytics: false,
                        can_manage_users: false,
                        can_view_all_customers: false,
                        can_export_reports: false,
                        can_serve_customers: true
                    },
                    isActive: true
                }
            },
            {
                email: 'field.services@orpp.or.ke',
                password: 'TempFIELD012!',
                userData: {
                    name: 'Field Services Officer',
                    role: 'serving_officer',
                    department: 'Field Services Coordination',
                    designation: 'Field Services Officer',
                    permissions: {
                        can_view_analytics: false,
                        can_manage_users: false,
                        can_view_all_customers: false,
                        can_export_reports: false,
                        can_serve_customers: true
                    },
                    isActive: true
                }
            }
        ];

        const results = [];

        for (const officer of officers) {
            try {
                const userCredential = await createUserWithEmailAndPassword(
                    this.auth,
                    officer.email,
                    officer.password
                );

                const user = userCredential.user;

                const userDoc = {
                    uid: user.uid,
                    email: officer.email,
                    ...officer.userData,
                    createdAt: serverTimestamp(),
                    createdBy: 'system'
                };

                await setDoc(doc(this.db, 'users', user.uid), userDoc);
                console.log(`✅ Officer ${officer.email} created successfully`);
                results.push({ success: true, email: officer.email });

            } catch (error) {
                console.error(`❌ Error creating officer ${officer.email}:`, error);
                results.push({ success: false, email: officer.email, error: error.message });
            }
        }

        return results;
    }

    // Initialize database structure
    async initializeDatabase() {
        console.log('🚀 Starting database initialization...');

        try {
            // Check if setup already completed
            const isSetupDone = await this.isSetupCompleted();
            if (isSetupDone) {
                throw new Error('Database setup has already been completed. Please remove this setup script.');
            }

            // Create HOD user first
            await this.createHODUser();

            // Create serving officers
            await this.createServingOfficers();

            console.log('🎉 Database initialization completed successfully!');

            return {
                success: true,
                message: 'Database initialization completed successfully!',
                users: {
                    hod: 'hod@orpp.or.ke',
                    officers: [
                        'ict.support@orpp.or.ke',
                        'registration@orpp.or.ke',
                        'field.services@orpp.or.ke'
                    ]
                }
            };

        } catch (error) {
            console.error('💥 Database initialization failed:', error);
            throw error;
        }
    }
}

// Create setup page HTML
function createSetupPage() {
    if (document.getElementById('setupPage')) return;

    const setupHTML = `
    <div id="setupPage" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 10000; padding: 20px; display: flex; align-items: center; justify-content: center;">
    <div class="container">
    <div class="row justify-content-center">
    <div class="col-md-6">
    <div class="card shadow-lg">
    <div class="card-header bg-primary text-white text-center">
    <h4><i class="fas fa-database"></i> ORPP Database Setup</h4>
    </div>
    <div class="card-body">
    <p class="text-muted">This will initialize your database with default users and structure.</p>
    <div class="alert alert-warning">
    <strong><i class="fas fa-exclamation-triangle"></i> Warning:</strong>
    This should only be run once! Remove this script after setup.
    </div>
    <div class="alert alert-info">
    <strong><i class="fas fa-info-circle"></i> Note:</strong>
    Temporary passwords will be created. Change them immediately after setup.
    </div>
    <button id="initBtn" class="btn btn-success btn-lg w-100" onclick="runSetup()">
    <i class="fas fa-play"></i> Initialize Database
    </button>
    <div id="setupResult" class="mt-3"></div>
    </div>
    </div>
    </div>
    </div>
    </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', setupHTML);
}

// Global function to run setup
window.runSetup = async function() {
    const btn = document.getElementById('initBtn');
    const result = document.getElementById('setupResult');

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Initializing Database...';

    const setup = new DatabaseSetup();

    try {
        const setupResult = await setup.initializeDatabase();

        result.innerHTML = `
        <div class="alert alert-success">
        <h5><i class="fas fa-check-circle"></i> Setup Completed Successfully!</h5>
        <p>Default users have been created. You can now:</p>
        <ol>
        <li><strong>Login as HOD:</strong> hod@orpp.or.ke</li>
        <li><strong>Temporary Password:</strong> TempHOD123!</li>
        <li>Change the temporary passwords immediately</li>
        <li>Remove this setup page from your project</li>
        </ol>
        <hr>
        <p class="mb-2"><strong>Serving Officers Created:</strong></p>
        <ul class="mb-3">
        <li>ict.support@orpp.or.ke (TempICT456!)</li>
        <li>registration@orpp.or.ke (TempREG789!)</li>
        <li>field.services@orpp.or.ke (TempFIELD012!)</li>
        </ul>
        <button class="btn btn-primary w-100" onclick="location.reload()">
        <i class="fas fa-arrow-right"></i> Continue to Application
        </button>
        </div>
        `;

        // Remove the setup button
        btn.style.display = 'none';

    } catch (error) {
        result.innerHTML = `
        <div class="alert alert-danger">
        <h5><i class="fas fa-times-circle"></i> Setup Failed</h5>
        <p><strong>Error:</strong> ${error.message}</p>
        ${error.message.includes('already been completed') ?
            '<div class="alert alert-warning mt-2"><strong>Action Required:</strong> Please remove the setup-database.js script from your project.</div>' :
            ''}
            <button class="btn btn-warning w-100 mt-2" onclick="location.reload()">
            <i class="fas fa-redo"></i> Try Again
            </button>
            </div>
            `;
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-play"></i> Initialize Database';
    }
};

// Auto-create setup page on load
document.addEventListener('DOMContentLoaded', function() {
    // Only show setup page if it's the first run
    createSetupPage();
});
