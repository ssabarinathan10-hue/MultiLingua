const express = require('express');
const ReportController = require('../controllers/report.controller');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/dashboard', requireRole('admin'), ReportController.adminDashboard);
router.get('/monthly', requireRole('admin'), ReportController.monthly);
router.get('/companies', requireRole('admin'), ReportController.companiesReport);
router.get('/employees', requireRole('admin'), ReportController.employeesReport);

module.exports = router;
