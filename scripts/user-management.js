// user-management.js - User Management Functions
class UserManager {
    constructor() {
        this.db = firebase.firestore();
        this.auth = firebase.auth();
        this.currentUser = null;
        this.userData = null;
    }

    // Initialize user manager
    async initialize() {
        return new Promise((resolve, reject) => {
            this.auth.onAuthStateChanged(async (user) => {
                if (user) {
                    this.currentUser = user;
                    this.userData = await this.getUser(user.uid);
                    console.log('UserManager initialized:', this.userData);
                    resolve(this.userData);
                } else {
                    this.currentUser = null;
                    this.userData = null;
                    resolve(null);
                }
            }, reject);
        });
    }

    // Get current user data
    async getCurrentUser() {
        if (this.userData) {
            return this.userData;
        }

        const user = this.auth.currentUser;
        if (!user) return null;

        this.userData = await this.getUser(user.uid);
        return this.userData;
    }

    // Get user by UID
    async getUser(uid) {
        try {
            const doc = await this.db.collection('users').doc(uid).get();
            if (doc.exists) {
                return doc.data();
            } else {
                console.warn('User document not found for UID:', uid);
                return null;
            }
        } catch (error) {
            console.error('Error getting user:', error);
            throw new Error('Failed to retrieve user data');
        }
    }

    // Check if user has permission
    async hasPermission(permission) {
        try {
            const user = await this.getCurrentUser();
            if (!user) return false;

            // HOD has all permissions
            if (user.role === 'HOD') return true;

            return user.permissions && user.permissions[permission] === true;
        } catch (error) {
            console.error('Error checking permission:', error);
            return false;
        }
    }

    // Check multiple permissions
    async hasAllPermissions(permissions) {
        for (const permission of permissions) {
            if (!(await this.hasPermission(permission))) {
                return false;
            }
        }
        return true;
    }

    // Check any permission
    async hasAnyPermission(permissions) {
        for (const permission of permissions) {
            if (await this.hasPermission(permission)) {
                return true;
            }
        }
        return false;
    }

    // Redirect based on role
    async redirectBasedOnRole() {
        try {
            const user = await this.getCurrentUser();
            if (!user) {
                window.location.href = 'index.html';
                return;
            }

            const currentPage = window.location.pathname.split('/').pop();

            if (user.role === 'HOD') {
                if (!currentPage.includes('admin.html') && currentPage !== 'admin.html') {
                    window.location.href = 'admin.html';
                }
            } else if (user.role === 'serving_officer') {
                if (!currentPage.includes('officer.html') && currentPage !== 'officer.html') {
                    window.location.href = 'officer.html';
                }
            } else {
                // Unknown role, redirect to login
                console.warn('Unknown user role:', user.role);
                window.location.href = 'index.html';
            }
        } catch (error) {
            console.error('Error in role-based redirect:', error);
            window.location.href = 'index.html';
        }
    }

    // Get all active serving officers
    async getActiveOfficers(department = null) {
        try {
            let query = this.db.collection('users')
            .where('role', '==', 'serving_officer')
            .where('isActive', '==', true);

            if (department && department !== 'All') {
                query = query.where('department', '==', department);
            }

            const snapshot = await query.get();
            return snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data
                };
            });
        } catch (error) {
            console.error('Error getting officers:', error);
            throw new Error('Failed to retrieve officers list');
        }
    }

    // Get all users (HOD only)
    async getAllUsers() {
        try {
            if (!(await this.hasPermission('can_manage_users'))) {
                throw new Error('Insufficient permissions to view all users');
            }

            const snapshot = await this.db.collection('users').get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting all users:', error);
            throw error;
        }
    }

    // Update user profile
    async updateUserProfile(uid, updates) {
        try {
            const currentUser = await this.getCurrentUser();

            // Users can only update their own profile unless they have manage_users permission
            if (uid !== currentUser.uid && !(await this.hasPermission('can_manage_users'))) {
                throw new Error('Insufficient permissions to update this user');
            }

            // Prevent role changes unless user has manage_users permission
            if (updates.role && !(await this.hasPermission('can_manage_users'))) {
                delete updates.role;
            }

            updates.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
            updates.updatedBy = currentUser.uid;

            await this.db.collection('users').doc(uid).update(updates);

            // Refresh local user data if updating current user
            if (uid === currentUser.uid) {
                this.userData = await this.getUser(uid);
            }

            return true;
        } catch (error) {
            console.error('Error updating user profile:', error);
            throw error;
        }
    }

    // Create new user (HOD only)
    async createUser(userData) {
        try {
            if (!(await this.hasPermission('can_manage_users'))) {
                throw new Error('Insufficient permissions to create users');
            }

            const currentUser = await this.getCurrentUser();

            // Create auth user first
            const authUser = await this.auth.createUserWithEmailAndPassword(
                userData.email,
                userData.temporaryPassword
            );

            // Create user document
            const userDoc = {
                uid: authUser.user.uid,
                email: userData.email,
                name: userData.name,
                role: userData.role || 'serving_officer',
                department: userData.department,
                designation: userData.designation,
                permissions: userData.permissions || {
                    can_view_analytics: false,
                    can_manage_users: false,
                    can_view_all_customers: false,
                    can_export_reports: false,
                    can_serve_customers: true
                },
                isActive: true,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                createdBy: currentUser.uid
            };

            await this.db.collection('users').doc(authUser.user.uid).set(userDoc);
            return userDoc;

        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    // Deactivate user (HOD only)
    async deactivateUser(uid) {
        try {
            if (!(await this.hasPermission('can_manage_users'))) {
                throw new Error('Insufficient permissions to deactivate users');
            }

            const currentUser = await this.getCurrentUser();

            // Prevent deactivating own account
            if (uid === currentUser.uid) {
                throw new Error('Cannot deactivate your own account');
            }

            await this.db.collection('users').doc(uid).update({
                isActive: false,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                                                              updatedBy: currentUser.uid
            });

            return true;
        } catch (error) {
            console.error('Error deactivating user:', error);
            throw error;
        }
    }

    // Get user role
    async getUserRole() {
        const user = await this.getCurrentUser();
        return user ? user.role : null;
    }

    // Check if user is HOD
    async isHOD() {
        return (await this.getUserRole()) === 'HOD';
    }

    // Check if user is serving officer
    async isServingOfficer() {
        return (await this.getUserRole()) === 'serving_officer';
    }

    // Logout user
    async logout() {
        try {
            await this.auth.signOut();
            this.currentUser = null;
            this.userData = null;
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Error signing out:', error);
            throw error;
        }
    }
}

// Initialize and make globally available
window.userManager = new UserManager();

// Auto-initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', async function() {
    try {
        await window.userManager.initialize();

        // Add global auth state listener
        firebase.auth().onAuthStateChanged(async (user) => {
            if (user) {
                console.log('User signed in:', user.email);
                // Refresh user data
                await window.userManager.getCurrentUser();
            } else {
                console.log('User signed out');
                window.userManager.currentUser = null;
                window.userManager.userData = null;
            }
        });
    } catch (error) {
        console.error('Failed to initialize UserManager:', error);
    }
});
