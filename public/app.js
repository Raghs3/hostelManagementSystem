// Hostel Management System - Frontend JavaScript with API Integration

const API_BASE_URL = 'http://localhost:3000/api';
let authToken = localStorage.getItem('authToken');
let currentUser = JSON.parse(localStorage.getItem('userData') || '{}');
// Local caches
let studentsCache = [];
let wfhCache = JSON.parse(localStorage.getItem('wfhList') || '{}');

// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    if (!authToken) {
        window.location.href = 'login.html';
        return;
    }

    // Initialize the application
    initializeApp();
});

// API Helper Functions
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
            // Token expired or invalid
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

// Authentication functions
function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    window.location.href = 'login.html';
}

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

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 5000);

    // Close button functionality
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.parentNode.removeChild(toast);
    });
}

// Application initialization
async function initializeApp() {
    // Set up navigation
    setupNavigation();

    // Set user info in header (using existing span)
    const userSpan = document.querySelector('.user-info span');
    if (userSpan) {
        userSpan.textContent = currentUser.username || 'Admin';
    }

    // Load dashboard by default
    showSection('dashboard');

    // Add logout functionality to user info area
    const userInfo = document.querySelector('.user-info');
    if (userInfo) {
        userInfo.style.cursor = 'pointer';
        userInfo.addEventListener('click', logout);
        userInfo.title = 'Click to logout';
    }

    // Setup theme toggle
    setupThemeToggle();
    
    // Setup menu toggle for mobile
    setupMenuToggle();
}

// Navigation setup
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();

            // Remove active class from all items
            navItems.forEach(nav => nav.classList.remove('active'));

            // Add active class to clicked item
            item.classList.add('active');

            // Show corresponding section
            const sectionName = item.dataset.section;
            showSection(sectionName);
        });
    });
}

// Theme toggle setup
function setupThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-theme');
            const icon = themeToggle.querySelector('i');
            if (icon) {
                icon.className = document.body.classList.contains('dark-theme') 
                    ? 'fas fa-sun' 
                    : 'fas fa-moon';
            }
        });
    }
}

// Menu toggle setup
function setupMenuToggle() {
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }
}

// Section management
async function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.style.display = 'none';
        section.classList.remove('active');
    });

    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.style.display = 'block';
        targetSection.classList.add('active');

        // Update page title
        const pageTitle = document.getElementById('page-title');
        if (pageTitle) {
            pageTitle.textContent = sectionName.charAt(0).toUpperCase() + sectionName.slice(1);
        }

        // Load section data
        await loadSectionData(sectionName);
    }
}

// Load data for each section
async function loadSectionData(sectionName) {
    try {
        switch (sectionName) {
            case 'dashboard':
                await loadDashboard();
                break;
            case 'students':
                await loadStudents();
                break;
            case 'rooms':
                await loadRooms();
                break;
            case 'allotments':
                await loadAllotments();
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
        }
    } catch (error) {
        console.error(`Error loading ${sectionName}:`, error);
        showToast(`Error loading ${sectionName}: ${error.message}`, 'error');
    }
}

// Dashboard functions
async function loadDashboard() {
    try {
        const stats = await apiRequest('/dashboard');

        // Update dashboard cards with correct IDs
        document.getElementById('total-students').textContent = stats.totalStudents || '0';
        document.getElementById('available-rooms').textContent = stats.availableRooms || '0';
        document.getElementById('pending-fees').textContent = `₹${(stats.pendingFees || 0).toLocaleString()}`;
        document.getElementById('pending-complaints').textContent = stats.pendingComplaints || '0';
    } catch (error) {
        console.error('Error loading dashboard:', error);
        // Show default values if API fails
        document.getElementById('total-students').textContent = '0';
        document.getElementById('available-rooms').textContent = '0';
        document.getElementById('pending-fees').textContent = '₹0';
        document.getElementById('pending-complaints').textContent = '0';
    }
}

