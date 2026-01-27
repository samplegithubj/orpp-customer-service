// Customer Form Module for Unified System
class CustomerForm {
    constructor() {
        this.db = firebase.firestore();
        this.today = new Date().toISOString().split('T')[0];
        this.departmentOfficers = this.getDepartmentOfficers();
        // Don't auto-initialize - wait for initialize() to be called manually
        console.log('CustomerForm: Constructor called (waiting for manual initialize)');
    }

    getDepartmentOfficers() {
        return {
            // HQ Departments
            'ICT': ['Bryan Alphayo Odhiambo', 'Josephat Palanga Nyongesa', 'Lenard Kibet Rotich', 'Robert Gakuo Waithaka'],
            'Accounting Services': ['Douglas Wanzala Osores', 'Gladys Onaya Morara', 'James Amos Ekasiba', 'Josephat Muli Kombo', 'Mona Akinyi Orowe', 'Nicholas Kiunga Kaburu', 'Stellamaris Mutindi Kioko'],
            'Administration': ['Lailac Awuor Ayoma', 'Christopher Kipkoech', 'Daniel Mnangat', 'David Sejero', 'Erickson Mutisya John', 'Gabriel Ojiambo Ouma', 'Hilda Chari Birya', 'Harrison Kalama Karisa', 'Isack Osman Hussein', 'Jane Njeri Kamau', 'Josephine Wanjiru Mbugua', 'Lillian Njeri Nduati', 'Maryline Wanjiru Kimani', 'Mathew Kiprotich', 'Mary Wambui Ngaii', 'Phares Njiiri Mukuria', 'Ruth Barongo Kerito', 'Stephen Mogaka Ondieki', 'Winnie Mutheu Kaloki'],
            'Compliance': ['Daniel Ngugi Kinuthia', 'Frankline Oramat Lekakeny', 'Getrude Mbithe Muasya', 'Geraldine Ferraroh Mukele', 'Hassan Anzofu Maloba', 'Joyce Margaret Onyango', 'Loserian Tukei Lodupo', 'Mercy Jepchumba Kiptoo', 'Winn Karimi Mbaabu'],
            'Corporate Communications': ['Brenda Nduta Kamau', 'David Wanyoike Mugo', 'Damaris Wambui Mwaniki', 'Elizabeth Mutile Nguma', 'Karen Nyambura Kimani', 'John Mutethia Mberia', 'Richard Odhiambo Omondi'],
            'Field Services Coordination': ['Joshua Ngala Ouma', 'Lucy Kemunto Nyagwoka'],
            'Finance & Political Parties Fund': ['Joshua Masila Kimulu', 'Kelvin Kibor Yatich', 'Mathew Lemain Sinteria'],
            'Human Resource Management': ['Abdiaziz Issack Mohamed', 'Damaris Josy Mwendwa', 'Elizabeth Wakesho Katuu', 'Joyce Wambui Njoroge', 'Mary Mali Kavindu', 'Miriam Wambui Mwaniki'],
            'Internal Audit & Assurance': ['Naum Chemesunde Kosgey'],
            'Legal & Advisory Services': ['Chrispinus Wakoko Wafula', 'Elizabeth Wangai Ndwiga'],
            'Partnerships & Resource Mobilization': ['Beatrice Muthoni Nderi', 'Kenneth Kariuki Kaniah'],
            'Planning & Research': ['Abdirahman Abdullahi Hussein', 'Beatrice Adera Amollo', 'Joseph Kanja Kariuki'],
            'Political Parties Capacity Building': ['Anastacia Njeri Kaberere', 'Doreen Wanjiku Maina'],
            'Records Management': ['Duncan Odhiambo Njoga', 'Julia Lando Ngoche', 'Justus Kaburu Osoro', 'Joan Jepchirchir Sirma', 'Mathew Kiprop Siror', 'Naomi Muhando', 'Patriciah Muthoni Mugo', 'Sabdiyo Molu Ibrae', 'Saqib Shuku Kazungu', 'Victoria Mutheu Michael', 'Winnfred Chiku Mbotela', 'Winnie Buyaki Ocharo'],
            'Registration': ['Amanda Wangari Maseno', 'George Odongo Kimah', 'Mary Wanza Maingi', 'Locha Erukudi'],
            'Supply Chain Management': ['Boniface Makumi Mwololo', 'Christine Makena Kithinji', 'Esther Nyathira Kiarie', 'Netty Amondi Ombuoro', 'Eunice Wahu Njoroge'],
            'Assistant Registrar of Political Parties': ['Ali Abdullahi Surraw', 'Agatha Wanjiku Wahome', 'Florene Tabu Birya'],
            'Registrar of Political Parties': ['John Cox Lorionokou'],
            // Regional Offices - Field Services Coordination
            'Mombasa': ['Chinyavu Tom Kadenge', 'Joseph Kitsango Raya', 'Susane Shighadi Mwaingo'],
            'Machakos': ['Janet Hope Nandwa', 'Lucia Nduki Kilonzo'],
            'Isiolo': ['Gullied Isaack Mohamed', 'Hassan Abdisalan Mohammed'],
            'Nakuru': ['David Longorok Emase', 'John Mwaura Wairimu'],
            'Uasin Gishu': ['Adams Kibiwot Kipkoskei'],
            'Nyahururu': ['Charles Kiambi Njagi', 'James Munge Michuki'],
            'Garissa': ['Ifrah Isaak Ibrahim', 'Ismail Muktar Khalif'],
            'Kilifi': ['Laura Nimwaka Mbaji', 'Marjorie Damaris Okeyo'],
            'Nyeri': ['Judy Gathoni Ngaruiya', 'Daniel Mwangi Njambi'],
            'Kisumu': ['Ezekiel Odongo Obonyo', 'Christine Awuor Bwana'],
            'Trans-Nzoia': ['Serah C. Wachira', 'Evans Kipila Oloretu'],
            'Bungoma': ['Willy Kipkorir Sigei', 'Adannoor Ibrahim Abdullahi']
        };
    }


    
    // Helper function to safely get element by ID
    getElement(id) {
        const element = document.getElementById(id);
        if (!element) {
            console.warn(`Element #${id} not found`);
        }
        return element;
    }
    
