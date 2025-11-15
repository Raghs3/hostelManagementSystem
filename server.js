
const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hosteldb',
    port: process.env.DB_PORT || 3306
});

// Connect to MySQL
db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL Database');
});

// Email Transporter Configuration
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

// Email sending function
async function sendFeeReminderEmail(studentEmail, studentName, feeType, amount, dueDate) {
    try {
        const mailOptions = {
            from: process.env.EMAIL_FROM || 'Hostel Management <noreply@hostel.com>',
            to: studentEmail,
            bcc: 'riddhi.mankar24@vit.edu', // BCC to admin
            subject: `Fee Reminder: ${feeType} Payment Due`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c3e50;">Fee Payment Reminder</h2>
                    <p>Dear ${studentName},</p>
                    <p>This is a reminder that your <strong>${feeType}</strong> payment is pending.</p>
                    <div style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #007bff; margin: 20px 0;">
                        <p style="margin: 5px 0;"><strong>Amount Due:</strong> Rs${amount}</p>
                        <p style="margin: 5px 0;"><strong>Due Date:</strong> ${new Date(dueDate).toLocaleDateString()}</p>
                    </div>
                    <p>Please make the payment at your earliest convenience to avoid any late fees.</p>
                    <p>You can check your fee details and make payments through your student dashboard.</p>
                    <p>If you have already made the payment, please ignore this email.</p>
                    <hr style="margin: 20px 0; border: none; border-top: 1px solid #dee2e6;">
                    <p style="color: #6c757d; font-size: 12px;">
                        This is an automated email. Please do not reply to this email.<br>
                        For any queries, please contact the hostel administration.
                    </p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending email:', error);
        return { success: false, error: error.message };
    }
}

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token.' });
        }
        req.user = user;
        next();
    });
};

// Routes

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    // Simple hardcoded admin login for demo
    // In production, store hashed passwords in database
    if (username === 'admin' && password === 'admin123') {
        const token = jwt.sign(
            { id: 1, username: 'admin' },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            token,
            user: { id: 1, username: 'admin', role: 'administrator' }
        });
    } else {
        res.status(401).json({
            success: false,
            error: 'Invalid username or password'
        });
    }
});

// Student Login
app.post('/api/student-login', (req, res) => {
    const { username, password } = req.body;

    // Query student from database
    const query = 'SELECT * FROM student WHERE username = ?';
    
    db.query(query, [username], (err, results) => {
        if (err) {
            res.status(500).json({ success: false, error: 'Database error' });
            return;
        }

        if (results.length === 0) {
            res.status(401).json({ success: false, error: 'Invalid username or password' });
            return;
        }

        const student = results[0];

        // In production, use bcrypt.compare for hashed passwords
        // For now, simple password comparison
        if (password !== student.password) {
            res.status(401).json({ success: false, error: 'Invalid username or password' });
            return;
        }

        // Generate JWT token
        const token = jwt.sign(
            { id: student.student_id, username: student.username, role: 'student' },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: student.student_id,
                username: student.username,
                name: student.name,
                role: 'student'
            }
        });
    });
});

// Protected routes - require authentication
app.use('/api', authenticateToken);