// Students functions
async function loadStudents() {
    try {
        const students = await apiRequest('/students');
        studentsCache = students || [];
        displayStudents(studentsCache);
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

function displayStudents(students) {
    const container = document.getElementById('students-table-body');

    if (!container) {
        console.error('Students table body not found');
        return;
    }

    if (students.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="no-data">No students found</td></tr>';
        return;
    }

    const rows = students.map((student, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${student.student_id}</td>
            <td>${student.name}</td>
            <td>${student.department}</td>
            <td>${student.year}</td>
            <td>${student.room || 'Not Assigned'}</td>
            <td class="actions">
                <button class="btn btn-sm btn--primary" onclick="editStudent(${student.student_id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn--secondary" onclick="changeStudentRoom(${student.student_id})" title="Change Room">
                    <i class="fas fa-exchange-alt"></i>
                </button>
                <button class="btn btn-sm btn--danger" onclick="deleteStudent(${student.student_id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    container.innerHTML = rows;
}

// Student search/filter binding (client-side)
const studentSearchInput = document.getElementById('student-search');
if (studentSearchInput) {
    studentSearchInput.addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        const dept = document.getElementById('department-filter')?.value || '';
        const filtered = studentsCache.filter(s => {
            const matchesQ = q === '' || (`${s.name}`.toLowerCase().includes(q) || `${s.student_id}`.toLowerCase().includes(q));
            const matchesDept = !dept || s.department === dept;
            return matchesQ && matchesDept;
        });
        displayStudents(filtered);
    });
}

const deptFilter = document.getElementById('department-filter');
if (deptFilter) {
    deptFilter.addEventListener('change', () => {
        const q = document.getElementById('student-search')?.value.trim().toLowerCase() || '';
        const dept = deptFilter.value;
        const filtered = studentsCache.filter(s => {
            const matchesQ = q === '' || (`${s.name}`.toLowerCase().includes(q) || `${s.student_id}`.toLowerCase().includes(q));
            const matchesDept = !dept || s.department === dept;
            return matchesQ && matchesDept;
        });
        displayStudents(filtered);
    });
}

async function addStudent() {
    const name = prompt('Enter student name:');
    const department = prompt('Enter department:');
    const year = parseInt(prompt('Enter year:'));

    if (!name || !department || !year) {
        showToast('All fields are required', 'error');
        return;
    }

    try {
        await apiRequest('/students', {
            method: 'POST',
            body: { name, department, year }
        });

        showToast('Student added successfully', 'success');
        loadStudents();
    } catch (error) {
        console.error('Error adding student:', error);
    }
}

async function editStudent(id) {
    // Simple edit implementation - in a real app, you'd use a modal
    const name = prompt('Enter new name:');
    const department = prompt('Enter new department:');
    const year = parseInt(prompt('Enter new year:'));

    if (!name || !department || !year) return;

    try {
        await apiRequest(`/students/${id}`, {
            method: 'PUT',
            body: { name, department, year }
        });

        showToast('Student updated successfully', 'success');
        loadStudents();
    } catch (error) {
        console.error('Error updating student:', error);
    }
}

async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
        await apiRequest(`/students/${id}`, {
            method: 'DELETE'
        });

        showToast('Student deleted successfully', 'success');
        loadStudents();
    } catch (error) {
        console.error('Error deleting student:', error);
    }
}

// Rooms functions
async function loadRooms() {
    try {
        const rooms = await apiRequest('/rooms');
        displayRooms(rooms);
    } catch (error) {
        console.error('Error loading rooms:', error);
    }
}

function displayRooms(rooms) {
    const container = document.getElementById('rooms-grid');

    if (!container) {
        console.error('Rooms grid container not found');
        return;
    }

    if (rooms.length === 0) {
        container.innerHTML = '<div class="empty-state">No rooms found</div>';
        return;
    }

    const roomCards = rooms.map(room => `
        <div class="room-card ${room.status}">
            <div class="room-header">
                <h3>Room ${room.room_id}</h3>
                <span class="status-badge ${room.status}">${room.status}</span>
            </div>
            <div class="room-info">
                <p><strong>Capacity:</strong> ${room.capacity}</p>
                <p><strong>Occupied:</strong> ${room.occupied || 0}</p>
                <p><strong>Available:</strong> ${room.capacity - (room.occupied || 0)}</p>
            </div>
            ${room.occupants && room.occupants.length > 0 ? `
                <div class="occupants">
                    <strong>Occupants:</strong>
                    <ul>
                        ${room.occupants.map(name => `<li>${name}</li>`).join('')}
                    </ul>
                </div>
            ` : '<div class="occupants"><em>No occupants</em></div>'}
            <div class="room-actions">
                <button class="btn btn-sm btn--primary" onclick="editRoom(${room.room_id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
            </div>
        </div>
    `).join('');

    container.innerHTML = roomCards;
}

// Allotments functions
async function loadAllotments() {
    try {
        const allotments = await apiRequest('/allotments');
        displayAllotments(allotments);
    } catch (error) {
        console.error('Error loading allotments:', error);
    }
}

