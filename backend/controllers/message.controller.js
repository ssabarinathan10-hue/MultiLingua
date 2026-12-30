const MessageModel = require('../models/message.model');
const EmployeeModel = require('../models/employee.model');
const UsageService = require('../services/usage.service');
const NotificationService = require('../services/notification.service');

const MessageController = {
  list(req, res) {
    res.json({ success: true, data: MessageModel.findAll() });
  },

  create(req, res) {
    const { company_id, employee_id, customer_name, customer_phone, language, message_date, message_count, enquiry_status, notes } = req.body || {};
    let resolvedEmployeeId = employee_id;

    if (req.session.user.role === 'employee') {
      const emp = EmployeeModel.findByUserId(req.session.user.id);
      if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });
      resolvedEmployeeId = emp.id;
      if (!EmployeeModel.isAssignedToCompany(emp.id, Number(company_id))) {
        return res.status(403).json({ success: false, error: 'Forbidden: company is not assigned to you.' });
      }
    }

    if (!company_id || !resolvedEmployeeId || !customer_name || !customer_phone || !language || !message_date) {
      return res.status(400).json({ success: false, error: 'Missing required message fields.' });
    }

    const msg = MessageModel.create({
      company_id: Number(company_id),
      employee_id: Number(resolvedEmployeeId),
      customer_name,
      customer_phone,
      language,
      message_date,
      message_count: Number(message_count || 1),
      enquiry_status: enquiry_status || 'resolved',
      notes: notes || ''
    });

    const usage = UsageService.getCompanyUsage(Number(company_id));
    NotificationService.notifyAdminOverage(Number(company_id), usage);

    return res.status(201).json({ success: true, data: msg, usageWarnings: usage.warnings });
  }
};

module.exports = MessageController;
