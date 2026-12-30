require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const db = require('./config/database');

const { requireAuth } = require('./middleware/auth.middleware');
const { requireRole } = require('./middleware/role.middleware');

const authRoutes = require('./routes/auth.routes');
const companyRoutes = require('./routes/company.routes');
const employeeRoutes = require('./routes/employee.routes');
const packageRoutes = require('./routes/package.routes');
const callRoutes = require('./routes/call.routes');
const messageRoutes = require('./routes/message.routes');
const timerRoutes = require('./routes/timer.routes');
const followupRoutes = require('./routes/followup.routes');
const paymentRoutes = require('./routes/payment.routes');
const reportRoutes = require('./routes/report.routes');

const EmployeeController = require('./controllers/employee.controller');
const CallController = require('./controllers/call.controller');
const MessageController = require('./controllers/message.controller');
const TimerController = require('./controllers/timer.controller');
const CompanyController = require('./controllers/company.controller');
const PaymentController = require('./controllers/payment.controller');
const ReportController = require('./controllers/report.controller');

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  app.set('trust proxy', 1);
}

app.use(
  cors({
    origin: process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',').map(s => s.trim()) : true,
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'multilingua_dev_secret_2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

// Public landing page enquiry endpoint
app.post('/api/enquiry', (req, res) => {
  const { name, email, language, plan, message } = req.body || {};
  if (!name || !email || !language || !message) {
    return res.status(400).json({ success: false, error: 'All required fields must be filled.' });
  }
  const result = db
    .prepare('INSERT INTO enquiries (name, email, language, plan, message) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), email.trim(), language.trim(), plan || 'Standard', message.trim());
  return res.status(201).json({ success: true, id: result.lastInsertRowid, message: 'Enquiry received.' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'multilingua-backend' });
});

// Auth routes
app.use('/api/auth', authRoutes);

// Admin & shared resource routes
app.use('/api/companies', requireAuth, companyRoutes);
app.use('/api/employees', requireAuth, employeeRoutes);
app.use('/api/packages', requireAuth, packageRoutes);
app.use('/api/calls', requireAuth, callRoutes);
app.use('/api/messages', requireAuth, messageRoutes);
app.use('/api/work-sessions', requireAuth, timerRoutes);
app.use('/api/followups', requireAuth, followupRoutes);
app.use('/api/payments', requireAuth, paymentRoutes);
app.use('/api/reports', requireAuth, reportRoutes);

// Employee-scoped routes
app.get('/api/employee/dashboard', requireAuth, requireRole('employee'), EmployeeController.myDashboard);
app.get('/api/employee/companies', requireAuth, requireRole('employee'), EmployeeController.myCompanies);
app.get('/api/employee/activities', requireAuth, requireRole('employee'), EmployeeController.myActivities);
app.post('/api/employee/calls', requireAuth, requireRole('employee'), CallController.create);
app.post('/api/employee/messages', requireAuth, requireRole('employee'), MessageController.create);
app.get('/api/employee/timer/current', requireAuth, requireRole('employee'), TimerController.current);
app.post('/api/employee/timer/start', requireAuth, requireRole('employee'), TimerController.start);
app.post('/api/employee/timer/pause', requireAuth, requireRole('employee'), TimerController.pause);
app.post('/api/employee/timer/resume', requireAuth, requireRole('employee'), TimerController.resume);
app.post('/api/employee/timer/stop', requireAuth, requireRole('employee'), TimerController.stop);

// Client-scoped routes
app.get('/api/client/dashboard', requireAuth, requireRole('client'), CompanyController.clientUsage);
app.get('/api/client/profile', requireAuth, requireRole('client'), CompanyController.clientProfile);
app.get('/api/client/package', requireAuth, requireRole('client'), CompanyController.clientPackage);
app.get('/api/client/usage', requireAuth, requireRole('client'), CompanyController.clientUsage);
app.get('/api/client/payments', requireAuth, requireRole('client'), PaymentController.clientList);
app.get('/api/client/reports', requireAuth, requireRole('client'), ReportController.clientReports);

// Serve static frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`MultiLingua server running at http://localhost:${PORT}`);
});