function displayAllotments(allotments) {
    const container = document.getElementById('allotments-table-body');

    if (!container) {
        console.error('Allotments table body not found');
        return;
    }

    if (allotments.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="no-data">No active allotments found</td></tr>';
        return;
    }

    const rows = allotments.map((allotment, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${allotment.allotment_id}</td>
            <td>${allotment.student_name}</td>
            <td>Room ${allotment.room_id}</td>
            <td>${new Date(allotment.start_date).toLocaleDateString()}</td>
            <td>${allotment.end_date ? new Date(allotment.end_date).toLocaleDateString() : 'Active'}</td>
            <td>
                <span class="status-badge ${allotment.end_date ? 'ended' : 'active'}">
                    ${allotment.end_date ? 'Ended' : 'Active'}
                </span>
            </td>
            <td class="actions">
                ${!allotment.end_date ? `
                    <button class="btn btn-sm btn--warning" onclick="endAllotment(${allotment.allotment_id})">
                        <i class="fas fa-stop"></i> End
                    </button>
                ` : ''}
            </td>
        </tr>
    `).join('');

    container.innerHTML = rows;
}

async function endAllotment(id) {
    if (!confirm('Are you sure you want to end this allotment?')) return;

    try {
        await apiRequest(`/allotments/${id}/end`, {
            method: 'PUT'
        });

        showToast('Allotment ended successfully', 'success');
        loadAllotments();
        loadRooms(); // Refresh room status
    } catch (error) {
        console.error('Error ending allotment:', error);
    }
}

// Mess functions
async function loadMessData() {
    try {
        const [attendance, pricing] = await Promise.all([
            apiRequest('/mess-attendance'),
            apiRequest('/mess-pricing')
        ]);
            // Sort attendance by date desc then student_name
            attendance.sort((a,b) => {
                const da = new Date(a.att_date), db = new Date(b.att_date);
                if (db - da !== 0) return db - da;
                return (a.student_name || '').localeCompare(b.student_name || '');
            });

            displayMessAttendance(attendance);
        displayMessPricing(pricing);
        setupMessTabs();
    } catch (error) {
        console.error('Error loading mess data:', error);
    }
}

// Setup mess tab functionality
function setupMessTabs() {
    const tabButtons = document.querySelectorAll('.mess-tabs .tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');

            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            // Add active class to clicked button and corresponding content
            button.classList.add('active');
            document.getElementById(`${tabId}-tab`).classList.add('active');
        });
    });
}

function displayMessAttendance(attendance) {
    const container = document.getElementById('attendance-table-body');

    if (!container) {
        console.error('Attendance table body not found');
        return;
    }

    if (attendance.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="no-data">No attendance records found</td></tr>';
        return;
    }

    const rows = attendance.map((record, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${record.attendance_id}</td>
            <td>${record.student_name}</td>
            <td>${new Date(record.att_date).toLocaleDateString()}</td>
            <td>${record.meal_type}</td>
            <td>
                <span class="status-badge ${record.status.toLowerCase()}">${record.status}</span>
            </td>
            <td class="actions">
                <button class="btn btn-sm btn--primary" onclick="editAttendance(${record.attendance_id})">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        </tr>
    `).join('');

    container.innerHTML = rows;
}

function displayMessPricing(pricing) {
    const container = document.getElementById('pricing-list');

    if (!container) {
        console.error('Pricing list container not found');
        return;
    }

    if (pricing.length === 0) {
        container.innerHTML = '<div class="no-data">No pricing data found</div>';
        return;
    }

    const cards = pricing.map(meal => `
        <div class="price-card">
            <h4>${meal.meal_type}</h4>
            <p class="price">₹${meal.price}</p>
            <button class="btn btn-sm btn--primary" onclick="updateMealPrice('${meal.meal_type}', ${meal.price})">
                <i class="fas fa-edit"></i> Update Price
            </button>
        </div>
    `).join('');

    container.innerHTML = cards;
}

async function updateMealPrice(mealType, currentPrice) {
    const newPrice = parseFloat(prompt(`Enter new price for ${mealType}:`, currentPrice));

    if (!newPrice || newPrice <= 0) return;

    try {
        await apiRequest(`/mess-pricing/${mealType}`, {
            method: 'PUT',
            body: { price: newPrice }
        });

        showToast(`${mealType} price updated successfully`, 'success');
        loadMessData();
    } catch (error) {
        console.error('Error updating meal price:', error);
    }
}

// Fees functions
async function loadFees() {
    try {
        const response = await apiRequest('/fees');
        const fees = response || [];
        
        // Separate hostel and mess fees
        const hostelFees = fees.filter(fee => fee.fee_type === 'Hostel');
        const messFees = fees.filter(fee => fee.fee_type === 'Mess');
        
        displayHostelFees(hostelFees);
        displayMessFees(messFees);
    } catch (error) {
        console.error('Error loading fees:', error);
        showToast('Failed to load fees', 'error');
    }
}

function displayHostelFees(fees) {
    const container = document.getElementById('hostel-fees-table-body');

    if (!container) {
        console.error('Hostel fees table body not found');
        return;
    }

    if (fees.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="no-data">No hostel fee records found</td></tr>';
        return;
    }

    const rows = fees.map((fee, index) => {
        const emailSent = fee.email_sent === 1;
        return `
        <tr>
            <td>${index + 1}</td>
            <td>${fee.fee_id}</td>
            <td>${fee.student_name}</td>
            <td>Rs${fee.amount}</td>
            <td>${fee.due_date ? new Date(fee.due_date).toLocaleDateString() : 'N/A'}</td>
            <td>
                <span class="status-badge ${fee.payment_status.toLowerCase()}">${fee.payment_status}</span>
            </td>
            <td>
                ${emailSent ? 
                    '<span class="status-badge" style="background: #28a745;">✓ Sent</span>' : 
                    '<span class="status-badge" style="background: #6c757d;">Not Sent</span>'
                }
            </td>
            <td class="actions">
                ${fee.payment_status === 'Pending' ? `
                    <button class="btn btn-sm btn--success" onclick="markFeePaid(${fee.fee_id}, 'Hostel')" title="Mark as Paid">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-sm btn--primary" onclick="sendIndividualFeeEmail('hostel', ${fee.fee_id})" title="Send Email Reminder">
                        <i class="fas fa-envelope"></i>
                    </button>
                ` : ''}
            </td>
        </tr>
    `;
    }).join('');

    container.innerHTML = rows;
}

function displayMessFees(fees) {
    const container = document.getElementById('mess-fees-table-body');

    if (!container) {
        console.error('Mess fees table body not found');
        return;
    }

    if (fees.length === 0) {
        container.innerHTML = '<tr><td colspan="8" class="no-data">No mess fee records found</td></tr>';
        return;
    }

    const rows = fees.map((fee, index) => {
        const emailSent = fee.email_sent === 1;
        return `
        <tr>
            <td>${index + 1}</td>
            <td>${fee.fee_id}</td>
            <td>${fee.student_name}</td>
            <td>Rs${fee.amount}</td>
            <td>${fee.due_date ? new Date(fee.due_date).toLocaleDateString() : 'N/A'}</td>
            <td>
                <span class="status-badge ${fee.payment_status.toLowerCase()}">${fee.payment_status}</span>
            </td>
            <td>
                ${emailSent ? 
                    '<span class="status-badge" style="background: #28a745;">✓ Sent</span>' : 
                    '<span class="status-badge" style="background: #6c757d;">Not Sent</span>'
                }
            </td>
            <td class="actions">
                ${fee.payment_status === 'Pending' ? `
                    <button class="btn btn-sm btn--success" onclick="markFeePaid(${fee.fee_id}, 'Mess')" title="Mark as Paid">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-sm btn--primary" onclick="sendIndividualFeeEmail('mess', ${fee.fee_id})" title="Send Email Reminder">
                        <i class="fas fa-envelope"></i>
                    </button>
                ` : ''}
            </td>
        </tr>
    `;
    }).join('');

    container.innerHTML = rows;
}

function showFeeTab(type) {
    // Remove active class from all tabs and contents
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    // Add active class to selected tab and content
    event.target.classList.add('active');
    document.getElementById(`${type}-fees-tab`).classList.add('active');
}

async function markFeePaid(feeId, feeType) {
    try {
        await apiRequest(`/fees/${feeId}/pay`, {
            method: 'PUT',
            body: { fee_type: feeType }
        });

        showToast('Fee marked as paid successfully', 'success');
        loadFees();
    } catch (error) {
        console.error('Error marking fee as paid:', error);
    }
}

// Complaints functions
async function loadComplaints() {
    try {
        const complaints = await apiRequest('/complaints');
        displayComplaints(complaints);
    } catch (error) {
        console.error('Error loading complaints:', error);
    }
}

function displayComplaints(complaints) {
    const container = document.getElementById('complaints-table-body');

    if (!container) {
        console.error('Complaints table body not found');
        return;
    }

    if (complaints.length === 0) {
        container.innerHTML = '<tr><td colspan="7" class="no-data">No complaints found</td></tr>';
        return;
    }

    const rows = complaints.map((complaint, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${complaint.complaint_id}</td>
            <td>${complaint.student_name || 'Anonymous'}</td>
            <td>${complaint.complaint_text}</td>
            <td>
                <span class="status-badge ${complaint.status.toLowerCase()}">${complaint.status}</span>
            </td>
            <td>${new Date(complaint.created_at).toLocaleDateString()}</td>
            <td class="actions">
                ${complaint.status === 'Pending' ? `
                    <button class="btn btn-sm btn--success" onclick="resolveComplaint(${complaint.complaint_id})">
                        <i class="fas fa-check"></i> Resolve
                    </button>
                ` : ''}
            </td>
        </tr>
    `).join('');

    container.innerHTML = rows;
}

async function resolveComplaint(id) {
    try {
        await apiRequest(`/complaints/${id}/resolve`, {
            method: 'PUT'
        });

        showToast('Complaint resolved successfully', 'success');
        loadComplaints();
    } catch (error) {
        console.error('Error resolving complaint:', error);
    }
}

// Work From Home feature removed — related client functions deleted

// Notifications functions
async function loadNotifications() {
    try {
        const notifications = await apiRequest('/notifications');
        displayNotifications(notifications);
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

function displayNotifications(notifications) {
    const container = document.getElementById('notifications-list');

    if (!container) return;

    if (!notifications || notifications.length === 0) {
        container.innerHTML = '<p class="no-data">No notifications found</p>';
        return;
    }

    const list = notifications.map(notification => {
        const isRead = notification.is_read && Number(notification.is_read) === 1;
        const unreadClass = isRead ? '' : 'notification-unread';
        return `
        <div class="notification-item ${unreadClass}" data-id="${notification.notification_id}">
            <div class="notification-content">
                <p>${notification.message}</p>
                <small>
                    ${notification.student_name ? `For: ${notification.student_name} • ` : ''}
                    ${new Date(notification.created_at).toLocaleString()}
                </small>
            </div>
            <div class="notification-actions">
                ${!isRead ? `
                    <button class="btn btn-sm btn--secondary" onclick="markNotificationRead(${notification.notification_id})">
                        <i class="fas fa-check"></i> Mark Read
                    </button>
                ` : ''}
                <button class="btn btn-sm btn--danger" onclick="deleteNotification(${notification.notification_id})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `;
    }).join('');

    container.innerHTML = list;
}

async function markNotificationRead(id) {
    try {
        await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
        showToast('Notification marked read', 'success');
        loadNotifications();
    } catch (err) {
        console.error(err);
    }
}

async function deleteNotification(id) {
    if (!confirm('Delete this notification?')) return;
    try {
        await apiRequest(`/notifications/${id}`, { method: 'DELETE' });
        showToast('Notification deleted', 'success');
        loadNotifications();
    } catch (err) {
        console.error(err);
    }
}

// Room modal functions
function openAddRoomModal() {
    const modal = createModal('Add Room', `
        <form id="addRoomForm">
            <div class="form-group">
                <label for="roomCapacity">Room Capacity:</label>
                <select id="roomCapacity" name="capacity" required>
                    <option value="">Select Capacity</option>
                    <option value="1">Single (1 person)</option>
                    <option value="2">Double (2 people)</option>
                    <option value="3">Triple (3 people)</option>
                    <option value="4">Quad (4 people)</option>
                </select>
            </div>
            <div class="form-actions">
                <button type="button" onclick="closeModal()">Cancel</button>
                <button type="submit">Add Room</button>
            </div>
        </form>
    `);

    document.getElementById('addRoomForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            capacity: parseInt(formData.get('capacity'))
        };

        try {
            await apiRequest('/rooms', {
                method: 'POST',
                body: data
            });

            showToast('Room added successfully', 'success');
            closeModal();
            loadRooms();
        } catch (error) {
            showToast('Error adding room: ' + error.message, 'error');
        }
    });
}

