/**
 * ORPP User Management - Cloud Functions for Firebase
 * Deploy using: gcloud functions deploy [FUNCTION_NAME] --runtime nodejs20 --trigger-http --allow-unauthenticated
 */

const functions = require('firebase-functions/v2');
const { onRequest } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

// Initialize Firebase Admin
admin.initializeApp();

// Set global options
setGlobalOptions({
    region: 'us-central1',
    maxInstances: 10,
    timeoutSeconds: 60,
    memory: '256MiB'
});

// Email transporter
function createTransporter() {
    console.log('🔧 Creating email transporter...');

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: "jwereict@gmail.com",
            pass: "qnnlwtzkyvctvuhc",
        },
        pool: true,
        maxConnections: 1,
        rateDelta: 20000,
        rateLimit: 5
    });

    return transporter;
}

/**
 * Health Check Endpoint
 */
exports.health = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        try {
            await admin.firestore().collection("users").limit(1).get();
            res.json({
                status: "healthy",
                service: "ORPP User Management API",
                timestamp: new Date().toISOString(),
                     region: "us-central1"
            });
        } catch (error) {
            console.error("Health check failed:", error);
            res.status(500).json({
                status: "unhealthy",
                error: error.message,
            });
        }
    }
);

/**
 * Get All Users - FIXED: Better error handling and data consistency
 */
exports.getUsers = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "GET") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            // Verify authentication
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: "Unauthorized - Token required" });
                return;
            }

            const token = authHeader.split('Bearer ')[1];

            // Verify the token
            try {
                await admin.auth().verifyIdToken(token);
            } catch (authError) {
                res.status(401).json({ error: "Invalid authentication token" });
                return;
            }

            console.log('📋 Fetching all users from Firestore...');
            const usersSnapshot = await admin.firestore()
            .collection("users")
            .orderBy("createdAt", "desc")
            .get();

            const users = [];
            usersSnapshot.forEach((doc) => {
                const userData = doc.data();
                const user = {
                    id: doc.id,
                    ...userData,
                    // Convert Firestore timestamps to JavaScript dates
                    createdAt: userData.createdAt?.toDate?.() || null,
                                  lastLogin: userData.lastLogin?.toDate?.() || null,
                                  invitationSentAt: userData.invitationSentAt?.toDate?.() || null,
                                  passwordResetAt: userData.passwordResetAt?.toDate?.() || null,
                                  passwordChangedAt: userData.passwordChangedAt?.toDate?.() || null,
                };

                // Ensure consistent field names
                user.forcePasswordChange = userData.forcePasswordChange || false;
                user.isActive = userData.isActive !== false; // Default to true
                user.status = userData.status || 'active';
                user.loginCount = userData.loginCount || 0;

                users.push(user);
            });

            console.log(`✅ Successfully fetched ${users.length} users`);

            res.json({
                success: true,
                users: users,
                count: users.length,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error("❌ Error fetching users:", error);
            res.status(500).json({
                success: false,
                error: "Failed to fetch users: " + error.message,
            });
        }
    }
);

/**
 * Get Single User - FIXED: Better data formatting
 */
exports.getUser = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "GET") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            // Verify authentication
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: "Unauthorized - Token required" });
                return;
            }

            const token = authHeader.split('Bearer ')[1];
            await admin.auth().verifyIdToken(token);

            // Extract user ID from path
            const path = req.path.split('/');
            const userId = path[path.length - 1];

            if (!userId) {
                res.status(400).json({ success: false, error: "User ID is required" });
                return;
            }

            console.log(`📋 Fetching user: ${userId}`);
            const userDoc = await admin.firestore().collection("users").doc(userId).get();

            if (!userDoc.exists) {
                res.status(404).json({ success: false, error: "User not found" });
                return;
            }

            const userData = userDoc.data();
            const user = {
                id: userDoc.id,
                ...userData,
                // Convert Firestore timestamps to JavaScript dates
                createdAt: userData.createdAt?.toDate?.() || null,
                            lastLogin: userData.lastLogin?.toDate?.() || null,
                            invitationSentAt: userData.invitationSentAt?.toDate?.() || null,
                            passwordResetAt: userData.passwordResetAt?.toDate?.() || null,
                            passwordChangedAt: userData.passwordChangedAt?.toDate?.() || null,
            };

            console.log(`✅ Successfully fetched user: ${userData.name}`);

            res.json({
                success: true,
                user: user
            });

        } catch (error) {
            console.error("❌ Error fetching user:", error);
            res.status(500).json({
                success: false,
                error: "Failed to fetch user: " + error.message,
            });
        }
    }
);

