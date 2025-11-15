// Student Dashboard JavaScript

const API_BASE_URL = 'http://localhost:3000/api';
let authToken = localStorage.getItem('authToken');
let currentUser = JSON.parse(localStorage.getItem('userData') || '{}');
let studentData = null;

// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    if (!authToken || currentUser.role !== 'student') {
        window.location.href = 'student-login.html';
        return;
    }

    initializeApp();
});

// Toast notification system
function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };

    toast.innerHTML = `
        <i class="${icons[type] || icons.info}"></i>
        <span>${message}</span>
        <button class="toast-close">&times;</button>
    `;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 5000);

    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.parentNode.removeChild(toast);
    });
}

// API Helper
async function apiRequest(endpoint, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        }
    };

    const config = { ...defaultOptions, ...options };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

        if (response.status === 401) {
            logout();
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }

        return data;
    } catch (error) {
        console.error('API request error:', error);
        showToast(error.message, 'error');
        throw error;
    }
}

// Logout
function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    window.location.href = 'student-login.html';
}

// Initialize App
async function initializeApp() {
    setupNavigation();
    setupMenuToggle();
    
    // Set user name in header
    document.getElementById('user-name').textContent = currentUser.name || 'Student';
    document.getElementById('welcome-name').textContent = currentUser.name || 'Student';
    
    // Set today's date for attendance
    document.getElementById('attendance-date').valueAsDate = new Date();
    
    // Load dashboard
    showSection('dashboard');
}

// Navigation
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            const sectionName = item.dataset.section;
            showSection(sectionName);
        });
    });
}

// Menu Toggle
function setupMenuToggle() {
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }
}

// Section Management
async function showSection(sectionName) {
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.style.display = 'none';
        section.classList.remove('active');
    });

    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.style.display = 'block';
        targetSection.classList.add('active');

        document.getElementById('page-title').textContent = 
            sectionName.charAt(0).toUpperCase() + sectionName.slice(1);

        await loadSectionData(sectionName);
    }
}

// Load Section Data
async function loadSectionData(sectionName) {
    try {
        switch (sectionName) {
            case 'dashboard':
                await loadDashboard();
                break;
            case 'mess':
                await loadMessData();
                break;
            case 'fees':
                await loadFees();
                break;
            case 'complaints':
                await loadComplaints();
                break;
            case 'notifications':
                await loadNotifications();
                break;
            case 'profile':
                await loadProfile();
                break;
        }
    } catch (error) {
        console.error(`Error loading ${sectionName}:`, error);
    }
}