// Students
app.get('/api/students', (req, res) => {
    const query = `
        SELECT s.*, 
               CASE WHEN a.room_id IS NOT NULL THEN CONCAT('Room ', a.room_id) ELSE NULL END as room
        FROM student s
        LEFT JOIN allotment a ON s.student_id = a.student_id AND a.end_date IS NULL
    `;

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

app.post('/api/students', (req, res) => {
    const { name, department, year } = req.body;
    
    // Auto-generate username and password
    db.query('SELECT MAX(student_id) as maxId FROM student', (err, results) => {
        if (err) {
            console.error('Error getting max student ID:', err);
            return res.status(500).json({ error: 'Failed to create student' });
        }
        
        const nextId = (results[0].maxId || 0) + 1;
        const username = `student${nextId}`;
        const password = 'student123'; // Default password
        
        const query = 'INSERT INTO student (name, department, year, username, password) VALUES (?, ?, ?, ?, ?)';

        db.query(query, [name, department, year, username, password], (err, result) => {
            if (err) {
                console.error('Error adding student:', err);
                return res.status(500).json({ error: err.message });
            }
            res.json({ 
                success: true, 
                id: result.insertId,
                username: username,
                password: password,
                message: `Student added. Login credentials - Username: ${username}, Password: ${password}`
            });
        });
    });
});

app.put('/api/students/:id', (req, res) => {
    const { name, department, year } = req.body;
    const query = 'UPDATE student SET name = ?, department = ?, year = ? WHERE student_id = ?';

    db.query(query, [name, department, year, req.params.id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

app.delete('/api/students/:id', (req, res) => {
    const studentId = req.params.id;

    // Use a transaction to remove dependent rows first and then delete the student to avoid FK constraint errors.
    db.beginTransaction((txErr) => {
        if (txErr) {
            res.status(500).json({ error: txErr.message });
            return;
        }

        const steps = [
            { sql: 'DELETE FROM allotment WHERE student_id = ?', params: [studentId] },
            { sql: 'DELETE FROM mess_attendance WHERE student_id = ?', params: [studentId] },
            { sql: 'DELETE FROM hostel_fees WHERE student_id = ?', params: [studentId] },
            { sql: 'DELETE FROM mess_fees WHERE student_id = ?', params: [studentId] },
            { sql: 'DELETE FROM complaint_box WHERE student_id = ?', params: [studentId] },
            { sql: 'DELETE FROM notifications WHERE student_id = ?', params: [studentId] },
            { sql: 'DELETE FROM student WHERE student_id = ?', params: [studentId] }
        ];

        const runStep = (index) => {
            if (index >= steps.length) {
                return db.commit((cErr) => {
                    if (cErr) {
                        return db.rollback(() => res.status(500).json({ error: cErr.message }));
                    }
                    res.json({ success: true });
                });
            }

            const step = steps[index];
            db.query(step.sql, step.params, (err) => {
                if (err) {
                    return db.rollback(() => res.status(500).json({ error: err.message }));
                }
                runStep(index + 1);
            });
        };

        runStep(0);
    });
});

// Rooms
app.get('/api/rooms', (req, res) => {
    const query = `
        SELECT r.*, 
               COUNT(a.allotment_id) as occupied,
               GROUP_CONCAT(s.name) as occupants
        FROM room r
        LEFT JOIN allotment a ON r.room_id = a.room_id AND a.end_date IS NULL
        LEFT JOIN student s ON a.student_id = s.student_id
        GROUP BY r.room_id
    `;

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        results.forEach(room => {
            room.occupants = room.occupants ? room.occupants.split(',') : [];
            room.status = room.occupied >= room.capacity ? 'occupied' : 'available';
        });

        res.json(results);
    });
});

app.post('/api/rooms', (req, res) => {
    const { capacity } = req.body;
    const query = 'INSERT INTO room (capacity, status) VALUES (?, "available")';

    db.query(query, [capacity], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, id: result.insertId });
    });
});

// Update room (capacity)
app.put('/api/rooms/:id', (req, res) => {
    const roomId = req.params.id;
    const { capacity } = req.body;

    if (!capacity || isNaN(parseInt(capacity))) {
        res.status(400).json({ error: 'Invalid capacity' });
        return;
    }

    // Check current occupied count
    const occQuery = 'SELECT (SELECT COUNT(*) FROM allotment a WHERE a.room_id = r.room_id AND a.end_date IS NULL) as occupied FROM room r WHERE r.room_id = ? LIMIT 1';
    db.query(occQuery, [roomId], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        if (!rows || rows.length === 0) {
            res.status(404).json({ error: 'Room not found' });
            return;
        }

        const occupied = rows[0].occupied || 0;
        const newCap = parseInt(capacity);
        if (newCap < occupied) {
            res.status(400).json({ error: 'New capacity cannot be less than current occupied count' });
            return;
        }

        // Update capacity and status
        const status = occupied >= newCap ? 'occupied' : 'available';
        const upd = 'UPDATE room SET capacity = ?, status = ? WHERE room_id = ?';
        db.query(upd, [newCap, status, roomId], (uErr) => {
            if (uErr) {
                res.status(500).json({ error: uErr.message });
                return;
            }
            res.json({ success: true });
        });
    });
});

