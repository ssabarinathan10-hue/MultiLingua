const db = require('../config/database');
const ReportService = require('../services/report.service');

const ReportController = {
  adminDashboard(req, res) {
    const totalCompanies = db.prepare('SELECT COUNT(*) AS count FROM companies').get().count;
    const activeCompanies = db.prepare("SELECT COUNT(*) AS count FROM companies WHERE status = 'active'").get().count;
    const totalEmployees = db.prepare('SELECT COUNT(*) AS count FROM employees').get().count;
    const totalCalls = db.prepare('SELECT COUNT(*) AS count FROM calls').get().count;
    const totalMessages = db.prepare('SELECT COALESCE(SUM(message_count), 0) AS total FROM messages').get().total;
    const totalSeconds = db.prepare("SELECT COALESCE(SUM(duration), 0) AS total FROM work_sessions WHERE status = 'completed'").get().total;
    const monthlyRevenue = db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE payment_status = 'Paid'").get().total;
    const pendingPayments = db.prepare("SELECT COUNT(*) AS count FROM payments WHERE payment_status IN ('Pending', 'Overdue')").get().count;

    const languageBreakdown = db.prepare(`
      SELECT language, COUNT(*) AS count FROM calls GROUP BY language
    `).all();

    return res.json({
      success: true,
      data: {
        totalCompanies,
        activeCompanies,
        totalEmployees,
        totalCalls,
        totalMessages,
        totalWorkingHours: Number((totalSeconds / 3600).toFixed(2)),
        monthlyRevenue,
        pendingPayments,
        languageBreakdown
      }
    });
  },

  monthly(req, res) {
    const companyId = req.query.company_id;
    if (companyId) {
      try {
        return ReportService.generateCompanyMonthlyPDF(Number(companyId), res);
      } catch (err) {
        return res.status(404).json({ success: false, error: err.message });
      }
    }
    const rows = db.prepare(`
      SELECT c.id, c.company_name,
        (SELECT COUNT(*) FROM calls WHERE company_id = c.id) AS calls_count,
        (SELECT COALESCE(SUM(message_count), 0) FROM messages WHERE company_id = c.id) AS messages_count
      FROM companies c
    `).all();
    return res.json({ success: true, data: rows });
  },

  companiesReport(req, res) {
    const rows = db.prepare(`
      SELECT c.id, c.company_name, c.status,
        (SELECT COUNT(*) FROM calls WHERE company_id = c.id) AS calls_count,
        (SELECT COALESCE(SUM(message_count), 0) FROM messages WHERE company_id = c.id) AS messages_count
      FROM companies c
    `).all();
    return res.json({ success: true, data: rows });
  },

  employeesReport(req, res) {
    const rows = db.prepare(`
      SELECT e.id, u.name, e.languages,
        (SELECT COUNT(*) FROM calls WHERE employee_id = e.id) AS calls_count,
        (SELECT COALESCE(SUM(message_count), 0) FROM messages WHERE employee_id = e.id) AS messages_count,
        (SELECT COALESCE(SUM(duration), 0) FROM work_sessions WHERE employee_id = e.id AND status = 'completed') AS total_seconds
      FROM employees e
      JOIN users u ON u.id = e.user_id
    `).all();
    return res.json({ success: true, data: rows });
  },

  clientReports(req, res) {
    const companyId = req.session.user.company_id;
    if (!companyId) return res.status(404).json({ success: false, error: 'No company linked.' });
    if (req.query.format === 'pdf') {
      try {
        return ReportService.generateCompanyMonthlyPDF(companyId, res);
      } catch (err) {
        return res.status(404).json({ success: false, error: err.message });
      }
    }
    return res.json({
      success: true,
      data: [{ id: 1, title: 'Current Month Communication Report', downloadUrl: '/api/client/reports?format=pdf' }]
    });
  }
};

module.exports = ReportController;