    // Helper function to safely set value
    setValue(id, value) {
        const element = this.getElement(id);
        if (element) {
            if (element.type === 'checkbox') {
                element.checked = value;
            } else if (element.tagName === 'SELECT') {
                element.value = value;
            } else {
                element.value = value;
            }
        }
    }    // Public initialize method - must be called manually after HTML is loaded
    initialize() {
        console.log('CustomerForm: Manual initialization starting...');
        
        // Wait for DOM to be ready and check if form exists
        const maxAttempts = 20; // Increase attempts
        let attempts = 0;
        
        const tryInitialize = () => {
            const form = document.getElementById('customerForm');
            if (form) {
                console.log('CustomerForm: Form found, setting up event listeners...');
                this.setupEventListeners();
                
                // Check current state of form sections
                const idSearchSection = document.getElementById('idSearchSection');
                const customerDetailsSection = document.getElementById('customerDetailsSection');
                console.log('CustomerForm sections check:', {
                    idSearchSection: !!idSearchSection,
                    customerDetailsSection: !!customerDetailsSection,
                    idSearchHasActive: idSearchSection ? idSearchSection.classList.contains('active') : 'N/A',
                    detailsHasActive: customerDetailsSection ? customerDetailsSection.classList.contains('active') : 'N/A'
                });
                
                // Ensure search section is visible
                if (idSearchSection && customerDetailsSection) {
                    if (!idSearchSection.classList.contains('active')) {
                        console.log('CustomerForm: Making ID search section active');
                        this.showIdSearchSection();
                    } else {
                        console.log('CustomerForm: ID search section already active');
                    }
                }
                
                console.log('CustomerForm: Initialized successfully');
            } else if (attempts < maxAttempts) {
                attempts++;
                console.log(`CustomerForm: Form not found yet, attempt ${attempts}/${maxAttempts}`);
                setTimeout(tryInitialize, 300); // Increase delay
            } else {
                console.error('CustomerForm: Form not found after maximum attempts');
            }
        };
        
        setTimeout(tryInitialize, 500); // Increase initial delay
    }