/**
 * Create New User with Custom Email Credentials - FIXED: Better field initialization
 */
exports.createUser = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        console.log('👤 Create user function called');

        if (req.method !== "POST") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            // Verify authentication
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: "Unauthorized - Token required" });
                return;
            }

            const token = authHeader.split('Bearer ')[1];
            await admin.auth().verifyIdToken(token);

            const { name, email, department, role, sendEmailInvite, region } = req.body;
            console.log('Creating user with data:', { name, email, department, role, sendEmailInvite, region });

            // Validate required fields
            if (!name || !email || !department || !role) {
                console.log('❌ Missing required fields');
                res.status(400).json({
                    success: false,
                    error: "Missing required fields: name, email, department, role",
                });
                return;
            }

            // Validate region for Field Services Coordination
            if (department === 'Field Services Coordination' && !region) {
                console.log('❌ Region required for Field Services Coordination');
                res.status(400).json({
                    success: false,
                    error: "Region is required for Field Services Coordination officers",
                });
                return;
            }

            // Generate temporary password
            const temporaryPassword = generateTemporaryPassword();
            console.log('Generated temporary password for', email);

            // Create user in Firebase Auth
            const userRecord = await admin.auth().createUser({
                email: email,
                password: temporaryPassword,
                displayName: name,
                emailVerified: false,
                disabled: false,
            });

            console.log('✅ Auth user created:', userRecord.uid);

            // Format department display with region if applicable
            let departmentDisplay = department;
            if (department === 'Field Services Coordination' && region && region !== 'HQ') {
                departmentDisplay = `${department} - ${region}`;
            }

            // Set custom claims for role-based access
            await admin.auth().setCustomUserClaims(userRecord.uid, {
                role: role,
                department: department,
                departmentDisplay: departmentDisplay,
                region: region || null,
                accessLevel: role === "serving_officer" ? "officer" : "admin",
                forcePasswordChange: true,
            });

            // Determine login URL based on role
            const loginUrl = role === "serving_officer"
            ? "https://orpp-customer-service.web.app/officer.html"
            : "https://orpp-customer-service.web.app/admin.html";

            const roleDescription = role === "serving_officer" ? "Serving Officer" :
            role === "HOD" ? "Head of Department" : "Administrator";

            const systemName = role === "serving_officer" ? "Serving Officer Portal" :
            role === "HOD" ? "Head of Department Dashboard" : "Administrator Dashboard";

            // Format department for email display
            const emailDepartment = departmentDisplay;

            // Send CUSTOM EMAIL with login credentials
            let emailSent = false;
            let emailError = null;

            // Check if email should be sent (default to true if not specified)
            const shouldSendEmail = sendEmailInvite !== false;

            if (shouldSendEmail) {
                try {
                    console.log('📧 Sending custom email to:', email);

                    const mailOptions = {
                        from: 'ORPP Admin <jwereict@gmail.com>',
                        to: email,
                        subject: `ORPP ${systemName} - Your Account Has Been Created`,
                        html: generateEmailTemplate(name, email, temporaryPassword, emailDepartment, region, roleDescription, systemName, loginUrl)
                    };

                    const transporter = createTransporter();
                    const emailResult = await transporter.sendMail(mailOptions);

                    emailSent = true;
                    console.log('✅ Custom email sent successfully to:', email);
                    console.log('Email message ID:', emailResult.messageId);

                } catch (emailErr) {
                    emailSent = false;
                    emailError = emailErr.message;
                    console.error('❌ Custom email failed for', email, 'Error:', emailErr);
                }
            } else {
                console.log('📧 Email invitation disabled for:', email);
                emailSent = false;
                emailError = 'Email invitation disabled by user';
            }

            // Prepare user data for Firestore - FIXED: Ensure all fields are properly initialized
            const userData = {
                name: name,
                email: email,
                department: department,
                departmentDisplay: departmentDisplay,
                role: role,
                region: region || null,
                accessLevel: role === "serving_officer" ? "officer" : "admin",
                loginUrl: loginUrl,
                status: "active",
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                               createdBy: "admin",
                               lastLogin: null,
                               loginCount: 0,
                               forcePasswordChange: true,
                                   temporaryPassword: temporaryPassword,
                                   isActive: true,
                                   designation: roleDescription,
                                   permissions: {
                                       can_serve_customers: role === "serving_officer",
                                       can_manage_users: role === "admin" || role === "HOD",
                                       can_view_analytics: role === "admin" || role === "HOD",
                                       can_view_all_customers: role === "admin" || role === "HOD",
                                       can_export_reports: role === "admin" || role === "HOD",
                                   },
                                   uid: userRecord.uid,
                                   invitationSent: emailSent,
                                   invitationSentAt: emailSent ? admin.firestore.FieldValue.serverTimestamp() : null,
                               emailError: emailError,
                               // Initialize tracking fields
                               lastActivity: null,
                               passwordChanged: false,
                               passwordChangedAt: null,
            };

            // Save user to Firestore
            await admin.firestore().collection("users").doc(userRecord.uid).set(userData);
            console.log('✅ User saved to Firestore:', email);

            // Return response
            res.json({
                success: true,
                message: emailSent
                ? `User "${name}" created successfully! Login credentials sent to ${email}`
                : `User "${name}" created but email failed: ${emailError}`,
                userId: userRecord.uid,
                userData: {
                    name: name,
                    email: email,
                    department: department,
                    departmentDisplay: departmentDisplay,
                    role: role,
                    region: region || null,
                    temporaryPassword: temporaryPassword,
                },
                emailSent: emailSent,
                emailError: emailError
            });

        } catch (error) {
            console.error("❌ Error creating user:", error);

            let errorMessage = "Failed to create user";
            if (error.code === "auth/email-already-exists") {
                errorMessage = "This email address is already registered";
            } else if (error.code === "auth/invalid-email") {
                errorMessage = "The email address is invalid";
            }

            res.status(500).json({
                success: false,
                error: errorMessage,
                details: error.message,
            });
        }
    }
);

