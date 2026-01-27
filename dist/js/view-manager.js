// View Manager for Unified System
class ViewManager {
    constructor() {
        this.views = {
            'login': document.getElementById('loginPage'),
            'customer': document.getElementById('customerView'),
            'admin': document.getElementById('adminView'),
            'officer': document.getElementById('officerView'),
            'qrcode': document.getElementById('qrCodeView'),
            'developer': document.getElementById('developerView')
        };
        
        this.setupNavigation();
    }

    setupNavigation() {
        // Navigation buttons
        const buttons = {
            'btnCustomer': 'customer',
            'btnAdmin': 'admin',
            'btnOfficer': 'officer',
            'btnQRCode': 'qrcode',
            'btnDeveloper': 'developer'
        };

        Object.entries(buttons).forEach(([buttonId, viewName]) => {
            const button = document.getElementById(buttonId);
            if (button) {
                button.addEventListener('click', () => this.showView(viewName));
            }
        });
    }

    showView(viewName) {
        // Hide all views
        Object.values(this.views).forEach(view => {
            if (view) {
                view.classList.remove('active');
            }
        });
        
        // Show selected view
        if (this.views[viewName]) {
            this.views[viewName].classList.add('active');
            
            // Update system title
            this.updateSystemTitle(viewName);
            
            // Notify unified app
            if (window.unifiedApp) {
                window.unifiedApp.showView(viewName);
            }
        }
    }

    updateSystemTitle(viewName) {
        const titles = {
            'customer': 'Customer Service Form',
            'admin': 'Admin Dashboard',
            'officer': 'Officer Dashboard',
            'qrcode': 'QR Code Generator',
            'developer': 'Developer Tools'
        };
        
        const titleElement = document.getElementById('systemTitle');
        if (titleElement && titles[viewName]) {
            titleElement.textContent = titles[viewName];
        }
    }
}

// Initialize view manager
document.addEventListener('DOMContentLoaded', () => {
    window.viewManager = new ViewManager();
});