    setupEventListeners() {
        // Search button
        const searchBtn = document.getElementById('searchBtn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.searchCustomer());
        }

        // Back to search button
        const backBtn = document.getElementById('backToSearchBtn');
        if (backBtn) {
            backBtn.addEventListener('click', () => this.showIdSearchSection());
        }

        // Form submission
        const form = document.getElementById('customerForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        // Region change
        const regionSelect = document.getElementById('hqRegion');
        if (regionSelect) {
            regionSelect.addEventListener('change', () => this.handleRegionChange());
        }

        // Floor change
        const floorSelect = document.getElementById('floor');
        if (floorSelect) {
            floorSelect.addEventListener('change', () => this.updateTicketDropdown());
        }

        // Department change
        const deptSelect = document.getElementById('department');
        if (deptSelect) {
            deptSelect.addEventListener('change', () => this.updatePersonDropdown());
        }

        // Visit type change
        const visitTypeSelect = document.getElementById('visitType');
        if (visitTypeSelect) {
            visitTypeSelect.addEventListener('change', () => this.handleVisitTypeChange());
        }

        // Reason for visit change
        const reasonSelect = document.getElementById('reasonForVisit');
        if (reasonSelect) {
            reasonSelect.addEventListener('change', () => this.handleReasonChange());
        }

        // Person to see input
        const personInput = document.getElementById('personToSee');
        if (personInput) {
            personInput.addEventListener('focus', () => this.showPersonDropdown());
            personInput.addEventListener('input', () => this.filterPersonDropdown());
        }

        // Click outside to hide dropdown
        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('personDropdown');
            if (dropdown && !e.target.closest('.person-dropdown-container')) {
                dropdown.style.display = 'none';
            }
        });