/**
 * Reset User Password
 */
exports.resetUserPassword = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "POST") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            // Verify authentication
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: "Unauthorized - Token required" });
                return;
            }

            const token = authHeader.split('Bearer ')[1];
            await admin.auth().verifyIdToken(token);

            const { userId } = req.body;

            if (!userId) {
                res.status(400).json({ success: false, error: "User ID is required" });
                return;
            }

            // Generate new temporary password
            const temporaryPassword = generateTemporaryPassword();

            // Update user password in Firebase Auth
            await admin.auth().updateUser(userId, {
                password: temporaryPassword
            });

            // Set force password change flag
            await admin.auth().setCustomUserClaims(userId, {
                forcePasswordChange: true
            });

            // Get user data to send email
            const userDoc = await admin.firestore().collection("users").doc(userId).get();
            if (!userDoc.exists) {
                res.status(404).json({ success: false, error: "User not found" });
                return;
            }

            const userData = userDoc.data();

            // Send password reset email
            let emailSent = false;
            let emailError = null;

            try {
                const mailOptions = {
                    from: 'ORPP Admin <jwereict@gmail.com>',
                    to: userData.email,
                    subject: 'ORPP - Password Reset',
                    html: generatePasswordResetTemplate(userData.name, temporaryPassword, userData.loginUrl)
                };

                const transporter = createTransporter();
                await transporter.sendMail(mailOptions);
                emailSent = true;

            } catch (emailErr) {
                emailSent = false;
                emailError = emailErr.message;
            }

            // Update Firestore
            await admin.firestore().collection("users").doc(userId).update({
                forcePasswordChange: true,
                    temporaryPassword: temporaryPassword,
                    passwordResetAt: admin.firestore.FieldValue.serverTimestamp(),
                                                                           passwordChanged: false,
                                                                           passwordChangedAt: null
            });

            res.json({
                success: true,
                message: emailSent
                ? `Password reset successfully. Email sent to ${userData.email}`
                : `Password reset but email failed: ${emailError}`,
                emailSent: emailSent,
                emailError: emailError
            });

        } catch (error) {
            console.error("Error resetting password:", error);
            res.status(500).json({
                success: false,
                error: "Failed to reset password",
            });
        }
    }
);