// Dashboard
async function loadDashboard() {
    try {
        const data = await apiRequest('/student/dashboard');
        
        studentData = data;
        
        // Update stats
        document.getElementById('room-number').textContent = data.room || 'Not Assigned';
        document.getElementById('pending-fees').textContent = `₹${(data.totalPendingFees || 0).toLocaleString()}`;
        document.getElementById('pending-complaints').textContent = data.pendingComplaints || 0;
        
        // Update quick info
        document.getElementById('dept-info').textContent = data.department || '-';
        document.getElementById('year-info').textContent = data.year ? `Year ${data.year}` : '-';
        document.getElementById('email-info').textContent = data.email || 'Not provided';
        document.getElementById('phone-info').textContent = data.phone || 'Not provided';
        
        // Load recent notifications
        const notifications = await apiRequest('/student/notifications?limit=3');
        displayRecentNotifications(notifications);
        
        // Update notification badge
        const unreadCount = notifications.filter(n => !n.is_read).length;
        document.getElementById('notification-count').textContent = unreadCount;
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

function displayRecentNotifications(notifications) {
    const container = document.getElementById('recent-notifications');
    
    if (!notifications || notifications.length === 0) {
        container.innerHTML = '<p class="no-data">No recent notifications</p>';
        return;
    }
    
    const html = notifications.map(n => `
        <div class="notification-item ${n.is_read ? '' : 'unread'}">
            <p>${n.message}</p>
            <small>${new Date(n.created_at).toLocaleDateString()}</small>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

// Mess Attendance
async function loadMessData() {
    try {
        // Check today's attendance
        const date = document.getElementById('attendance-date').value;
        const attendance = await apiRequest(`/student/mess-attendance?date=${date}`);
        
        // Update meal statuses
        ['Breakfast', 'Lunch', 'Dinner'].forEach(meal => {
            const record = attendance.find(a => a.meal_type === meal);
            const statusEl = document.getElementById(`${meal.toLowerCase()}-status`);
            
            if (record) {
                statusEl.innerHTML = `<span class="status-badge ${record.status.toLowerCase()}">${record.status}</span>`;
            } else {
                statusEl.innerHTML = '';
            }
        });
        
        // Load attendance history
        const history = await apiRequest('/student/mess-attendance/history');
        displayAttendanceHistory(history);
        
    } catch (error) {
        console.error('Error loading mess data:', error);
    }
}

function displayAttendanceHistory(history) {
    const tbody = document.getElementById('attendance-history');
    
    if (!history || history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="no-data">No attendance records</td></tr>';
        return;
    }
    
    // Group by date
    const grouped = {};
    history.forEach(record => {
        const date = new Date(record.att_date).toLocaleDateString();
        if (!grouped[date]) {
            grouped[date] = { Breakfast: '-', Lunch: '-', Dinner: '-' };
        }
        grouped[date][record.meal_type] = record.status === 'Present' ? 
            '<span class="status-present">✓</span>' : 
            '<span class="status-absent">✗</span>';
    });
    
    const rows = Object.keys(grouped).slice(0, 10).map(date => {
        const meals = grouped[date];
        const presentCount = Object.values(meals).filter(s => s.includes('present')).length;
        
        return `
            <tr>
                <td>${date}</td>
                <td>${meals.Breakfast}</td>
                <td>${meals.Lunch}</td>
                <td>${meals.Dinner}</td>
                <td>${presentCount}</td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = rows;
}

async function markAttendance(mealType, status) {
    const date = document.getElementById('attendance-date').value;
    
    if (!date) {
        showToast('Please select a date', 'warning');
        return;
    }
    
    try {
        await apiRequest('/student/mess-attendance', {
            method: 'POST',
            body: {
                att_date: date,
                meal_type: mealType,
                status: status
            }
        });
        
        showToast(`${mealType} marked as ${status}`, 'success');
        loadMessData();
        
    } catch (error) {
        console.error('Error marking attendance:', error);
    }
}

// Fees
async function loadFees() {
    try {
        const fees = await apiRequest('/student/fees');
        
        const hostelFees = fees.filter(f => f.fee_type === 'Hostel');
        const messFees = fees.filter(f => f.fee_type === 'Mess');
        
        displayHostelFees(hostelFees);
        displayMessFees(messFees);
        
    } catch (error) {
        console.error('Error loading fees:', error);
    }
}

function displayHostelFees(fees) {
    const container = document.getElementById('hostel-fees-list');
    
    if (!fees || fees.length === 0) {
        container.innerHTML = '<p class="no-data">No pending hostel fees</p>';
        return;
    }
    
    const html = fees.map(fee => `
        <div class="fee-item">
            <div class="fee-info">
                <h4>Hostel Fee</h4>
                <p>Due Date: ${new Date(fee.due_date).toLocaleDateString()}</p>
            </div>
            <div class="fee-amount">
                <span class="amount">₹${fee.amount.toLocaleString()}</span>
                <span class="status ${fee.payment_status.toLowerCase()}">${fee.payment_status}</span>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

function displayMessFees(fees) {
    const container = document.getElementById('mess-fees-list');
    
    if (!fees || fees.length === 0) {
        container.innerHTML = '<p class="no-data">No pending mess fees</p>';
        return;
    }
    
    const html = fees.map(fee => `
        <div class="fee-item">
            <div class="fee-info">
                <h4>Mess Fee</h4>
                <p>Billing Month: ${new Date(fee.due_date || fee.billing_month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</p>
            </div>
            <div class="fee-amount">
                <span class="amount">₹${fee.amount.toLocaleString()}</span>
                <span class="status ${fee.payment_status.toLowerCase()}">${fee.payment_status}</span>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

// Complaints
async function loadComplaints() {
    try {
        const complaints = await apiRequest('/student/complaints');
        displayComplaints(complaints);
    } catch (error) {
        console.error('Error loading complaints:', error);
    }
}

function displayComplaints(complaints) {
    const container = document.getElementById('complaints-list');
    
    if (!complaints || complaints.length === 0) {
        container.innerHTML = '<p class="no-data">No complaints filed yet</p>';
        return;
    }
    
    const html = complaints.map(c => `
        <div class="complaint-card">
            <div class="complaint-header">
                <span class="complaint-id">#${c.complaint_id}</span>
                <span class="complaint-status ${c.status.toLowerCase()}">${c.status}</span>
            </div>
            <div class="complaint-body">
                <p>${c.complaint_text}</p>
            </div>
            <div class="complaint-footer">
                <small><i class="fas fa-clock"></i> ${new Date(c.created_at).toLocaleString()}</small>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

function openNewComplaintModal() {
    const modal = createModal('File New Complaint', `
        <form id="complaint-form">
            <div class="form-group">
                <label for="complaint-text">Describe your complaint:</label>
                <textarea id="complaint-text" class="form-control" rows="5" required 
                    placeholder="Please provide detailed information about your complaint..."></textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Submit Complaint</button>
            </div>
        </form>
    `);
    
    document.getElementById('complaint-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = document.getElementById('complaint-text').value;
        
        try {
            await apiRequest('/student/complaints', {
                method: 'POST',
                body: { complaint_text: text }
            });
            
            showToast('Complaint submitted successfully', 'success');
            closeModal();
            loadComplaints();
        } catch (error) {
            console.error('Error submitting complaint:', error);
        }
    });
}

// Notifications
async function loadNotifications() {
    try {
        const notifications = await apiRequest('/student/notifications');
        displayNotifications(notifications);
        
        // Update badge
        const unreadCount = notifications.filter(n => !n.is_read).length;
        document.getElementById('notification-count').textContent = unreadCount;
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

function displayNotifications(notifications) {
    const container = document.getElementById('notifications-list');
    
    if (!notifications || notifications.length === 0) {
        container.innerHTML = '<p class="no-data">No notifications</p>';
        return;
    }
    
    const html = notifications.map(n => `
        <div class="notification-card ${n.is_read ? '' : 'unread'}">
            <div class="notification-content">
                <p>${n.message}</p>
                <small><i class="fas fa-clock"></i> ${new Date(n.created_at).toLocaleString()}</small>
            </div>
            ${!n.is_read ? `
                <button class="btn btn-sm btn-secondary" onclick="markNotificationRead(${n.notification_id})">
                    <i class="fas fa-check"></i> Mark Read
                </button>
            ` : ''}
        </div>
    `).join('');
    
    container.innerHTML = html;
}

async function markNotificationRead(id) {
    try {
        await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
        loadNotifications();
        showToast('Notification marked as read', 'success');
    } catch (error) {
        console.error('Error marking notification:', error);
    }
}

async function markAllRead() {
    try {
        const notifications = await apiRequest('/student/notifications');
        const unread = notifications.filter(n => !n.is_read);
        
        for (const n of unread) {
            await apiRequest(`/notifications/${n.notification_id}/read`, { method: 'PUT' });
        }
        
        loadNotifications();
        showToast('All notifications marked as read', 'success');
    } catch (error) {
        console.error('Error marking all notifications:', error);
    }
}

// Profile
async function loadProfile() {
    try {
        const profile = await apiRequest('/student/profile');
        
        document.getElementById('profile-name').textContent = profile.name;
        document.getElementById('profile-id').textContent = `Student ID: ${profile.student_id}`;
        document.getElementById('profile-name-input').value = profile.name;
        document.getElementById('profile-dept').value = profile.department || '';
        document.getElementById('profile-year').value = profile.year || '';
        document.getElementById('profile-room').value = profile.room || 'Not Assigned';
        document.getElementById('profile-email').value = profile.email || '';
        document.getElementById('profile-phone').value = profile.phone || '';
        
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

async function updateProfile() {
    const email = document.getElementById('profile-email').value;
    const phone = document.getElementById('profile-phone').value;
    
    try {
        await apiRequest('/student/profile', {
            method: 'PUT',
            body: { email, phone }
        });
        
        showToast('Profile updated successfully', 'success');
        loadProfile();
    } catch (error) {
        console.error('Error updating profile:', error);
    }
}

function openChangePasswordModal() {
    const modal = createModal('Change Password', `
        <form id="password-form">
            <div class="form-group">
                <label for="current-password">Current Password:</label>
                <input type="password" id="current-password" class="form-control" required>
            </div>
            <div class="form-group">
                <label for="new-password">New Password:</label>
                <input type="password" id="new-password" class="form-control" required minlength="6">
            </div>
            <div class="form-group">
                <label for="confirm-password">Confirm Password:</label>
                <input type="password" id="confirm-password" class="form-control" required>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Change Password</button>
            </div>
        </form>
    `);
    
    document.getElementById('password-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const currentPassword = document.getElementById('current-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;
        
        if (newPassword !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }
        
        try {
            await apiRequest('/student/change-password', {
                method: 'POST',
                body: { currentPassword, newPassword }
            });
            
            showToast('Password changed successfully', 'success');
            closeModal();
        } catch (error) {
            console.error('Error changing password:', error);
        }
    });
}

// Modal Helper
function createModal(title, content) {
    const modalContainer = document.getElementById('modal-container');
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeModal()"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="closeModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
        </div>
    `;
    
    modalContainer.innerHTML = '';
    modalContainer.appendChild(modal);
    
    return modal;
}

function closeModal() {
    const modalContainer = document.getElementById('modal-container');
    modalContainer.innerHTML = '';
}

// Date change handler
document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('attendance-date');
    if (dateInput) {
        dateInput.addEventListener('change', () => {
            if (document.getElementById('mess').classList.contains('active')) {
                loadMessData();
            }
        });
    }
});