function editRoom(id) {
    // Show room details and allow editing capacity
    apiRequest('/rooms').then(rooms => {
        const room = rooms.find(r => r.room_id === id);
        if (!room) {
            showToast('Room not found', 'error');
            return;
        }

        const occupants = room.occupants && room.occupants.length ? `<ul>${room.occupants.map(o=>`<li>${o}</li>`).join('')}</ul>` : '<em>No occupants</em>';

        createModal(`Edit Room ${room.room_id}`, `
            <form id="editRoomForm">
                <div class="form-group">
                    <label>Room ID</label>
                    <input class="form-control" value="${room.room_id}" disabled />
                </div>
                <div class="form-group">
                    <label for="roomCapacityInput">Capacity</label>
                    <input id="roomCapacityInput" name="capacity" type="number" min="1" class="form-control" value="${room.capacity}" required />
                </div>
                <div class="form-group">
                    <label>Occupied</label>
                    <input class="form-control" value="${room.occupied || 0}" disabled />
                </div>
                <div class="form-group">
                    <label>Occupants</label>
                    ${occupants}
                </div>
                <div class="form-actions">
                    <button type="button" onclick="closeModal()">Cancel</button>
                    <button type="submit">Save</button>
                </div>
            </form>
        `);

        // Attach submit handler
        const form = document.getElementById('editRoomForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const capacity = parseInt(document.getElementById('roomCapacityInput').value, 10);
            if (!capacity || capacity < 1) {
                showToast('Capacity must be a positive integer', 'error');
                return;
            }

            try {
                await apiRequest(`/rooms/${room.room_id}`, {
                    method: 'PUT',
                    body: { capacity }
                });

                showToast('Room updated successfully', 'success');
                closeModal();
                loadRooms();
            } catch (err) {
                console.error('Error updating room:', err);
                showToast('Error updating room: ' + (err.message || ''), 'error');
            }
        });
    }).catch(err => console.error(err));
}