        // Clear form when ID field is focused
        const idInput = document.getElementById('idNo');
        if (idInput) {
            idInput.addEventListener('focus', () => {
                if (document.getElementById('customerDetailsSection').classList.contains('active')) {
                    this.showIdSearchSection();
                }
            });
        }
    }

    getLocationKey() {
        const region = document.getElementById('hqRegion')?.value;
        const floor = document.getElementById('floor')?.value;
        return region === 'HQ' ? `HQ_${floor?.replace(' ', '')}` : region;
    }

    async searchCustomer() {
        const idNo = document.getElementById('idNo')?.value.trim();
        console.log('searchCustomer: Starting search for ID:', idNo);
        const resultEl = document.getElementById('lookupResult');

        if (!idNo) {
            resultEl.textContent = 'Enter ID number.';
            resultEl.style.color = 'red';
            return;
        }

        resultEl.textContent = 'Searching...';
        resultEl.style.color = '#1a56db';

        try {
            const snap = await this.db.collection('customerEntries')
                .where('idNo', '==', idNo)
                .orderBy('createdAt', 'desc')
                .limit(1)
                .get();

            if (!snap.empty) {
                const data = snap.docs[0].data();
                document.getElementById('name').value = data.name || '';
                document.getElementById('phoneNumber').value = data.phoneNumber || '';
                
                // Make name and phone number read-only for existing customers
                document.getElementById('name').classList.add('read-only-field');
                document.getElementById('phoneNumber').classList.add('read-only-field');
                document.getElementById('name').readOnly = true;
                document.getElementById('phoneNumber').readOnly = true;
                
                resultEl.textContent = 'Welcome back! Details loaded.';
                resultEl.style.color = 'green';
            } else {
                // New customer - keep fields editable
                document.getElementById('name').value = '';
                document.getElementById('phoneNumber').value = '';
                document.getElementById('name').classList.remove('read-only-field');
                document.getElementById('phoneNumber').classList.remove('read-only-field');
                document.getElementById('name').readOnly = false;
                document.getElementById('phoneNumber').readOnly = false;
                
                resultEl.textContent = 'New customer. Please fill details.';
                resultEl.style.color = '#1a56db';
            }
            
            // Show customer details section after search
            this.showCustomerDetailsSection();
            
        } catch (err) {
            console.error("Search error:", err);
            resultEl.textContent = 'Search failed. Please try again.';
            resultEl.style.color = 'red';
        }
    }

    showCustomerDetailsSection() {
        console.log('showCustomerDetailsSection: Showing customer details');
        const idSearchSection = document.getElementById('idSearchSection');
        const customerDetailsSection = document.getElementById('customerDetailsSection');
        
        if (idSearchSection && customerDetailsSection) {
            idSearchSection.classList.remove('active');
            customerDetailsSection.classList.add('active');
        } else {
            console.warn('showCustomerDetailsSection: Form sections not found');
        }
    }

    showIdSearchSection() {
        console.log('showIdSearchSection: Showing ID search section');
        const customerDetailsSection = document.getElementById('customerDetailsSection');
        const idSearchSection = document.getElementById('idSearchSection');
        
        if (customerDetailsSection && idSearchSection) {
            customerDetailsSection.classList.remove('active');
            idSearchSection.classList.add('active');
        } else {
            console.warn('showIdSearchSection: Form sections not found');
            return;
        }
        
        // Clear ALL form fields when going back to search
        const fieldsToClear = [
            {id: 'idNo', type: 'text'},
            {id: 'name', type: 'text'},
            {id: 'phoneNumber', type: 'tel'},
            {id: 'hqRegion', type: 'select'},
            {id: 'floor', type: 'select'},
            {id: 'department', type: 'select'},
            {id: 'personToSee', type: 'text'},
            {id: 'reasonForVisit', type: 'select'},
            {id: 'otherReason', type: 'text'},
            {id: 'visitType', type: 'select'},
            {id: 'groupSize', type: 'number'},
            {id: 'consentGiven', type: 'checkbox'}
        ];
        
        fieldsToClear.forEach(field => {
            this.setValue(field.id, '');
        });
        
        // Clear ticket dropdown
        const ticketSelect = this.getElement('ticketNumber');
        if (ticketSelect) {
            ticketSelect.innerHTML = '<option value="">Select Ticket</option>';
        }
        
        // Reset form validation
        const form = this.getElement('customerForm');
        if (form) {
            form.classList.remove('was-validated');
        }
        
        // Remove read-only styling
        const nameField = this.getElement('name');
        const phoneField = this.getElement('phoneNumber');
        if (nameField) {
            nameField.classList.remove('read-only-field');
            nameField.readOnly = false;
        }
        if (phoneField) {
            phoneField.classList.remove('read-only-field');
            phoneField.readOnly = false;
        }
        
        // Clear lookup result
        const lookupResult = this.getElement('lookupResult');
        if (lookupResult) {
            lookupResult.textContent = '';
        }
        
        // Reset form sections
        const sectionsToHide = [
            'floorGroup',
            'personGroup', 
            'groupSizeGroup'
        ];
        
        sectionsToHide.forEach(id => {
            const element = this.getElement(id);
            if (element) {
                element.style.display = 'none';
            }
        });
        
        const otherReasonContainer = this.getElement('otherReasonContainer');
        if (otherReasonContainer) {
            otherReasonContainer.classList.add('d-none');
        }
    }

    handleRegionChange() {
        const region = document.getElementById('hqRegion').value;
        const floorGroup = document.getElementById('floorGroup');
        const personGroup = document.getElementById('personGroup');
        const dept = document.getElementById('department');

        floorGroup.style.display = 'none';
        personGroup.style.display = 'none';
        document.getElementById('floor').required = false;
        document.getElementById('personToSee').required = false;

        if (region === 'HQ') {
            floorGroup.style.display = 'block';
            personGroup.style.display = 'block';
            document.getElementById('floor').required = true;
            document.getElementById('personToSee').required = true;
            dept.value = '';
        } else if (region) {
            dept.value = 'Field Services Coordination';
            personGroup.style.display = 'block';
            document.getElementById('personToSee').required = true;
        } else {
            dept.value = '';
        }
        
        // Update person dropdown when region changes
        this.updatePersonDropdown();
        this.updateTicketDropdown();
    }

    handleVisitTypeChange() {
        const groupSizeGroup = document.getElementById('groupSizeGroup');
        const groupSizeInput = document.getElementById('groupSize');
        
        if (document.getElementById('visitType').value === 'Team/Group') {
            groupSizeGroup.style.display = 'block';
            groupSizeInput.required = true;
        } else {
            groupSizeGroup.style.display = 'none';
            groupSizeInput.required = false;
            groupSizeInput.value = '';
        }
    }

    handleReasonChange() {
        const container = document.getElementById('otherReasonContainer');
        const input = document.getElementById('otherReason');
        if (document.getElementById('reasonForVisit').value === 'Other') {
            container.classList.remove('d-none');
            input.required = true;
        } else {
            container.classList.add('d-none');
            input.required = false;
            input.value = '';
        }
    }

    updatePersonDropdown() {
        const region = document.getElementById('hqRegion').value;
        const department = document.getElementById('department').value;
        const dropdown = document.getElementById('personDropdown');
        
        if (!dropdown) return;
        
        let officers = [];
        
        if (region === 'HQ') {
            officers = this.departmentOfficers[department] || [];
        } else {
            officers = this.departmentOfficers[region] || [];
        }
        
        dropdown.innerHTML = '';
        
        if (officers.length === 0) {
            dropdown.style.display = 'none';
            return;
        }
        
        officers.forEach(officer => {
            const option = document.createElement('div');
            option.className = 'person-option';
            option.textContent = officer;
            option.addEventListener('click', () => {
                document.getElementById('personToSee').value = officer;
                dropdown.style.display = 'none';
            });
            dropdown.appendChild(option);
        });
    }

    showPersonDropdown() {
        this.updatePersonDropdown();
        const dropdown = document.getElementById('personDropdown');
        if (dropdown) {
            dropdown.style.display = 'block';
        }
    }

    filterPersonDropdown() {
        const searchTerm = document.getElementById('personToSee').value.toLowerCase();
        const options = document.querySelectorAll('.person-option');
        let hasVisibleOptions = false;
        
        options.forEach(option => {
            if (option.textContent.toLowerCase().includes(searchTerm)) {
                option.style.display = 'block';
                hasVisibleOptions = true;
            } else {
                option.style.display = 'none';
            }
        });
        
        const dropdown = document.getElementById('personDropdown');
        if (dropdown) {
            dropdown.style.display = hasVisibleOptions ? 'block' : 'none';
        }
    }

    async updateTicketDropdown() {
        const location = this.getLocationKey();
        const select = document.getElementById('ticketNumber');
        
        if (!select) return;
        
        select.innerHTML = '<option value="">Select Ticket</option>';

        if (!location) {
            select.innerHTML = '<option value="">Select Location First</option>';
            return;
        }

        try {
            const counterRef = this.db.collection('ticketCounters').doc(`${this.today}_${location}`);
            const doc = await counterRef.get();
            const used = doc.exists ? doc.data().used || [] : [];

            for (let i = 1; i <= 100; i++) {
                if (!used.includes(i)) {
                    const opt = document.createElement('option');
                    opt.value = i;
                    opt.textContent = `Ticket #${i.toString().padStart(2, '0')}`;
                    select.appendChild(opt);
                }
            }

            if (select.options.length === 1) {
                select.innerHTML = '<option value="">All 100 tickets used today</option>';
            }
        } catch (err) {
            console.error("Ticket load error:", err);
            select.innerHTML = '<option value="">Error loading tickets</option>';
        }
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        // Validate form
        if (!this.validateForm()) {
            document.getElementById('customerForm').classList.add('was-validated');
            return;
        }

        const ticketNumber = parseInt(document.getElementById('ticketNumber').value);
        if (!ticketNumber) {
            alert('Please select a ticket number.');
            return;
        }

        const region = document.getElementById('hqRegion').value;
        const reason = document.getElementById('reasonForVisit').value === 'Other'
            ? (document.getElementById('otherReason').value.trim() || 'Other')
            : document.getElementById('reasonForVisit').value;

        const visitType = document.getElementById('visitType').value;
        const groupSize = visitType === 'Team/Group' ? parseInt(document.getElementById('groupSize').value) : 1;

        const data = {
            ticketNumber,
            idNo: document.getElementById('idNo').value.trim(),
            name: document.getElementById('name').value.trim(),
            phoneNumber: document.getElementById('phoneNumber').value.trim(),
            hqRegion: region,
            floor: region === 'HQ' ? document.getElementById('floor').value : null,
            department: document.getElementById('department').value,
            personToSee: document.getElementById('personToSee').value.trim(),
            reasonForVisit: reason,
            visitType: visitType,
            groupSize: groupSize,
            timeIn: new Date().toTimeString().slice(0, 5),
            date: this.today,
            dateIn: new Date().toISOString().split('T')[0],
            status: 'Pending',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            // Save to Firebase
            const docRef = await this.db.collection('customerEntries').add(data);
            console.log('Saved to Firebase with ID:', docRef.id);

            // Sync to MySQL if available
            if (window.mysqlSync && typeof window.mysqlSync.syncCustomerEntry === 'function') {
                window.mysqlSync.syncCustomerEntry(data, docRef.id);
                console.log('MySQL sync: Customer entry synced');
            } else {
                console.log('MySQL sync: Skipping customer entry sync (not available)');
            }

            // Update ticket counter
            const location = this.getLocationKey();
            const counterRef = this.db.collection('ticketCounters').doc(`${this.today}_${location}`);
            await this.db.runTransaction(async (tx) => {
                const doc = await tx.get(counterRef);
                const used = doc.exists ? doc.data().used || [] : [];
                if (!used.includes(ticketNumber)) used.push(ticketNumber);
                tx.set(counterRef, { used, date: this.today }, { merge: true });
                
                // Sync ticket counter to MySQL if available
                if (window.mysqlSync && typeof window.mysqlSync.syncTicketCounter === 'function') {
                    window.mysqlSync.syncTicketCounter({
                        date: this.today,
                        location: location,
                        used: used
                    });
                    console.log('MySQL sync: Ticket counter synced');
                } else {
                    console.log('MySQL sync: Skipping ticket counter sync (not available)');
                }
            });

            this.showConfirmation(ticketNumber);
        } catch (err) {
            console.error("Submit error:", err);
            alert('Error submitting form. Please try again.');
        }
    }

    validateForm() {
        let isValid = true;
        
        // Check required fields
        const requiredFields = document.querySelectorAll('#customerForm [required]');
        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                isValid = false;
            }
        });

        // Check other reason if "Other" is selected
        if (document.getElementById('reasonForVisit').value === 'Other') {
            const otherReason = document.getElementById('otherReason').value.trim().toLowerCase();
            if (otherReason === 'personal') {
                alert('Reason cannot be "Personal". Please specify the real reason for your visit.');
                isValid = false;
            }
        }

        return isValid;
    }

    showConfirmation(ticket) {
        // Create or show modal
        const modal = document.getElementById('confirmationModal');
        if (modal) {
            document.getElementById('finalTicketNo').textContent = `TICKET #${ticket.toString().padStart(2, '0')}`;
            const bsModal = new bootstrap.Modal(modal);
            bsModal.show();
            
            // Handle done button
            document.getElementById('doneBtn').onclick = () => {
                bsModal.hide();
                this.showIdSearchSection();
            };
        } else {
            // Fallback to alert if modal not available
            alert(`Ticket submitted successfully! Ticket #${ticket}`);
            this.showIdSearchSection();
        }
    }
}

// Initialize when loaded
document.addEventListener('DOMContentLoaded', () => {
    window.customerForm = new CustomerForm();
});