/**
 * Delete User
 */
exports.deleteUser = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "DELETE") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            // Verify authentication
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: "Unauthorized - Token required" });
                return;
            }

            const token = authHeader.split('Bearer ')[1];
            await admin.auth().verifyIdToken(token);

            const { userId } = req.body;

            if (!userId) {
                res.status(400).json({ success: false, error: "User ID is required" });
                return;
            }

            // Delete from Firebase Auth
            await admin.auth().deleteUser(userId);

            // Delete from Firestore
            await admin.firestore().collection("users").doc(userId).delete();

            res.json({
                success: true,
                message: "User deleted successfully"
            });

        } catch (error) {
            console.error("Error deleting user:", error);
            res.status(500).json({
                success: false,
                error: "Failed to delete user",
            });
        }
    }
);

/**
 * Update User Login Timestamp - FIXED: Better timestamp handling
 */
exports.updateUserLogin = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "POST") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            const { userId } = req.body;

            if (!userId) {
                res.status(400).json({ success: false, error: "User ID is required" });
                return;
            }

            console.log(`🔄 Updating login timestamp for user: ${userId}`);

            // Update last login timestamp and increment login count
            const updateData = {
                lastLogin: admin.firestore.FieldValue.serverTimestamp(),
                                    loginCount: admin.firestore.FieldValue.increment(1),
                                    lastActivity: admin.firestore.FieldValue.serverTimestamp()
            };

            // Only clear forcePasswordChange if it's currently true
            const userDoc = await admin.firestore().collection("users").doc(userId).get();
            if (userDoc.exists && userDoc.data().forcePasswordChange) {
                updateData.forcePasswordChange = false;
                // Also update custom claims to clear forcePasswordChange
                await admin.auth().setCustomUserClaims(userId, {
                    forcePasswordChange: false
                });
            }

            await admin.firestore().collection("users").doc(userId).update(updateData);

            console.log('✅ Updated login timestamp for user:', userId);

            res.json({
                success: true,
                message: "Login timestamp updated successfully",
                updateData: updateData
            });

        } catch (error) {
            console.error("❌ Error updating login timestamp:", error);
            res.status(500).json({
                success: false,
                error: "Failed to update login timestamp: " + error.message,
            });
        }
    }
);

/**
 * Update User Password Change Status - FIXED: Better field updates
 */
exports.updatePasswordChange = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "POST") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            const { userId } = req.body;

            if (!userId) {
                res.status(400).json({ success: false, error: "User ID is required" });
                return;
            }

            console.log(`🔄 Recording password change for user: ${userId}`);

            // Update user record to indicate password has been changed
            const updateData = {
                forcePasswordChange: false,
                    temporaryPassword: null, // Clear temporary password
                    passwordChanged: true,
                    passwordChangedAt: admin.firestore.FieldValue.serverTimestamp(),
                                         lastActivity: admin.firestore.FieldValue.serverTimestamp()
            };

            await admin.firestore().collection("users").doc(userId).update(updateData);

            // Update custom claims
            await admin.auth().setCustomUserClaims(userId, {
                forcePasswordChange: false
            });

            console.log('✅ Password change recorded for user:', userId);

            res.json({
                success: true,
                message: "Password change recorded successfully",
                updateData: updateData
            });

        } catch (error) {
            console.error("❌ Error updating password change:", error);
            res.status(500).json({
                success: false,
                error: "Failed to update password change status: " + error.message,
            });
        }
    }
);