// Allotment modal functions
function openNewAllotmentModal() {
    const modal = createModal('New Room Allotment', `
        <form id="newAllotmentForm">
            <div class="form-group">
                <label for="allotmentStudent">Student:</label>
                <select id="allotmentStudent" name="student_id" required>
                    <option value="">Select Student</option>
                    <!-- Options will be populated by JS -->
                </select>
            </div>
            <div class="form-group">
                <label for="allotmentRoom">Room:</label>
                <select id="allotmentRoom" name="room_id" required>
                    <option value="">Select Room</option>
                    <!-- Options will be populated by JS -->
                </select>
            </div>
            <div class="form-group">
                <label for="allotmentDate">Start Date:</label>
                <input type="date" id="allotmentDate" name="start_date" required>
            </div>
            <div class="form-actions">
                <button type="button" onclick="closeModal()">Cancel</button>
                <button type="submit">Create Allotment</button>
            </div>
        </form>
    `);

    // Populate students and rooms
    Promise.all([
        apiRequest('/students'),
        apiRequest('/rooms')
    ]).then(([students, rooms]) => {
        const studentSelect = document.getElementById('allotmentStudent');
        const roomSelect = document.getElementById('allotmentRoom');

        // Populate students (only those without active allotments)
        students.forEach(student => {
            if (!student.room) {
                const option = document.createElement('option');
                option.value = student.student_id;
                option.textContent = `${student.name} (${student.department})`;
                studentSelect.appendChild(option);
            }
        });

        // Populate available rooms
        rooms.forEach(room => {
            if (room.occupied < room.capacity) {
                const option = document.createElement('option');
                option.value = room.room_id;
                option.textContent = `Room ${room.room_id} (${room.capacity - room.occupied} spots available)`;
                roomSelect.appendChild(option);
            }
        });
    });

    document.getElementById('newAllotmentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            student_id: parseInt(formData.get('student_id')),
            room_id: parseInt(formData.get('room_id')),
            start_date: formData.get('start_date')
        };

        try {
            await apiRequest('/allotments', {
                method: 'POST',
                body: data
            });

            showToast('Allotment created successfully', 'success');
            closeModal();
            loadAllotments();
            loadRooms(); // Refresh rooms to show updated occupancy
            loadStudents(); // Refresh students to show room assignments
        } catch (error) {
            showToast('Error creating allotment: ' + error.message, 'error');
        }
    });
}

