const CallModel = require('../models/call.model');
const EmployeeModel = require('../models/employee.model');
const UsageService = require('../services/usage.service');
const NotificationService = require('../services/notification.service');

const CallController = {
  list(req, res) {
    res.json({ success: true, data: CallModel.findAll() });
  },

  getById(req, res) {
    const call = CallModel.findById(req.params.id);
    if (!call) return res.status(404).json({ success: false, error: 'Call not found.' });
    return res.json({ success: true, data: call });
  },

  create(req, res) {
    const { company_id, employee_id, customer_name, customer_phone, language, call_date, start_time, end_time, duration, call_status, notes } = req.body || {};
    let resolvedEmployeeId = employee_id;

    if (req.session.user.role === 'employee') {
      const emp = EmployeeModel.findByUserId(req.session.user.id);
      if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });
      resolvedEmployeeId = emp.id;
      if (!EmployeeModel.isAssignedToCompany(emp.id, Number(company_id))) {
        return res.status(403).json({ success: false, error: 'Forbidden: company is not assigned to you.' });
      }
    }

    if (!company_id || !resolvedEmployeeId || !customer_name || !customer_phone || !language || !call_date || !start_time || !end_time) {
      return res.status(400).json({ success: false, error: 'Missing required call fields.' });
    }

    const call = CallModel.create({
      company_id: Number(company_id),
      employee_id: Number(resolvedEmployeeId),
      customer_name,
      customer_phone,
      language,
      call_date,
      start_time,
      end_time,
      duration: Number(duration || 0),
      call_status: call_status || 'completed',
      notes: notes || ''
    });

    const usage = UsageService.getCompanyUsage(Number(company_id));
    NotificationService.notifyAdminOverage(Number(company_id), usage);

    return res.status(201).json({ success: true, data: call, usageWarnings: usage.warnings });
  }
};

module.exports = CallController;
