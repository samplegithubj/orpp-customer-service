// Admin Dashboard Module for Unified System
class AdminDashboard {
    constructor() {
        console.log('AdminDashboard: Constructor called');
        this.db = firebase.firestore();
        this.auth = firebase.auth();
        this.currentUser = null;
        this.currentPage = 1;
        this.pageSize = 10;
        
        console.log('AdminDashboard: Ready for manual initialization');
    }

    // Public initialize method
    initialize() {
        console.log('AdminDashboard: Initializing...');
        
        this.auth.onAuthStateChanged((user) => {
            if (user) {
                this.currentUser = user;
                this.setupAdminDashboard();
            } else {
                console.log('AdminDashboard: User not authenticated');
            }
        });
    }

    setupAdminDashboard() {
        console.log('AdminDashboard: Setting up dashboard for user:', this.currentUser.email);
        
        // Update admin email in banner
        this.updateAdminBanner();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Load initial data for serving officer interface (default)
        this.loadServingOfficerData();
        
        console.log('AdminDashboard: Setup complete');
    }

    updateAdminBanner() {
        const bannerEmail = document.getElementById('bannerAdminEmail');
        if (bannerEmail && this.currentUser) {
            bannerEmail.textContent = this.currentUser.email;
        }
    }

    setupEventListeners() {
        console.log('AdminDashboard: Setting up event listeners');
        
        // Interface toggle buttons
        const toggleButtons = document.querySelectorAll('.interface-toggle-btn');
        toggleButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                // Remove active class from all buttons
                toggleButtons.forEach(btn => btn.classList.remove('active'));
                // Add active class to clicked button
                e.target.classList.add('active');
                
                const interfaceName = e.target.dataset.interface;
                this.showInterface(interfaceName);
            });
        });
        
        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.auth.signOut();
            });
        }
        
        // Customer form button
        const customerFormBtn = document.getElementById('customerFormBtn');
        if (customerFormBtn) {
            customerFormBtn.addEventListener('click', () => {
                if (window.viewManager) {
                    window.viewManager.showView('customer');
                }
            });
        }
        
        // Analytics button
        const analyticsBtn = document.getElementById('analyticsBtn');
        if (analyticsBtn) {
            analyticsBtn.addEventListener('click', () => {
                this.showInterface('analytics');
                // Update button states
                toggleButtons.forEach(btn => btn.classList.remove('active'));
                document.querySelector('[data-interface="analytics"]').classList.add('active');
            });
        }
        
        // ========== SERVING OFFICER INTERFACE ==========
        // Refresh tickets button
        const refreshTicketsBtn = document.getElementById('refreshTicketsBtn');
        if (refreshTicketsBtn) {
            refreshTicketsBtn.addEventListener('click', () => {
                this.loadServingOfficerData();
            });
        }
        
        // Mark all as completed button
        const markAllCompletedBtn = document.getElementById('markAllCompletedBtn');
        if (markAllCompletedBtn) {
            markAllCompletedBtn.addEventListener('click', () => {
                this.markAllTicketsCompleted();
            });
        }
        
        // ========== CUSTOMER ENTRIES INTERFACE ==========
        // Refresh entries button
        const refreshEntriesBtn = document.getElementById('refreshEntriesBtn');
        if (refreshEntriesBtn) {
            refreshEntriesBtn.addEventListener('click', () => {
                this.loadCustomerEntries();
            });
        }
        
        // Export entries button
        const exportEntriesBtn = document.getElementById('exportEntriesBtn');
        if (exportEntriesBtn) {
            exportEntriesBtn.addEventListener('click', () => {
                this.exportCustomerEntries();
            });
        }
        
        // Date filter
        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) {
            const today = new Date().toISOString().split('T')[0];
            dateFilter.value = today;
            dateFilter.addEventListener('change', () => {
                this.currentPage = 1;
                this.loadCustomerEntries();
            });
        }
        
        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => {
                this.currentPage = 1;
                this.loadCustomerEntries();
            });
        }
        
        // Department filter
        const departmentFilter = document.getElementById('departmentFilter');
        if (departmentFilter) {
            departmentFilter.addEventListener('change', () => {
                this.currentPage = 1;
                this.loadCustomerEntries();
            });
        }
        
        // Pagination buttons
        const prevPageBtn = document.getElementById('prevPageBtn');
        const nextPageBtn = document.getElementById('nextPageBtn');
        if (prevPageBtn) {
            prevPageBtn.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    this.loadCustomerEntries();
                }
            });
        }
        if (nextPageBtn) {
            nextPageBtn.addEventListener('click', () => {
                this.currentPage++;
                this.loadCustomerEntries();
            });
        }
        
        // ========== ANALYTICS INTERFACE ==========
        // Update analytics button
        const updateAnalyticsBtn = document.getElementById('updateAnalyticsBtn');
        if (updateAnalyticsBtn) {
            updateAnalyticsBtn.addEventListener('click', () => {
                this.loadAnalytics();
            });
        }
        
        // Export analytics button
        const exportAnalyticsBtn = document.getElementById('exportAnalyticsBtn');
        if (exportAnalyticsBtn) {
            exportAnalyticsBtn.addEventListener('click', () => {
                this.exportAnalyticsReport();
            });
        }
        
        // Analytics date filters
        const analyticsStartDate = document.getElementById('analyticsStartDate');
        const analyticsEndDate = document.getElementById('analyticsEndDate');
        if (analyticsStartDate && analyticsEndDate) {
            const today = new Date();
            const lastWeek = new Date(today);
            lastWeek.setDate(today.getDate() - 7);
            
            analyticsStartDate.value = lastWeek.toISOString().split('T')[0];
            analyticsEndDate.value = today.toISOString().split('T')[0];
        }
        
        console.log('AdminDashboard: Event listeners set up');
    }

    showInterface(interfaceName) {
        console.log('AdminDashboard: Showing interface:', interfaceName);
        
        // Hide all interfaces
        const interfaces = [
            'servingOfficerInterface',
            'qrRatingsInterface',
            'customerEntriesInterface',
            'analyticsInterface'
        ];
        
        interfaces.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.classList.add('d-none');
            }
        });
        
        // Show selected interface
        const selectedInterface = document.getElementById(interfaceName + 'Interface');
        if (selectedInterface) {
            selectedInterface.classList.remove('d-none');
            
            // Load data for this interface
            switch(interfaceName) {
                case 'servingOfficer':
                    this.loadServingOfficerData();
                    break;
                case 'customerEntries':
                    this.loadCustomerEntries();
                    break;
                case 'analytics':
                    this.loadAnalytics();
                    break;
                case 'qrRatings':
                    this.loadQRRatings();
                    break;
            }
        }
    }

    // ========== SERVING OFFICER FUNCTIONS ==========
    async loadServingOfficerData() {
        console.log('AdminDashboard: Loading serving officer data');
        
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Get today's customer entries
            const snapshot = await this.db.collection('customerEntries')
                .where('date', '==', today)
                .orderBy('createdAt', 'desc')
                .get();
            
            // Calculate statistics
            const total = snapshot.size;
            const pending = snapshot.docs.filter(doc => doc.data().status === 'Pending').length;
            const inProgress = snapshot.docs.filter(doc => doc.data().status === 'In Progress').length;
            const completed = snapshot.docs.filter(doc => doc.data().status === 'Completed').length;
            
            // Update KPI tiles
            this.updateElementText('pendingTicketsCount', pending);
            this.updateElementText('inProgressTicketsCount', inProgress);
            this.updateElementText('completedTicketsCount', completed);
            this.updateElementText('totalTicketsCount', total);
            
            // Update ticket queue table
            this.updateTicketQueueTable(snapshot);
            
        } catch (error) {
            console.error('Error loading serving officer data:', error);
        }
    }

    updateTicketQueueTable(snapshot) {
        const tableBody = document.getElementById('ticketQueueTable');
        if (!tableBody) return;
        
        tableBody.innerHTML = '';
        
        if (snapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">No tickets for today</td>
                </tr>
            `;
            return;
        }
        
        snapshot.forEach(doc => {
            const data = doc.data();
            const row = document.createElement('tr');
            
            // Status badge
            let statusBadge = 'bg-secondary';
            let statusText = 'Pending';
            if (data.status === 'Pending') {
                statusBadge = 'bg-warning';
                statusText = 'Pending';
            } else if (data.status === 'In Progress') {
                statusBadge = 'bg-info';
                statusText = 'In Progress';
            } else if (data.status === 'Completed') {
                statusBadge = 'bg-success';
                statusText = 'Completed';
            }
            
            row.innerHTML = `
                <td>${data.ticketNumber?.toString().padStart(2, '0') || 'N/A'}</td>
                <td>${data.name || 'N/A'}</td>
                <td>${data.timeIn || 'N/A'}</td>
                <td>${data.department || 'N/A'}</td>
                <td><span class="badge ${statusBadge}">${statusText}</span></td>
                <td>
                    ${data.status === 'Pending' ? 
                        `<button class="btn btn-sm btn-primary" onclick="adminDashboard.updateTicketStatus('${doc.id}', 'In Progress')">
                            <i class="bi bi-play-circle"></i> Start
                        </button>` : ''}
                    ${data.status === 'In Progress' ? 
                        `<button class="btn btn-sm btn-success" onclick="adminDashboard.updateTicketStatus('${doc.id}', 'Completed')">
                            <i class="bi bi-check-circle"></i> Complete
                        </button>` : ''}
                    ${data.status === 'Completed' ? 
                        `<span class="text-muted">Completed</span>` : ''}
                </td>
            `;
            
            tableBody.appendChild(row);
        });
    }

    async updateTicketStatus(entryId, newStatus) {
        console.log('AdminDashboard: Updating ticket status:', entryId, 'to', newStatus);
        
        try {
            await this.db.collection('customerEntries').doc(entryId).update({
                status: newStatus,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            // Refresh the data
            this.loadServingOfficerData();
            
        } catch (error) {
            console.error('Error updating ticket status:', error);
            alert('Error updating status: ' + error.message);
        }
    }

    async markAllTicketsCompleted() {
        if (!confirm('Are you sure you want to mark all pending tickets as completed?')) {
            return;
        }
        
        console.log('AdminDashboard: Marking all tickets as completed');
        
        try {
            const today = new Date().toISOString().split('T')[0];
            const snapshot = await this.db.collection('customerEntries')
                .where('date', '==', today)
                .where('status', 'in', ['Pending', 'In Progress'])
                .get();
            
            const batch = this.db.batch();
            snapshot.forEach(doc => {
                batch.update(doc.ref, {
                    status: 'Completed',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            });
            
            await batch.commit();
            alert(`${snapshot.size} tickets marked as completed`);
            
            // Refresh the data
            this.loadServingOfficerData();
            
        } catch (error) {
            console.error('Error marking all tickets as completed:', error);
            alert('Error: ' + error.message);
        }
    }

    // ========== CUSTOMER ENTRIES FUNCTIONS ==========
    async loadCustomerEntries() {
        console.log('AdminDashboard: Loading customer entries');
        
        try {
            const dateFilter = document.getElementById('dateFilter')?.value;
            const statusFilter = document.getElementById('statusFilter')?.value;
            const departmentFilter = document.getElementById('departmentFilter')?.value;
            
            let query = this.db.collection('customerEntries');
            
            // Apply filters
            if (dateFilter) {
                query = query.where('date', '==', dateFilter);
            }
            if (statusFilter) {
                query = query.where('status', '==', statusFilter);
            }
            if (departmentFilter) {
                query = query.where('department', '==', departmentFilter);
            }
            
            // Get total count for pagination
            const countSnapshot = await query.get();
            const totalEntries = countSnapshot.size;
            
            // Apply pagination
            query = query.orderBy('createdAt', 'desc');
            const startAt = (this.currentPage - 1) * this.pageSize;
            
            const snapshot = await query.limit(this.pageSize).get();
            
            // Update pagination info
            this.updatePaginationInfo(totalEntries);
            
            // Update table
            this.updateCustomerEntriesTable(snapshot);
            
        } catch (error) {
            console.error('Error loading customer entries:', error);
        }
    }

    updateCustomerEntriesTable(snapshot) {
        const tableBody = document.getElementById('customerEntriesTable');
        if (!tableBody) return;
        
        tableBody.innerHTML = '';
        
        if (snapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">No customer entries found</td>
                </tr>
            `;
            return;
        }
        
        snapshot.forEach(doc => {
            const data = doc.data();
            const row = document.createElement('tr');
            
            // Status badge
            let statusBadge = 'bg-secondary';
            if (data.status === 'Pending') statusBadge = 'bg-warning';
            if (data.status === 'In Progress') statusBadge = 'bg-info';
            if (data.status === 'Completed') statusBadge = 'bg-success';
            
            row.innerHTML = `
                <td>${data.ticketNumber?.toString().padStart(2, '0') || 'N/A'}</td>
                <td>${data.name || 'N/A'}</td>
                <td>${data.idNo || 'N/A'}</td>
                <td>${data.timeIn || 'N/A'}</td>
                <td>${data.department || 'N/A'}</td>
                <td><span class="badge ${statusBadge}">${data.status || 'Pending'}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="adminDashboard.viewCustomerDetails('${doc.id}')">
                        <i class="bi bi-eye"></i> View
                    </button>
                </td>
            `;
            
            tableBody.appendChild(row);
        });
    }

    updatePaginationInfo(totalEntries) {
        const entriesStart = Math.min((this.currentPage - 1) * this.pageSize + 1, totalEntries);
        const entriesEnd = Math.min(this.currentPage * this.pageSize, totalEntries);
        
        this.updateElementText('entriesStart', entriesStart);
        this.updateElementText('entriesEnd', entriesEnd);
        this.updateElementText('totalEntries', totalEntries);
        this.updateElementText('currentPage', this.currentPage);
        
        // Update button states
        const prevBtn = document.getElementById('prevPageBtn');
        const nextBtn = document.getElementById('nextPageBtn');
        
        if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
        if (nextBtn) nextBtn.disabled = entriesEnd >= totalEntries;
    }

    async viewCustomerDetails(entryId) {
        console.log('AdminDashboard: Viewing customer details for:', entryId);
        
        try {
            const doc = await this.db.collection('customerEntries').doc(entryId).get();
            if (doc.exists) {
                const data = doc.data();
                
                // Create modal or show details
                const details = `
                    <strong>Customer Details:</strong><br>
                    Name: ${data.name || 'N/A'}<br>
                    ID No: ${data.idNo || 'N/A'}<br>
                    Phone: ${data.phoneNumber || 'N/A'}<br>
                    Ticket #: ${data.ticketNumber || 'N/A'}<br>
                    Time In: ${data.timeIn || 'N/A'}<br>
                    Department: ${data.department || 'N/A'}<br>
                    Person to See: ${data.personToSee || 'N/A'}<br>
                    Reason: ${data.reasonForVisit || 'N/A'}<br>
                    Status: ${data.status || 'Pending'}<br>
                    Created: ${data.createdAt ? new Date(data.createdAt.toDate()).toLocaleString() : 'N/A'}
                `;
                
                alert(details);
            }
        } catch (error) {
            console.error('Error viewing customer details:', error);
        }
    }

    exportCustomerEntries() {
        console.log('AdminDashboard: Exporting customer entries');
        alert('Export functionality would generate a CSV file of customer entries');
        // In a real implementation, this would generate and download a CSV file
    }

    // ========== ANALYTICS FUNCTIONS ==========
    async loadAnalytics() {
        console.log('AdminDashboard: Loading analytics');
        
        try {
            const startDate = document.getElementById('analyticsStartDate')?.value;
            const endDate = document.getElementById('analyticsEndDate')?.value;
            
            if (!startDate || !endDate) {
                console.log('Analytics: Date range not set');
                return;
            }
            
            // Get entries within date range
            const snapshot = await this.db.collection('customerEntries')
                .where('date', '>=', startDate)
                .where('date', '<=', endDate)
                .get();
            
            // Calculate analytics
            const totalVisits = snapshot.size;
            const completed = snapshot.docs.filter(doc => doc.data().status === 'Completed').length;
            const completionRate = totalVisits > 0 ? Math.round((completed / totalVisits) * 100) : 0;
            const pending = snapshot.docs.filter(doc => doc.data().status === 'Pending').length;
            
            // Update analytics cards
            this.updateElementText('totalVisits', totalVisits);
            this.updateElementText('completionRate', completionRate + '%');
            this.updateElementText('pendingBacklog', pending);
            this.updateElementText('avgProcessingTime', 'Calculating...');
            
            // TODO: Calculate average processing time and changes vs previous period
            
        } catch (error) {
            console.error('Error loading analytics:', error);
        }
    }

    exportAnalyticsReport() {
        console.log('AdminDashboard: Exporting analytics report');
        alert('Analytics report export would generate a PDF/CSV report');
        // In a real implementation, this would generate and download a report
    }

    // ========== QR RATINGS FUNCTIONS ==========
    async loadQRRatings() {
        console.log('AdminDashboard: Loading QR ratings');
        // TODO: Implement QR ratings functionality
        this.updateElementText('totalQRCodes', '0');
        this.updateElementText('averageRating', '0.0');
    }

    // ========== HELPER FUNCTIONS ==========
    updateElementText(elementId, text) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = text;
        }
    }
}

// Create global instance
window.adminDashboard = new AdminDashboard();

console.log('AdminDashboard module loaded');