// Change student's room flow
async function changeStudentRoom(studentId) {
    // Load current rooms and student info
    try {
        const [students, rooms] = await Promise.all([apiRequest('/students'), apiRequest('/rooms')]);
        const student = students.find(s => s.student_id === studentId);
        if (!student) {
            showToast('Student not found', 'error');
            return;
        }

        const roomOptions = rooms.map(r => `
            <option value="${r.room_id}" ${r.occupied >= r.capacity ? 'disabled' : ''}>
                Room ${r.room_id} (${r.capacity - (r.occupied||0)} available)
            </option>
        `).join('');

        createModal(`Change Room for ${student.name}`, `
            <form id="changeRoomForm">
                <div class="form-group">
                    <label>Student</label>
                    <input class="form-control" value="${student.name} (${student.student_id})" disabled />
                </div>
                <div class="form-group">
                    <label>Select New Room</label>
                    <select id="newRoomSelect" class="form-control" required>
                        <option value="">Select Room</option>
                        ${roomOptions}
                    </select>
                </div>
                <div class="form-actions">
                    <button type="button" onclick="closeModal()">Cancel</button>
                    <button type="submit">Change Room</button>
                </div>
            </form>
        `);

        document.getElementById('changeRoomForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const newRoomId = parseInt(document.getElementById('newRoomSelect').value);
            if (!newRoomId) return;

            try {
                await apiRequest('/allotments/change', {
                    method: 'POST',
                    body: { student_id: studentId, new_room_id: newRoomId }
                });

                showToast('Room changed successfully', 'success');
                closeModal();
                loadAllotments();
                loadRooms();
                loadStudents();
            } catch (err) {
                showToast('Error changing room: ' + err.message, 'error');
            }
        });
    } catch (err) {
        console.error(err);
        showToast('Error loading data', 'error');
    }
}

