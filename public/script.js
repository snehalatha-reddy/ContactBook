// Contact Book JavaScript Application

class ContactBook {
    constructor() {
        this.currentPage = 1;
        this.totalPages = 1;
        this.contacts = [];
        this.contactToDelete = null;
        
        this.initializeElements();
        this.bindEvents();
        this.loadContacts();
    }

    initializeElements() {
        // Form elements
        this.form = document.getElementById('contactForm');
        this.nameInput = document.getElementById('name');
        this.emailInput = document.getElementById('email');
        this.phoneInput = document.getElementById('phone');
        
        // Error elements
        this.nameError = document.getElementById('nameError');
        this.emailError = document.getElementById('emailError');
        this.phoneError = document.getElementById('phoneError');
        
        // Contact list elements
        this.contactsList = document.getElementById('contactsList');
        this.totalContactsSpan = document.getElementById('totalContacts');
        this.loadingSpinner = document.getElementById('loadingSpinner');
        this.errorMessage = document.getElementById('errorMessage');
        this.errorText = document.getElementById('errorText');
        this.emptyState = document.getElementById('emptyState');
        
        // Pagination elements
        this.pagination = document.getElementById('pagination');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.pageInfo = document.getElementById('pageInfo');
        
        // Modal elements
        this.deleteModal = document.getElementById('deleteModal');
        this.contactPreview = document.getElementById('contactPreview');
        this.closeModal = document.getElementById('closeModal');
        this.cancelDelete = document.getElementById('cancelDelete');
        this.confirmDelete = document.getElementById('confirmDelete');
    }

    bindEvents() {
        // Form submission
        this.form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Real-time validation
        this.nameInput.addEventListener('input', () => this.validateName());
        this.emailInput.addEventListener('input', () => this.validateEmail());
        this.phoneInput.addEventListener('input', (e) => this.formatPhone(e));
        
        // Pagination
        this.prevBtn.addEventListener('click', () => this.previousPage());
        this.nextBtn.addEventListener('click', () => this.nextPage());
        
        // Modal events
        this.closeModal.addEventListener('click', () => this.hideModal());
        this.cancelDelete.addEventListener('click', () => this.hideModal());
        this.confirmDelete.addEventListener('click', () => this.deleteContact());
        
        // Close modal when clicking outside
        this.deleteModal.addEventListener('click', (e) => {
            if (e.target === this.deleteModal) {
                this.hideModal();
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideModal();
            }
        });
    }

    // Form handling
    async handleFormSubmit(e) {
        e.preventDefault();
        
        if (!this.validateForm()) {
            return;
        }
        
        const formData = new FormData(this.form);
        const contactData = {
            name: formData.get('name').trim(),
            email: formData.get('email').trim(),
            phone: formData.get('phone').replace(/\D/g, '') // Remove non-digits
        };
        
        try {
            this.showLoading();
            const response = await fetch('/contacts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(contactData)
            });
            
            const result = await response.json();
            
            if (response.ok) {
                this.showSuccessMessage('Contact added successfully!');
                this.form.reset();
                this.clearErrors();
                await this.loadContacts(); // Reload to show new contact
            } else {
                this.showError(result.error || 'Failed to add contact');
            }
        } catch (error) {
            console.error('Error adding contact:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    // Validation methods
    validateForm() {
        let isValid = true;
        
        isValid &= this.validateName();
        isValid &= this.validateEmail();
        isValid &= this.validatePhone();
        
        return isValid;
    }

    validateName() {
        const name = this.nameInput.value.trim();
        if (!name) {
            this.showErrorField(this.nameInput, this.nameError, 'Name is required');
            return false;
        } else if (name.length < 2) {
            this.showErrorField(this.nameInput, this.nameError, 'Name must be at least 2 characters');
            return false;
        } else {
            this.clearErrorField(this.nameInput, this.nameError);
            return true;
        }
    }

    validateEmail() {
        const email = this.emailInput.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!email) {
            this.showErrorField(this.emailInput, this.emailError, 'Email is required');
            return false;
        } else if (!emailRegex.test(email)) {
            this.showErrorField(this.emailInput, this.emailError, 'Please enter a valid email address');
            return false;
        } else {
            this.clearErrorField(this.emailInput, this.emailError);
            return true;
        }
    }

    validatePhone() {
        const phone = this.phoneInput.value.replace(/\D/g, '');
        
        if (!phone) {
            this.showErrorField(this.phoneInput, this.phoneError, 'Phone number is required');
            return false;
        } else if (phone.length !== 10) {
            this.showErrorField(this.phoneInput, this.phoneError, 'Phone number must be exactly 10 digits');
            return false;
        } else {
            this.clearErrorField(this.phoneInput, this.phoneError);
            return true;
        }
    }

    formatPhone(e) {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length > 10) {
            value = value.substring(0, 10);
        }
        
        // Format as XXX-XXX-XXXX
        if (value.length >= 6) {
            value = value.substring(0, 3) + '-' + value.substring(3, 6) + '-' + value.substring(6);
        } else if (value.length >= 3) {
            value = value.substring(0, 3) + '-' + value.substring(3);
        }
        
        e.target.value = value;
        this.validatePhone();
    }

    showErrorField(input, errorElement, message) {
        input.classList.add('error');
        errorElement.textContent = message;
        errorElement.classList.add('show');
    }

    clearErrorField(input, errorElement) {
        input.classList.remove('error');
        errorElement.classList.remove('show');
    }