/**
 * Manual User Update (for testing/debugging) - FIXED: Better update handling
 */
exports.manualUpdateUser = onRequest(
    { region: 'us-central1', cors: true },
    async (req, res) => {
        if (req.method !== "POST") {
            res.status(405).json({ error: "Method not allowed" });
            return;
        }

        try {
            // Verify authentication
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: "Unauthorized - Token required" });
                return;
            }

            const token = authHeader.split('Bearer ')[1];
            await admin.auth().verifyIdToken(token);

            const { userId, updates } = req.body;

            if (!userId) {
                res.status(400).json({ success: false, error: "User ID is required" });
                return;
            }

            console.log(`🔧 Manual update for user: ${userId}`, updates);

            // Prepare update data
            const updateData = {};

            if (updates.lastLogin) {
                updateData.lastLogin = admin.firestore.FieldValue.serverTimestamp();
                updateData.loginCount = admin.firestore.FieldValue.increment(1);
            }

            if (updates.forcePasswordChange !== undefined) {
                updateData.forcePasswordChange = updates.forcePasswordChange;
                // Also update custom claims
                await admin.auth().setCustomUserClaims(userId, {
                    forcePasswordChange: updates.forcePasswordChange
                });
            }

            // Update Firestore
            await admin.firestore().collection("users").doc(userId).update(updateData);

            console.log('✅ Manual update completed for user:', userId, updates);

            res.json({
                success: true,
                message: "User updated successfully",
                updates: updateData
            });

        } catch (error) {
            console.error("❌ Error in manual update:", error);
            res.status(500).json({
                success: false,
                error: "Failed to update user: " + error.message,
            });
        }
    }
);

// Helper Functions

/**
 * Generate secure temporary password
 */
function generateTemporaryPassword() {
    const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lowercase = "abcdefghijklmnopqrstuvwxyz";
    const numbers = "0123456789";
    const symbols = "!@#$%";

    let password = "";

    // Ensure at least one of each type
    password += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
    password += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
    password += numbers.charAt(Math.floor(Math.random() * numbers.length));
    password += symbols.charAt(Math.floor(Math.random() * symbols.length));

    // Fill the rest randomly
    const allChars = uppercase + lowercase + numbers + symbols;
    for (let i = 0; i < 8; i++) {
        password += allChars.charAt(Math.floor(Math.random() * allChars.length));
    }

    // Shuffle the password
    return password.split('').sort(() => 0.5 - Math.random()).join('');
}

/**
 * Generate email template for new user creation
 */