// Mark attendance function
async function markAttendance() {
    // Open a modal to manually mark present/absent per student for selected date & meal
    const date = document.getElementById('attendance-date').value;
    const mealType = document.getElementById('meal-type').value;

    if (!date || !mealType) {
        showToast('Please select date and meal type', 'error');
        return;
    }

    try {
        const students = await apiRequest('/students');
        // Sort students alphabetically
        students.sort((a,b) => (a.name || '').localeCompare(b.name || ''));

        const listHtml = students.map(s => `
            <div class="form-group">
                <label>
                    <input type="checkbox" name="student_${s.student_id}" checked />
                    ${s.name} (${s.student_id})
                </label>
            </div>
        `).join('');

        createModal('Mark Mess Attendance', `
            <form id="markAttendanceForm">
                <div class="form-group">
                    <label>Date</label>
                    <input class="form-control" value="${date}" disabled />
                </div>
                <div class="form-group">
                    <label>Meal</label>
                    <input class="form-control" value="${mealType}" disabled />
                </div>
                <div style="max-height:300px;overflow:auto">${listHtml}</div>
                <div class="form-actions">
                    <button type="button" onclick="closeModal()">Cancel</button>
                    <button type="submit">Submit Attendance</button>
                </div>
            </form>
        `);

        document.getElementById('markAttendanceForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                for (const s of students) {
                    const checked = document.querySelector(`#dynamic-modal input[name=student_${s.student_id}]`).checked;
                    await apiRequest('/mess-attendance', {
                        method: 'POST',
                        body: {
                            student_id: s.student_id,
                            att_date: date,
                            meal_type: mealType,
                            status: checked ? 'Present' : 'Absent'
                        }
                    });
                }

                showToast('Attendance recorded', 'success');
                closeModal();
                loadMessData();
            } catch (err) {
                showToast('Error recording attendance: ' + err.message, 'error');
            }
        });
    } catch (err) {
        console.error(err);
        showToast('Error loading students', 'error');
    }
}

// Edit attendance function
function editAttendance(attendanceId) {
    showToast('Edit attendance functionality would be implemented here', 'info');
}

// Fee modal functions
function openAddFeeModal() {
    // Open modal to add a hostel or mess fee
    createModal('Add Fee', `
        <form id="addFeeForm">
            <div class="form-group">
                <label for="feeType">Fee Type</label>
                <select id="feeType" name="fee_type" class="form-control" required>
                    <option value="Hostel">Hostel</option>
                    <option value="Mess">Mess</option>
                </select>
            </div>
            <div class="form-group">
                <label for="feeStudent">Student</label>
                <select id="feeStudent" name="student_id" class="form-control" required>
                    <option value="">Loading students...</option>
                </select>
            </div>
            <div class="form-group" id="hostelFields">
                <label for="hostelAmount">Amount (₹)</label>
                <input id="hostelAmount" name="amount" type="number" min="0" step="0.01" class="form-control" required />
                <label for="hostelDue">Due Date</label>
                <input id="hostelDue" name="due_date" type="date" class="form-control" required />
            </div>
            <div class="form-group" id="messFields" style="display:none">
                <label for="messAmount">Amount (₹)</label>
                <input id="messAmount" name="amount" type="number" min="0" step="0.01" class="form-control" />
                <label for="messMonth">Billing Month</label>
                <input id="messMonth" name="billing_month" type="month" class="form-control" />
            </div>
            <div class="form-actions">
                <button type="button" onclick="closeModal()">Cancel</button>
                <button type="submit">Add Fee</button>
            </div>
        </form>
    `);

    // Populate students
    apiRequest('/students').then(students => {
        const sel = document.getElementById('feeStudent');
        sel.innerHTML = '<option value="">Select Student</option>';
        students.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.student_id;
            opt.textContent = `${s.name} (${s.student_id})`;
            sel.appendChild(opt);
        });
    }).catch(err => {
        console.error('Error loading students for fee form', err);
        const sel = document.getElementById('feeStudent');
        if (sel) sel.innerHTML = '<option value="">Failed to load students</option>';
    });

    // Show/hide fields based on fee type
    document.getElementById('feeType').addEventListener('change', (e) => {
        const val = e.target.value;
        document.getElementById('hostelFields').style.display = val === 'Hostel' ? 'block' : 'none';
        document.getElementById('messFields').style.display = val === 'Mess' ? 'block' : 'none';
    });

    // Handle submit
    document.getElementById('addFeeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const fd = new FormData(form);
        const fee_type = fd.get('fee_type');
        const student_id = parseInt(fd.get('student_id'));
        if (!student_id) { showToast('Select a student', 'error'); return; }

        try {
            if (fee_type === 'Hostel') {
                const amount = parseFloat(fd.get('amount')) || 0;
                const due_date = fd.get('due_date');
                await apiRequest('/fees', { method: 'POST', body: { fee_type: 'Hostel', student_id, amount, due_date } });
            } else {
                const amount = parseFloat(fd.get('amount')) || 0;
                const billing_month = fd.get('billing_month');
                // convert month input yyyy-mm to yyyy-mm-01 for DB
                const bm = billing_month ? (billing_month + '-01') : null;
                await apiRequest('/fees', { method: 'POST', body: { fee_type: 'Mess', student_id, amount, billing_month: bm } });
            }

            showToast('Fee added successfully', 'success');
            closeModal();
            loadFees();
        } catch (err) {
            console.error('Error adding fee:', err);
            showToast('Error adding fee: ' + (err.message || ''), 'error');
        }
    });
}