// Allotments
app.get('/api/allotments', (req, res) => {
    const query = `
        SELECT a.*, s.name as student_name
        FROM allotment a
        JOIN student s ON a.student_id = s.student_id
        WHERE a.end_date IS NULL
        ORDER BY a.start_date DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

app.post('/api/allotments', (req, res) => {
    const { student_id, room_id, start_date } = req.body;
    // Check room capacity before inserting allotment
    const roomQuery = 'SELECT capacity, (SELECT COUNT(*) FROM allotment a WHERE a.room_id = r.room_id AND a.end_date IS NULL) as occupied FROM room r WHERE r.room_id = ? LIMIT 1';

    db.query(roomQuery, [room_id], (rqErr, roomRows) => {
        if (rqErr) {
            res.status(500).json({ error: rqErr.message });
            return;
        }

        if (!roomRows || roomRows.length === 0) {
            res.status(404).json({ error: 'Room not found' });
            return;
        }

        const room = roomRows[0];
        if (room.occupied >= room.capacity) {
            res.status(400).json({ error: 'Room capacity full' });
            return;
        }

        const query = 'INSERT INTO allotment (student_id, room_id, start_date) VALUES (?, ?, ?)';

        db.query(query, [student_id, room_id, start_date || new Date()], (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ success: true, id: result.insertId });
        });
    });
});

app.put('/api/allotments/:id/end', (req, res) => {
    const query = 'UPDATE allotment SET end_date = CURRENT_DATE WHERE allotment_id = ?';

    db.query(query, [req.params.id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

// Mess Attendance
app.get('/api/mess-attendance', (req, res) => {
    const query = `
        SELECT ma.*, s.name as student_name
        FROM mess_attendance ma
        JOIN student s ON ma.student_id = s.student_id
        ORDER BY ma.att_date DESC, ma.meal_type
    `;

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

app.post('/api/mess-attendance', (req, res) => {
    const { student_id, att_date, meal_type, status } = req.body;
    const query = 'INSERT INTO mess_attendance (student_id, att_date, meal_type, status) VALUES (?, ?, ?, ?)';

    db.query(query, [student_id, att_date, meal_type, status || 'Present'], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, id: result.insertId });
    });
});

// Mess Pricing
app.get('/api/mess-pricing', (req, res) => {
    const query = 'SELECT * FROM mess_pricing';

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

app.put('/api/mess-pricing/:meal_type', (req, res) => {
    const { price } = req.body;
    const query = 'UPDATE mess_pricing SET price = ? WHERE meal_type = ?';

    db.query(query, [price, req.params.meal_type], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

// Fees
app.get('/api/fees', (req, res) => {
    // Return only pending fees so that once paid they disappear from the pending list
    const hostelFeesQuery = `
        SELECT hf.*, s.name as student_name, 'Hostel' as fee_type
        FROM hostel_fees hf
        JOIN student s ON hf.student_id = s.student_id
        WHERE hf.payment_status = 'Pending'
    `;

    const messFeesQuery = `
        SELECT mf.*, s.name as student_name, 
               mf.billing_month as due_date, 'Mess' as fee_type
        FROM mess_fees mf
        JOIN student s ON mf.student_id = s.student_id
        WHERE mf.payment_status = 'Pending'
    `;

    db.query(hostelFeesQuery, (err1, hostelResults) => {
        if (err1) {
            res.status(500).json({ error: err1.message });
            return;
        }

        db.query(messFeesQuery, (err2, messResults) => {
            if (err2) {
                res.status(500).json({ error: err2.message });
                return;
            }

            const allFees = [...hostelResults, ...messResults];
            res.json(allFees);
        });
    });
});

app.put('/api/fees/:id/pay', (req, res) => {
    const { fee_type } = req.body;
    let query;
    // Marking as paid. We keep updating status to Paid; the GET /api/fees endpoint returns only pending fees
    if (fee_type === 'Hostel') {
        query = 'UPDATE hostel_fees SET payment_status = "Paid" WHERE fee_id = ?';
    } else {
        query = 'UPDATE mess_fees SET payment_status = "Paid" WHERE fee_id = ?';
    }

    db.query(query, [req.params.id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

// Create a fee (hostel or mess)
app.post('/api/fees', (req, res) => {
    const { fee_type, student_id, amount, due_date, billing_month } = req.body;

    if (!fee_type || !student_id) {
        res.status(400).json({ error: 'fee_type and student_id are required' });
        return;
    }

    if (fee_type === 'Hostel') {
        if (!due_date || !amount) {
            res.status(400).json({ error: 'due_date and amount are required for Hostel fees' });
            return;
        }
        const query = 'INSERT INTO hostel_fees (student_id, amount, due_date, payment_status) VALUES (?, ?, ?, "Pending")';
        db.query(query, [student_id, amount, due_date], (err, result) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ success: true, id: result.insertId });
        });
    } else if (fee_type === 'Mess') {
        if (!billing_month || !amount) {
            res.status(400).json({ error: 'billing_month and amount are required for Mess fees' });
            return;
        }

        // billing_month expected as YYYY-MM-01 date
        const query = 'INSERT INTO mess_fees (student_id, billing_month, amount, payment_status) VALUES (?, ?, ?, "Pending")';
        db.query(query, [student_id, billing_month, amount], (err, result) => {
            if (err) {
                // handle duplicate unique key for mess_fees (student_id, billing_month)
                if (err.code === 'ER_DUP_ENTRY') {
                    res.status(400).json({ error: 'Mess fee for this student and month already exists' });
                    return;
                }
                res.status(500).json({ error: err.message });
                return;
            }
            res.json({ success: true, id: result.insertId });
        });
    } else {
        res.status(400).json({ error: 'Invalid fee_type' });
    }
});

// Complaints
app.get('/api/complaints', (req, res) => {
    // Return only pending complaints so resolved ones disappear from the active list
    const query = `
        SELECT cb.*, s.name as student_name
        FROM complaint_box cb
        LEFT JOIN Student s ON cb.student_id = s.student_id
        WHERE cb.status = 'Pending'
        ORDER BY cb.created_at DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Change student's room: end current allotment and create a new one (checks capacity)
app.post('/api/allotments/change', (req, res) => {
    const { student_id, new_room_id } = req.body;

    if (!student_id || !new_room_id) {
        res.status(400).json({ error: 'student_id and new_room_id are required' });
        return;
    }

    // Start a transaction-like sequence: find active allotment for student, end it, check room capacity and insert new allotment
    const findAllotmentQuery = 'SELECT * FROM allotment WHERE student_id = ? AND end_date IS NULL LIMIT 1';
    db.query(findAllotmentQuery, [student_id], (err, allotRows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        const endOld = (callback) => {
            if (allotRows.length === 0) return callback(null);
            const upd = 'UPDATE allotment SET end_date = CURRENT_DATE WHERE allotment_id = ?';
            db.query(upd, [allotRows[0].allotment_id], callback);
        };

        // Check new room capacity
        const roomQuery = 'SELECT capacity, (SELECT COUNT(*) FROM allotment a WHERE a.room_id = r.room_id AND a.end_date IS NULL) as occupied FROM room r WHERE r.room_id = ? LIMIT 1';

        endOld((endErr) => {
            if (endErr) {
                res.status(500).json({ error: endErr.message });
                return;
            }

            db.query(roomQuery, [new_room_id], (rErr, roomRows) => {
                if (rErr) {
                    res.status(500).json({ error: rErr.message });
                    return;
                }

                if (roomRows.length === 0) {
                    res.status(404).json({ error: 'Room not found' });
                    return;
                }

                const room = roomRows[0];
                if (room.occupied >= room.capacity) {
                    res.status(400).json({ error: 'Room capacity full' });
                    return;
                }

                const insert = 'INSERT INTO allotment (student_id, room_id, start_date) VALUES (?, ?, ?)';
                db.query(insert, [student_id, new_room_id, new Date()], (insErr, result) => {
                    if (insErr) {
                        res.status(500).json({ error: insErr.message });
                        return;
                    }

                        // Insert notification for allotment change (keep schema-simple: student_id + message)
                        const msg = `Room changed: Student ${student_id} allotted to Room ${new_room_id}.`;
                        db.query('INSERT INTO notifications (student_id, message) VALUES (?, ?)', [student_id, msg], () => {});

                    res.json({ success: true, id: result.insertId });
                });
            });
        });
    });
});

app.post('/api/complaints', (req, res) => {
    const { student_id, complaint_text } = req.body;
    const query = 'INSERT INTO complaint_box (student_id, complaint_text) VALUES (?, ?)';

    db.query(query, [student_id, complaint_text], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, id: result.insertId });
    });
});

