const bcrypt = require('bcrypt');
const db = require('../config/database');
const UserModel = require('../models/user.model');
const EmployeeModel = require('../models/employee.model');
const CallModel = require('../models/call.model');
const MessageModel = require('../models/message.model');
const FollowupModel = require('../models/followup.model');
const WorkSessionModel = require('../models/work-session.model');

const EmployeeController = {
  list(req, res) {
    res.json({ success: true, data: EmployeeModel.findAll() });
  },

  getById(req, res) {
    const emp = EmployeeModel.findById(req.params.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee not found.' });
    const companies = EmployeeModel.getAssignedCompanies(emp.id);
    return res.json({ success: true, data: { ...emp, assigned_companies: companies } });
  },

  async create(req, res) {
    const { name, email, password, phone, languages, company_ids } = req.body || {};
    if (!name || !email || !password || !phone || !languages) {
      return res.status(400).json({ success: false, error: 'Name, email, password, phone, and languages are required.' });
    }
    try {
      const password_hash = await bcrypt.hash(password, 10);
      const user = UserModel.create({ name, email: email.trim().toLowerCase(), password_hash, role: 'employee' });
      const emp = EmployeeModel.create({ user_id: user.id, phone, languages });
      if (Array.isArray(company_ids)) {
        company_ids.forEach((cid) => EmployeeModel.assignCompany(emp.id, Number(cid)));
      }
      return res.status(201).json({ success: true, data: emp });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  update(req, res) {
    const existing = EmployeeModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Employee not found.' });
    const updated = EmployeeModel.update(req.params.id, {
      phone: req.body.phone ?? existing.phone,
      languages: req.body.languages ?? existing.languages,
      status: req.body.status ?? existing.status
    });
    if (Array.isArray(req.body.company_ids)) {
      req.body.company_ids.forEach((cid) => EmployeeModel.assignCompany(existing.id, Number(cid)));
    }
    return res.json({ success: true, data: updated });
  },

  remove(req, res) {
    const result = EmployeeModel.delete(req.params.id);
    if (result.changes === 0) return res.status(404).json({ success: false, error: 'Employee not found.' });
    return res.json({ success: true, message: 'Employee deleted.' });
  },

  // Employee self-service endpoints
  myDashboard(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });

    const today = new Date().toISOString().slice(0, 10);
    const assignedCompanies = EmployeeModel.getAssignedCompanies(emp.id);
    const todaysCalls = db.prepare('SELECT COUNT(*) AS count FROM calls WHERE employee_id = ? AND call_date = ?').get(emp.id, today).count;
    const todaysMessages = db.prepare('SELECT COALESCE(SUM(message_count), 0) AS total FROM messages WHERE employee_id = ? AND message_date = ?').get(emp.id, today).total;
    const completedFollowups = db.prepare("SELECT COUNT(*) AS count FROM followups WHERE employee_id = ? AND status = 'completed'").get(emp.id).count;
    const totalSeconds = db.prepare("SELECT COALESCE(SUM(duration), 0) AS total FROM work_sessions WHERE employee_id = ? AND status = 'completed'").get(emp.id).total;

    return res.json({
      success: true,
      data: {
        assignedCompaniesCount: assignedCompanies.length,
        todaysCalls,
        todaysMessages,
        completedFollowups,
        workingHours: Number((totalSeconds / 3600).toFixed(2))
      }
    });
  },

  myCompanies(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });
    return res.json({ success: true, data: EmployeeModel.getAssignedCompanies(emp.id) });
  },

  myActivities(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });
    return res.json({
      success: true,
      data: {
        calls: CallModel.findByEmployee(emp.id),
        messages: MessageModel.findByEmployee(emp.id),
        followups: FollowupModel.findByEmployee(emp.id),
        sessions: WorkSessionModel.findByEmployee(emp.id)
      }
    });
  }
};

module.exports = EmployeeController;