    clearErrors() {
        this.clearErrorField(this.nameInput, this.nameError);
        this.clearErrorField(this.emailInput, this.emailError);
        this.clearErrorField(this.phoneInput, this.phoneError);
    }

    // Contact loading and display
    async loadContacts(page = 1) {
        try {
            this.showLoading();
            const response = await fetch(`/contacts?page=${page}&limit=10`);
            const data = await response.json();
            
            if (response.ok) {
                this.contacts = data.contacts;
                this.currentPage = data.pagination.currentPage;
                this.totalPages = data.pagination.totalPages;
                this.updateContactsDisplay();
                this.updatePagination(data.pagination);
                this.updateStats(data.pagination.totalContacts);
                this.hideError();
            } else {
                this.showError(data.error || 'Failed to load contacts');
            }
        } catch (error) {
            console.error('Error loading contacts:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    updateContactsDisplay() {
        if (this.contacts.length === 0) {
            this.showEmptyState();
            return;
        }
        
        this.hideEmptyState();
        this.contactsList.innerHTML = '';
        
        this.contacts.forEach(contact => {
            const contactElement = this.createContactElement(contact);
            this.contactsList.appendChild(contactElement);
        });
    }

    createContactElement(contact) {
        const contactDiv = document.createElement('div');
        contactDiv.className = 'contact-item';
        contactDiv.innerHTML = `
            <div class="contact-info">
                <div class="contact-name">
                    <i class="fas fa-user"></i>
                    ${this.escapeHtml(contact.name)}
                </div>
                <div class="contact-details">
                    <div class="contact-detail">
                        <i class="fas fa-envelope"></i>
                        ${this.escapeHtml(contact.email)}
                    </div>
                    <div class="contact-detail">
                        <i class="fas fa-phone"></i>
                        ${this.formatPhoneDisplay(contact.phone)}
                    </div>
                </div>
            </div>
            <div class="contact-actions">
                <button class="delete-btn" onclick="contactBook.showDeleteModal(${contact.id}, '${this.escapeHtml(contact.name)}')" title="Delete contact">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        return contactDiv;
    }

    formatPhoneDisplay(phone) {
        if (phone.length === 10) {
            return `${phone.substring(0, 3)}-${phone.substring(3, 6)}-${phone.substring(6)}`;
        }
        return phone;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Pagination
    updatePagination(paginationData) {
        if (paginationData.totalPages <= 1) {
            this.pagination.style.display = 'none';
            return;
        }
        
        this.pagination.style.display = 'flex';
        this.pageInfo.textContent = `Page ${paginationData.currentPage} of ${paginationData.totalPages}`;
        
        this.prevBtn.disabled = !paginationData.hasPrevPage;
        this.nextBtn.disabled = !paginationData.hasNextPage;
        
        this.prevBtn.style.opacity = paginationData.hasPrevPage ? '1' : '0.5';
        this.nextBtn.style.opacity = paginationData.hasNextPage ? '1' : '0.5';
    }

    async previousPage() {
        if (this.currentPage > 1) {
            await this.loadContacts(this.currentPage - 1);
        }
    }

    async nextPage() {
        if (this.currentPage < this.totalPages) {
            await this.loadContacts(this.currentPage + 1);
        }
    }

    // Delete functionality
    showDeleteModal(contactId, contactName) {
        this.contactToDelete = contactId;
        this.contactPreview.innerHTML = `
            <div class="contact-name">
                <i class="fas fa-user"></i>
                ${this.escapeHtml(contactName)}
            </div>
        `;
        this.deleteModal.classList.add('show');
    }

    hideModal() {
        this.deleteModal.classList.remove('show');
        this.contactToDelete = null;
    }

    async deleteContact() {
        if (!this.contactToDelete) return;
        
        try {
            this.showLoading();
            const response = await fetch(`/contacts/${this.contactToDelete}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (response.ok) {
                this.showSuccessMessage('Contact deleted successfully!');
                this.hideModal();
                await this.loadContacts(this.currentPage); // Reload current page
            } else {
                this.showError(result.error || 'Failed to delete contact');
            }
        } catch (error) {
            console.error('Error deleting contact:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    // UI state management
    showLoading() {
        this.loadingSpinner.style.display = 'block';
        this.contactsList.style.display = 'none';
        this.emptyState.style.display = 'none';
        this.pagination.style.display = 'none';
    }

    hideLoading() {
        this.loadingSpinner.style.display = 'none';
        this.contactsList.style.display = 'grid';
    }

    showError(message) {
        this.errorText.textContent = message;
        this.errorMessage.style.display = 'flex';
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    hideError() {
        this.errorMessage.style.display = 'none';
    }

    showSuccessMessage(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.innerHTML = `
            <i class="fas fa-check-circle"></i>
            ${message}
        `;
        
        const contactsSection = document.querySelector('.contacts-section');
        contactsSection.insertBefore(successDiv, contactsSection.firstChild);
        
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }

    showEmptyState() {
        this.emptyState.style.display = 'block';
        this.contactsList.style.display = 'none';
        this.pagination.style.display = 'none';
    }

    hideEmptyState() {
        this.emptyState.style.display = 'none';
        this.contactsList.style.display = 'grid';
    }

    updateStats(totalContacts) {
        this.totalContactsSpan.textContent = `${totalContacts} contact${totalContacts !== 1 ? 's' : ''}`;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.contactBook = new ContactBook();
});