app.put('/api/complaints/:id/resolve', (req, res) => {
    const cid = req.params.id;
    // Find student for notification
    db.query('SELECT student_id FROM complaint_box WHERE complaint_id = ?', [cid], (qErr, rows) => {
        if (qErr) {
            res.status(500).json({ error: qErr.message });
            return;
        }

        const studentId = rows && rows.length ? rows[0].student_id : null;

        const query = 'UPDATE complaint_box SET status = "Resolved" WHERE complaint_id = ?';
        db.query(query, [cid], (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }

            // Insert notification (simple schema)
            if (studentId) {
                const msg = `Your complaint (ID: ${cid}) has been resolved.`;
                db.query('INSERT INTO notifications (student_id, message) VALUES (?, ?)', [studentId, msg], () => {});
            }

            res.json({ success: true });
        });
    });
});

// Notifications
app.get('/api/notifications', (req, res) => {
    const query = `
        SELECT n.*, s.name as student_name
        FROM notifications n
        LEFT JOIN Student s ON n.student_id = s.student_id
        ORDER BY n.created_at DESC
        LIMIT 50
    `;

    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Work From Home endpoints removed — feature deprecated

// Create a notification
app.post('/api/notifications', (req, res) => {
    const { student_id, message } = req.body;
    const query = 'INSERT INTO notifications (student_id, message) VALUES (?, ?)';
    db.query(query, [student_id || null, message], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, id: result.insertId });
    });
});

