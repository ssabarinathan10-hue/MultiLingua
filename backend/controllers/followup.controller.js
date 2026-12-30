const FollowupModel = require('../models/followup.model');
const EmployeeModel = require('../models/employee.model');

const FollowupController = {
  list(req, res) {
    res.json({ success: true, data: FollowupModel.findAll() });
  },

  create(req, res) {
    const { company_id, employee_id, customer_name, customer_phone, followup_date, status, notes } = req.body || {};
    let resolvedEmployeeId = employee_id;

    if (req.session.user.role === 'employee') {
      const emp = EmployeeModel.findByUserId(req.session.user.id);
      if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });
      resolvedEmployeeId = emp.id;
      if (!EmployeeModel.isAssignedToCompany(emp.id, Number(company_id))) {
        return res.status(403).json({ success: false, error: 'Forbidden: company is not assigned to you.' });
      }
    }

    if (!company_id || !resolvedEmployeeId || !customer_name || !customer_phone || !followup_date) {
      return res.status(400).json({ success: false, error: 'Missing required follow-up fields.' });
    }

    const created = FollowupModel.create({
      company_id: Number(company_id),
      employee_id: Number(resolvedEmployeeId),
      customer_name,
      customer_phone,
      followup_date,
      status: status || 'pending',
      notes: notes || ''
    });
    return res.status(201).json({ success: true, data: created });
  },

  update(req, res) {
    const existing = FollowupModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Follow-up not found.' });

    if (req.session.user.role === 'employee') {
      const emp = EmployeeModel.findByUserId(req.session.user.id);
      if (!emp || existing.employee_id !== emp.id) {
        return res.status(403).json({ success: false, error: 'Forbidden: cannot modify another employee follow-up.' });
      }
    }

    const updated = FollowupModel.update(req.params.id, {
      status: req.body.status ?? existing.status,
      notes: req.body.notes ?? existing.notes,
      followup_date: req.body.followup_date ?? existing.followup_date
    });
    return res.json({ success: true, data: updated });
  }
};

module.exports = FollowupController;