function generateEmailTemplate(name, email, password, department, region, role, systemName, loginUrl) {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
    <div style="background: #1a56db; padding: 25px; text-align: center; color: white;">
    <h1 style="margin: 0; font-size: 24px;">Office of the Registrar of Political Parties</h1>
    <h2 style="margin: 10px 0 0 0; font-size: 20px; font-weight: normal;">${systemName}</h2>
    </div>

    <div style="padding: 30px; background: white;">
    <h3 style="color: #1a56db; margin-top: 0; border-bottom: 2px solid #1a56db; padding-bottom: 10px;">
    Welcome to ORPP Customer Service System
    </h3>

    <p>Dear <strong style="color: #1a56db;">${name}</strong>,</p>

    <p>Your account has been successfully created for the ORPP Customer Service Management System with the following details:</p>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #1a56db; margin: 25px 0;">
    <p style="margin-top: 0; font-weight: bold; color: #1a56db; font-size: 16px;">ACCOUNT DETAILS</p>
    <table style="width: 100%; border-collapse: collapse;">
    <tr>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;"><strong>Full Name:</strong></td>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;">${name}</td>
    </tr>
    <tr>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;"><strong>Email Address:</strong></td>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;">${email}</td>
    </tr>
    <tr>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;"><strong>Temporary Password:</strong></td>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;">
    <code style="background: #1a56db; color: white; padding: 6px 12px; border-radius: 4px; font-family: monospace; font-size: 14px; font-weight: bold;">
    ${password}
    </code>
    </td>
    </tr>
    <tr>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;"><strong>Department:</strong></td>
    <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;">${department}</td>
    </tr>
    ${region ? `
        <tr>
        <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;"><strong>Region:</strong></td>
        <td style="padding: 8px 0; border-bottom: 1px solid #e9ecef;">${region}</td>
        </tr>
        ` : ''}
        <tr>
        <td style="padding: 8px 0;"><strong>Role:</strong></td>
        <td style="padding: 8px 0;">
        <span style="background: #1a56db; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">
        ${role}
        </span>
        </td>
        </tr>
        </table>
        </div>

        <div style="background: #fff3cd; padding: 15px; border-radius: 6px; border-left: 4px solid #ffc107; margin: 20px 0;">
        <p style="margin: 0; color: #856404; font-weight: bold;">🔐 SECURITY REQUIREMENT</p>
        <p style="margin: 8px 0 0 0; color: #856404;">You MUST change your password immediately after first login for security reasons.</p>
        </div>

        <div style="margin: 25px 0;">
        <p style="font-weight: bold; color: #1a56db; margin-bottom: 15px;">LOGIN INSTRUCTIONS:</p>
        <ol style="padding-left: 20px; margin: 0;">
        <li style="margin-bottom: 10px;">Go to your dedicated portal: <a href="${loginUrl}" style="color: #1a56db; text-decoration: none; font-weight: bold;">${loginUrl}</a></li>
        <li style="margin-bottom: 10px;">Enter your email address: <strong>${email}</strong></li>
        <li style="margin-bottom: 10px;">Enter the temporary password provided above: <strong>${password}</strong></li>
        <li style="margin-bottom: 10px;">You will be automatically logged into the system</li>
        <li style="margin-bottom: 10px;">Immediately change your password to a secure one of your choice</li>
        <li>Start using the ORPP Customer Service System</li>
        </ol>
        </div>

        <div style="text-align: center; margin: 30px 0;">
        <a href="${loginUrl}"
        style="background: #1a56db; color: white; padding: 14px 35px; text-decoration: none;
        border-radius: 6px; display: inline-block; font-size: 16px; font-weight: bold;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);">
        🔐 Access ${systemName}
        </a>
        </div>

        <div style="border-top: 1px solid #e9ecef; padding-top: 20px; margin-top: 25px;">
        <p style="color: #666; font-size: 13px; margin: 5px 0;">
        <strong>Important:</strong> This temporary password will work only for first login.
        Please change it immediately to ensure account security.
        </p>
        <p style="color: #666; font-size: 13px; margin: 5px 0;">
        <strong>Note:</strong> This is an automated message. Please do not reply to this email.
        For technical support, contact the ORPP ICT Department.
        </p>
        </div>
        </div>
        </div>
        `;
}

/**
 * Generate password reset email template
 */
function generatePasswordResetTemplate(name, password, loginUrl) {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <div style="background: #1a56db; padding: 20px; text-align: center; color: white;">
    <h2>ORPP Password Reset</h2>
    </div>
    <div style="padding: 20px; background: white;">
    <p>Dear ${name},</p>
    <p>Your password has been reset. Please use the following temporary password to login:</p>
    <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; margin: 20px 0;">
    <strong style="font-size: 18px;">${password}</strong>
    </div>
    <p>You must change your password after logging in.</p>
    <p>Login URL: <a href="${loginUrl}">${loginUrl}</a></p>
    </div>
    </div>
    `;
}