// Mark notification as read
app.put('/api/notifications/:id/read', (req, res) => {
    const query = 'UPDATE notifications SET is_read = 1 WHERE notification_id = ?';
    db.query(query, [req.params.id], (err) => {
        if (err) {
            // If DB doesn't have is_read column (older schema), treat as success but log for visibility
            if (err && err.code === 'ER_BAD_FIELD_ERROR') {
                console.warn('Mark-as-read ignored: notifications.is_read column not present');
                return res.json({ success: true });
            }
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

// Delete a notification
app.delete('/api/notifications/:id', (req, res) => {
    const query = 'DELETE FROM notifications WHERE notification_id = ?';
    db.query(query, [req.params.id], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

// Scheduled job: create reminders for pending fees whose due date is approaching
const FEE_REMINDER_DAYS = parseInt(process.env.FEE_REMINDER_DAYS || '3', 10);
function sendFeeReminders() {
    try {
        // Hostel fees due within next FEE_REMINDER_DAYS
        const hostelQuery = `
            SELECT hf.*, s.name as student_name
            FROM hostel_fees hf
            JOIN student s ON hf.student_id = s.student_id
            WHERE hf.payment_status = 'Pending'
              AND hf.due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL ? DAY)
        `;

        db.query(hostelQuery, [FEE_REMINDER_DAYS], (hErr, hRows) => {
            if (hErr) {
                console.error('Error querying hostel fees for reminders:', hErr);
                return;
            }

            hRows.forEach(row => {
                const due = row.due_date ? new Date(row.due_date).toISOString().slice(0,10) : 'soon';
                const msg = `Hostel fee of ₹${row.amount} is due on ${due}. Please pay before the due date.`;

                // avoid duplicate reminders: check if identical notification exists
                db.query('SELECT notification_id FROM notifications WHERE student_id = ? AND message = ? LIMIT 1', [row.student_id, msg], (nErr, nRows) => {
                    if (nErr) return console.error('Error checking notification existence:', nErr);
                    if (nRows && nRows.length > 0) return; // already notified

                    db.query('INSERT INTO notifications (student_id, message) VALUES (?, ?)', [row.student_id, msg], (insErr) => {
                        if (insErr) console.error('Error inserting fee reminder notification:', insErr);
                    });
                });
            });
        });

        // Mess fees: billing_month within next FEE_REMINDER_DAYS (best-effort)
        const messQuery = `
            SELECT mf.*, s.name as student_name
            FROM mess_fees mf
            JOIN student s ON mf.student_id = s.student_id
            WHERE mf.payment_status = 'Pending'
              AND mf.billing_month BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL ? DAY)
        `;

        db.query(messQuery, [FEE_REMINDER_DAYS], (mErr, mRows) => {
            if (mErr) {
                console.error('Error querying mess fees for reminders:', mErr);
                return;
            }

            mRows.forEach(row => {
                const bm = row.billing_month ? new Date(row.billing_month).toISOString().slice(0,10) : 'soon';
                const msg = `Mess fee of ₹${row.amount} for ${bm} is pending. Please clear the dues.`;

                db.query('SELECT notification_id FROM notifications WHERE student_id = ? AND message = ? LIMIT 1', [row.student_id, msg], (nErr, nRows) => {
                    if (nErr) return console.error('Error checking notification existence (mess):', nErr);
                    if (nRows && nRows.length > 0) return;

                    db.query('INSERT INTO notifications (student_id, message) VALUES (?, ?)', [row.student_id, msg], (insErr) => {
                        if (insErr) console.error('Error inserting mess fee reminder notification:', insErr);
                    });
                });
            });
        });
    } catch (ex) {
        console.error('Unexpected error in sendFeeReminders:', ex);
    }
}

// Run on startup and then periodically (every 6 hours)
setTimeout(sendFeeReminders, 2000);
setInterval(sendFeeReminders, 6 * 60 * 60 * 1000);

// Dashboard Statistics
app.get('/api/dashboard', (req, res) => {
    const queries = {
        totalStudents: 'SELECT COUNT(*) as count FROM student',
        totalRooms: 'SELECT COUNT(*) as count FROM room',
        totalBeds: 'SELECT SUM(capacity) as total FROM room',
        occupiedBeds: 'SELECT COUNT(*) as count FROM allotment WHERE end_date IS NULL',
        pendingComplaints: 'SELECT COUNT(*) as count FROM complaint_box WHERE status = "Pending"',
        pendingHostelFees: 'SELECT SUM(amount) as total FROM hostel_fees WHERE payment_status = "Pending"',
        pendingMessFees: 'SELECT SUM(amount) as total FROM mess_fees WHERE payment_status = "Pending"'
    };

    const results = {};
    let completed = 0;

    Object.keys(queries).forEach(key => {
        db.query(queries[key], (err, result) => {
            if (!err) {
                // Ensure proper number conversion and handle NULL values
                const value = result[0].count || result[0].total;
                results[key] = value ? parseFloat(value) : 0;
            } else {
                results[key] = 0;
            }
            completed++;

            if (completed === Object.keys(queries).length) {
                // Ensure all values are numbers before calculation
                const hostelFees = parseFloat(results.pendingHostelFees) || 0;
                const messFees = parseFloat(results.pendingMessFees) || 0;
                
                res.json({
                    totalStudents: results.totalStudents,
                    totalRooms: results.totalRooms,
                    totalBeds: results.totalBeds,
                    occupiedBeds: results.occupiedBeds,
                    availableRooms: results.totalBeds - results.occupiedBeds,
                    pendingComplaints: results.pendingComplaints,
                    pendingFees: hostelFees + messFees
                });
            }
        });
    });
});

// Student-specific endpoints
// Student Dashboard
app.get('/api/student/dashboard', (req, res) => {
    const studentId = req.user.id;

    const studentQuery = `
        SELECT s.*, 
               CASE WHEN a.room_id IS NOT NULL THEN a.room_id ELSE NULL END as room
        FROM student s
        LEFT JOIN allotment a ON s.student_id = a.student_id AND a.end_date IS NULL
        WHERE s.student_id = ?
    `;

    db.query(studentQuery, [studentId], (err, studentResults) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        if (studentResults.length === 0) {
            res.status(404).json({ error: 'Student not found' });
            return;
        }

        const student = studentResults[0];

        // Get pending fees
        const feesQuery = `
            SELECT 
                (SELECT COALESCE(SUM(amount), 0) FROM hostel_fees WHERE student_id = ? AND payment_status = 'Pending') +
                (SELECT COALESCE(SUM(amount), 0) FROM mess_fees WHERE student_id = ? AND payment_status = 'Pending') 
                as total
        `;

        db.query(feesQuery, [studentId, studentId], (feeErr, feeResults) => {
            const totalPendingFees = feeResults && feeResults[0] ? feeResults[0].total : 0;

            // Get pending complaints count
            const complaintsQuery = 'SELECT COUNT(*) as count FROM complaint_box WHERE student_id = ? AND status = "Pending"';
            
            db.query(complaintsQuery, [studentId], (compErr, compResults) => {
                const pendingComplaints = compResults && compResults[0] ? compResults[0].count : 0;

                res.json({
                    student_id: student.student_id,
                    name: student.name,
                    department: student.department,
                    year: student.year,
                    email: student.email,
                    phone: student.phone,
                    room: student.room,
                    totalPendingFees: parseFloat(totalPendingFees) || 0,
                    pendingComplaints: pendingComplaints
                });
            });
        });
    });
});

// Student Profile
app.get('/api/student/profile', (req, res) => {
    const studentId = req.user.id;

    const query = `
        SELECT s.*, 
               CASE WHEN a.room_id IS NOT NULL THEN a.room_id ELSE NULL END as room
        FROM student s
        LEFT JOIN allotment a ON s.student_id = a.student_id AND a.end_date IS NULL
        WHERE s.student_id = ?
    `;

    db.query(query, [studentId], (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        if (results.length === 0) {
            res.status(404).json({ error: 'Student not found' });
            return;
        }

        const student = results[0];
        // Don't send password in response
        delete student.password;

        res.json(student);
    });
});

// Update Student Profile
app.put('/api/student/profile', (req, res) => {
    const studentId = req.user.id;
    const { email, phone } = req.body;

    const query = 'UPDATE student SET email = ?, phone = ? WHERE student_id = ?';

    db.query(query, [email, phone, studentId], (err) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true });
    });
});

// Change Password
app.post('/api/student/change-password', (req, res) => {
    const studentId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // Get current password
    const query = 'SELECT password FROM student WHERE student_id = ?';

    db.query(query, [studentId], (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        if (results.length === 0) {
            res.status(404).json({ error: 'Student not found' });
            return;
        }

        const student = results[0];

        // Verify current password (in production, use bcrypt.compare)
        if (currentPassword !== student.password) {
            res.status(401).json({ error: 'Current password is incorrect' });
            return;
        }

        // Update password (in production, hash with bcrypt)
        const updateQuery = 'UPDATE student SET password = ? WHERE student_id = ?';

        db.query(updateQuery, [newPassword, studentId], (updateErr) => {
            if (updateErr) {
                res.status(500).json({ error: updateErr.message });
                return;
            }
            res.json({ success: true, message: 'Password changed successfully' });
        });
    });
});

// Student Mess Attendance
app.get('/api/student/mess-attendance', (req, res) => {
    const studentId = req.user.id;
    const { date } = req.query;

    let query = `
        SELECT * FROM mess_attendance 
        WHERE student_id = ?
    `;

    const params = [studentId];

    if (date) {
        query += ' AND att_date = ?';
        params.push(date);
    }

    query += ' ORDER BY att_date DESC, meal_type';

    db.query(query, params, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Student Mess Attendance History
app.get('/api/student/mess-attendance/history', (req, res) => {
    const studentId = req.user.id;

    const query = `
        SELECT * FROM mess_attendance 
        WHERE student_id = ?
        ORDER BY att_date DESC
        LIMIT 30
    `;

    db.query(query, [studentId], (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Mark Mess Attendance
app.post('/api/student/mess-attendance', (req, res) => {
    const studentId = req.user.id;
    const { att_date, meal_type, status } = req.body;

    // Check if attendance already marked
    const checkQuery = 'SELECT * FROM mess_attendance WHERE student_id = ? AND att_date = ? AND meal_type = ?';

    db.query(checkQuery, [studentId, att_date, meal_type], (checkErr, checkResults) => {
        if (checkErr) {
            res.status(500).json({ error: checkErr.message });
            return;
        }

        if (checkResults.length > 0) {
            // Update existing record
            const updateQuery = 'UPDATE mess_attendance SET status = ? WHERE student_id = ? AND att_date = ? AND meal_type = ?';
            
            db.query(updateQuery, [status, studentId, att_date, meal_type], (updateErr) => {
                if (updateErr) {
                    res.status(500).json({ error: updateErr.message });
                    return;
                }
                res.json({ success: true, message: 'Attendance updated' });
            });
        } else {
            // Insert new record
            const insertQuery = 'INSERT INTO mess_attendance (student_id, att_date, meal_type, status) VALUES (?, ?, ?, ?)';
            
            db.query(insertQuery, [studentId, att_date, meal_type, status], (insertErr, result) => {
                if (insertErr) {
                    res.status(500).json({ error: insertErr.message });
                    return;
                }
                res.json({ success: true, id: result.insertId, message: 'Attendance marked' });
            });
        }
    });
});

// Student Fees
app.get('/api/student/fees', (req, res) => {
    const studentId = req.user.id;

    const hostelFeesQuery = `
        SELECT *, 'Hostel' as fee_type
        FROM hostel_fees
        WHERE student_id = ? AND payment_status = 'Pending'
    `;

    const messFeesQuery = `
        SELECT *, 'Mess' as fee_type
        FROM mess_fees
        WHERE student_id = ? AND payment_status = 'Pending'
    `;

    db.query(hostelFeesQuery, [studentId], (err1, hostelResults) => {
        if (err1) {
            res.status(500).json({ error: err1.message });
            return;
        }

        db.query(messFeesQuery, [studentId], (err2, messResults) => {
            if (err2) {
                res.status(500).json({ error: err2.message });
                return;
            }

            const allFees = [...hostelResults, ...messResults];
            res.json(allFees);
        });
    });
});

// Student Complaints
app.get('/api/student/complaints', (req, res) => {
    const studentId = req.user.id;

    const query = `
        SELECT * FROM complaint_box
        WHERE student_id = ?
        ORDER BY created_at DESC
    `;

    db.query(query, [studentId], (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// File Complaint
app.post('/api/student/complaints', (req, res) => {
    const studentId = req.user.id;
    const { complaint_text } = req.body;

    const query = 'INSERT INTO complaint_box (student_id, complaint_text) VALUES (?, ?)';

    db.query(query, [studentId, complaint_text], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, id: result.insertId });
    });
});

// Student Notifications
app.get('/api/student/notifications', (req, res) => {
    const studentId = req.user.id;
    const { limit } = req.query;

    let query = `
        SELECT * FROM notifications
        WHERE student_id = ?
        ORDER BY created_at DESC
    `;

    if (limit) {
        query += ` LIMIT ${parseInt(limit)}`;
    }

    db.query(query, [studentId], (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// ============ EMAIL REMINDER ENDPOINTS ============

// Send fee reminder emails (Admin only - manual trigger)
app.post('/api/send-fee-reminders', authenticateToken, async (req, res) => {
    try {
        const results = [];

        // 1. Check for ALL PENDING HOSTEL FEES (using email_sent from hostel_fees table)
        const hostelFeesQuery = `
            SELECT hf.fee_id, hf.student_id, hf.amount, hf.due_date, hf.email_sent,
                   s.name, s.email, 'Hostel Fee' as fee_type
            FROM hostel_fees hf
            JOIN student s ON hf.student_id = s.student_id
            WHERE hf.payment_status = 'Pending'
                AND (hf.email_sent = 0 OR hf.email_sent IS NULL)
        `;

        // 2. Check for ALL PENDING MESS FEES (using email_sent from mess_fees table)
        const messFeesQuery = `
            SELECT mf.fee_id, mf.student_id, mf.amount, mf.billing_month, mf.email_sent,
                   s.name, s.email, 'Mess Fee' as fee_type,
                   LAST_DAY(mf.billing_month) as due_date
            FROM mess_fees mf
            JOIN student s ON mf.student_id = s.student_id
            WHERE mf.payment_status = 'Pending'
                AND mf.amount > 0
                AND (mf.email_sent = 0 OR mf.email_sent IS NULL)
        `;

        // Use promises to handle async queries
        const getHostelFees = () => {
            return new Promise((resolve, reject) => {
                db.query(hostelFeesQuery, (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
        };

        const getMessFees = () => {
            return new Promise((resolve, reject) => {
                db.query(messFeesQuery, (err, results) => {
                    if (err) reject(err);
                    else resolve(results);
                });
            });
        };

        const updateFeeEmailSent = (table, feeId) => {
            return new Promise((resolve, reject) => {
                db.query(
                    `UPDATE ${table} SET email_sent = 1 WHERE fee_id = ?`,
                    [feeId],
                    (err, result) => {
                        if (err) reject(err);
                        else resolve(result);
                    }
                );
            });
        };

        // Process Hostel Fees
        try {
            const hostelFees = await getHostelFees();
            for (const fee of hostelFees) {
                const emailResult = await sendFeeReminderEmail(
                    fee.email,
                    fee.name,
                    'Hostel Fee',
                    fee.amount,
                    fee.due_date
                );

                // Update hostel_fees email_sent status
                if (emailResult.success) {
                    await updateFeeEmailSent('hostel_fees', fee.fee_id);
                }

                results.push({
                    type: 'Hostel Fee',
                    student: fee.name,
                    email: fee.email,
                    amount: fee.amount,
                    due_date: fee.due_date,
                    success: emailResult.success
                });
            }
        } catch (err) {
            console.error('Error processing hostel fees:', err);
        }

        // Process Mess Fees
        try {
            const messFees = await getMessFees();
            for (const fee of messFees) {
                const emailResult = await sendFeeReminderEmail(
                    fee.email,
                    fee.name,
                    'Mess Fee',
                    fee.amount,
                    fee.due_date
                );

                // Update mess_fees email_sent status
                if (emailResult.success) {
                    await updateFeeEmailSent('mess_fees', fee.fee_id);
                }

                results.push({
                    type: 'Mess Fee',
                    student: fee.name,
                    email: fee.email,
                    amount: fee.amount,
                    due_date: fee.due_date,
                    success: emailResult.success
                });
            }
        } catch (err) {
            console.error('Error processing mess fees:', err);
        }

        // Send response after both queries complete
        const successCount = results.filter(r => r.success).length;
        res.json({
            message: `Processed ${results.length} fee reminders (${successCount} sent successfully)`,
            hostel_fees: results.filter(r => r.type === 'Hostel Fee').length,
            mess_fees: results.filter(r => r.type === 'Mess Fee').length,
            results: results
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Send individual email reminder by fee_id and fee_type
app.post('/api/send-email-reminder/:feeType/:feeId', authenticateToken, async (req, res) => {
    const { feeType, feeId } = req.params;

    let query;
    if (feeType === 'hostel') {
        query = `
            SELECT hf.fee_id, hf.amount, hf.due_date, hf.email_sent, s.name, s.email
            FROM hostel_fees hf
            JOIN student s ON hf.student_id = s.student_id
            WHERE hf.fee_id = ? AND hf.payment_status = 'Pending'
            LIMIT 1
        `;
    } else if (feeType === 'mess') {
        query = `
            SELECT mf.fee_id, mf.amount, LAST_DAY(mf.billing_month) as due_date, mf.email_sent,
                   s.name, s.email
            FROM mess_fees mf
            JOIN student s ON mf.student_id = s.student_id
            WHERE mf.fee_id = ? AND mf.payment_status = 'Pending'
            LIMIT 1
        `;
    } else {
        return res.status(400).json({ error: 'Invalid fee type. Use "hostel" or "mess"' });
    }

    db.query(query, [feeId], async (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'Fee not found or already paid' });
        }

        const fee = results[0];

        // Send email
        const emailResult = await sendFeeReminderEmail(
            fee.email,
            fee.name,
            feeType === 'hostel' ? 'Hostel Fee' : 'Mess Fee',
            fee.amount || 0,
            fee.due_date || new Date()
        );

        if (emailResult.success) {
            // Update email_sent flag in the appropriate table
            const updateTable = feeType === 'hostel' ? 'hostel_fees' : 'mess_fees';
            db.query(
                `UPDATE ${updateTable} SET email_sent = 1 WHERE fee_id = ?`,
                [feeId],
                (updateErr) => {
                    if (updateErr) {
                        console.error('Error updating fee email_sent:', updateErr);
                    }
                }
            );

            res.json({
                success: true,
                message: 'Email sent successfully',
                to: fee.email
            });
        } else {
            res.status(500).json({
                success: false,
                error: 'Failed to send email',
                details: emailResult.error
            });
        }
    });
});

// Get email reminder status
app.get('/api/email-reminders/status', authenticateToken, (req, res) => {
    const query = `
        SELECT 
            (SELECT COUNT(*) FROM hostel_fees WHERE payment_status = 'Pending') +
            (SELECT COUNT(*) FROM mess_fees WHERE payment_status = 'Pending') as total_pending_fees,
            (SELECT COUNT(*) FROM hostel_fees WHERE payment_status = 'Pending' AND (email_sent = 0 OR email_sent IS NULL)) +
            (SELECT COUNT(*) FROM mess_fees WHERE payment_status = 'Pending' AND (email_sent = 0 OR email_sent IS NULL)) as fees_needing_reminder,
            (SELECT COUNT(*) FROM hostel_fees WHERE payment_status = 'Pending' AND email_sent = 1) +
            (SELECT COUNT(*) FROM mess_fees WHERE payment_status = 'Pending' AND email_sent = 1) as emails_sent,
            (SELECT COUNT(*) FROM hostel_fees WHERE payment_status = 'Pending' AND (email_sent = 0 OR email_sent IS NULL)) +
            (SELECT COUNT(*) FROM mess_fees WHERE payment_status = 'Pending' AND (email_sent = 0 OR email_sent IS NULL)) as emails_pending
    `;

    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results[0]);
    });
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Access the application at: http://localhost:${PORT}`);
});