// Complaint modal functions
function openAddComplaintModal() {
    const modal = createModal('Add Complaint', `
        <form id="addComplaintForm">
            <div class="form-group">
                <label for="complaintStudent">Student:</label>
                <select id="complaintStudent" name="student_id" required>
                    <option value="">Select Student</option>
                    <!-- Options will be populated by JS -->
                </select>
            </div>
            <div class="form-group">
                <label for="complaintText">Complaint Description:</label>
                <textarea id="complaintText" name="complaint_text" rows="4" required placeholder="Describe the issue..."></textarea>
            </div>
            <div class="form-actions">
                <button type="button" onclick="closeModal()">Cancel</button>
                <button type="submit">Submit Complaint</button>
            </div>
        </form>
    `);

    // Populate students
    apiRequest('/students').then(students => {
        const studentSelect = document.getElementById('complaintStudent');
        students.forEach(student => {
            const option = document.createElement('option');
            option.value = student.student_id;
            option.textContent = `${student.name} (${student.department})`;
            studentSelect.appendChild(option);
        });
    });

    document.getElementById('addComplaintForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            student_id: parseInt(formData.get('student_id')),
            complaint_text: formData.get('complaint_text')
        };

        try {
            await apiRequest('/complaints', {
                method: 'POST',
                body: data
            });

            showToast('Complaint submitted successfully', 'success');
            closeModal();
            loadComplaints();
        } catch (error) {
            showToast('Error submitting complaint: ' + error.message, 'error');
        }
    });
}

// Modal helper functions
function createModal(title, content) {
    // Remove existing modal
    const existingModal = document.getElementById('dynamic-modal');
    if (existingModal) {
        existingModal.remove();
    }

    const modal = document.createElement('div');
    modal.id = 'dynamic-modal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${title}</h3>
                <span class="close" onclick="closeModal()">&times;</span>
            </div>
            <div class="modal-body">
                ${content}
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    modal.style.display = 'block';

    // Close modal when clicking outside
    window.onclick = function(event) {
        if (event.target === modal) {
            closeModal();
        }
    };

    return modal;
}

function closeModal() {
    const id = arguments.length ? arguments[0] : undefined;
    if (id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
        return;
    }

    const modal = document.getElementById('dynamic-modal');
    if (modal) {
        modal.remove();
    }
}

// Open static Add Student modal
function openAddStudentModal() {
    const modal = document.getElementById('add-student-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    // Some CSS rules set .modal { display: none } later in stylesheet; ensure it's visible
    modal.style.display = 'block';
    const firstInput = modal.querySelector('input[name="name"]');
    if (firstInput) firstInput.focus();
}

// Attach handler for the static Add Student form
document.addEventListener('DOMContentLoaded', () => {
    const addForm = document.getElementById('add-student-form');
    if (!addForm) return;

    addForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addForm);
        const data = {
            name: (formData.get('name') || '').toString().trim(),
            department: (formData.get('department') || '').toString().trim(),
            year: parseInt(formData.get('year')) || null
        };

        if (!data.name || !data.department || !data.year) {
            showToast('Please fill all fields', 'error');
            return;
        }

        try {
            await apiRequest('/students', { method: 'POST', body: data });
            showToast('Student added successfully', 'success');
            closeModal('add-student-modal');
            loadStudents();
        } catch (err) {
            console.error('Error adding student via form:', err);
            showToast('Error adding student: ' + (err.message || 'Unknown error'), 'error');
        }
    });
});

// ============ EMAIL REMINDER FUNCTIONS ============

async function sendFeeReminders() {
    if (!confirm('Send email reminders to all students with pending fees?')) {
        return;
    }

    try {
        showToast('Sending email reminders...', 'info');
        const response = await apiRequest('/send-fee-reminders', {
            method: 'POST'
        });

        showToast(`${response.message}. Emails sent: ${response.results.filter(r => r.success).length}`, 'success');
        
        // Reload fees to see updated email_sent status
        loadFees();
    } catch (err) {
        console.error('Error sending email reminders:', err);
        showToast('Error sending email reminders: ' + (err.message || 'Unknown error'), 'error');
    }
}

async function sendIndividualFeeEmail(feeType, feeId) {
    if (!confirm(`Send email reminder for this ${feeType} fee?`)) {
        return;
    }

    try {
        showToast('Sending email...', 'info');
        const response = await apiRequest(`/send-email-reminder/${feeType}/${feeId}`, {
            method: 'POST'
        });

        showToast(response.message || 'Email sent successfully', 'success');
        
        // Reload fees to see updated email_sent status
        loadFees();
    } catch (err) {
        console.error('Error sending email:', err);
        showToast('Error sending email: ' + (err.message || 'Unknown error'), 'error');
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (!authToken) {
        window.location.href = 'login.html';
        return;
    }

    initializeApp();
});