const MYSQL_SYNC_API = 'http://localhost:3001'; // Change to your server URL

class MySQLSync {
    constructor() {
        this.enabled = false;
        this.checkConnection();
    }

    async checkConnection() {
        try {
            const response = await fetch(`${MYSQL_SYNC_API}/health`);
            if (response.ok) {
                this.enabled = true;
                console.log('MySQL sync enabled');
            }
        } catch (error) {
            console.log('MySQL sync disabled - server not available');
            this.enabled = false;
        }
    }

    async syncCustomerEntry(firebaseData, firebaseId) {
        if (!this.enabled) return;

        try {
            const syncData = {
                ...firebaseData,
                firebaseId: firebaseId,
                id: firebaseId // Use Firebase ID as primary key for consistency
            };

            // Convert Firestore timestamp to Date if needed
            if (syncData.createdAt && typeof syncData.createdAt.toDate === 'function') {
                syncData.createdAt = syncData.createdAt.toDate();
            }

            await fetch(`${MYSQL_SYNC_API}/sync/customer-entry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(syncData)
            });
        } catch (error) {
            console.warn('MySQL sync failed for customer entry:', error);
            // Don't throw error - Firebase is primary
        }
    }

    async syncObservation(firebaseData, firebaseId) {
        if (!this.enabled) return;

        try {
            const syncData = {
                ...firebaseData,
                firebaseId: firebaseId
            };

            await fetch(`${MYSQL_SYNC_API}/sync/observation`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(syncData)
            });
        } catch (error) {
            console.warn('MySQL sync failed for observation:', error);
        }
    }

    async syncTicketCounter(counterData) {
        if (!this.enabled) return;

        try {
            await fetch(`${MYSQL_SYNC_API}/sync/ticket-counter`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(counterData)
            });
        } catch (error) {
            console.warn('MySQL sync failed for ticket counter:', error);
        }
    }
}

// Initialize global MySQL sync instance
window.mysqlSync = new MySQLSync();
