const WorkSessionModel = require('../models/work-session.model');
const EmployeeModel = require('../models/employee.model');

const TimerController = {
  listAll(req, res) {
    res.json({ success: true, data: WorkSessionModel.findAll() });
  },

  current(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });
    const session = WorkSessionModel.findActiveOrPausedByEmployee(emp.id);
    return res.json({ success: true, data: session || null });
  },

  start(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });

    const { company_id } = req.body || {};
    if (!company_id) return res.status(400).json({ success: false, error: 'company_id is required.' });
    if (!EmployeeModel.isAssignedToCompany(emp.id, Number(company_id))) {
      return res.status(403).json({ success: false, error: 'Forbidden: company is not assigned to you.' });
    }

    const existing = WorkSessionModel.findActiveOrPausedByEmployee(emp.id);
    if (existing) {
      return res.status(400).json({ success: false, error: 'You already have an active or paused timer session.' });
    }

    const now = new Date().toISOString();
    const session = WorkSessionModel.create({ employee_id: emp.id, company_id: Number(company_id), start_time: now });
    return res.status(201).json({ success: true, data: session });
  },

  pause(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });

    const session = WorkSessionModel.findActiveOrPausedByEmployee(emp.id);
    if (!session || session.status !== 'active') {
      return res.status(400).json({ success: false, error: 'No active timer session to pause.' });
    }

    const elapsed = Math.max(0, Math.floor((Date.now() - new Date(session.last_resumed_at || session.start_time).getTime()) / 1000));
    const updated = WorkSessionModel.updateSession(session.id, {
      duration: session.duration + elapsed,
      last_resumed_at: null,
      status: 'paused'
    });
    return res.json({ success: true, data: updated });
  },

  resume(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });

    const session = WorkSessionModel.findActiveOrPausedByEmployee(emp.id);
    if (!session || session.status !== 'paused') {
      return res.status(400).json({ success: false, error: 'No paused timer session to resume.' });
    }

    const updated = WorkSessionModel.updateSession(session.id, {
      duration: session.duration,
      last_resumed_at: new Date().toISOString(),
      status: 'active'
    });
    return res.json({ success: true, data: updated });
  },

  stop(req, res) {
    const emp = EmployeeModel.findByUserId(req.session.user.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee profile not found.' });

    const session = WorkSessionModel.findActiveOrPausedByEmployee(emp.id);
    if (!session) {
      return res.status(400).json({ success: false, error: 'No active or paused timer session to stop.' });
    }

    let totalDuration = session.duration;
    if (session.status === 'active') {
      const elapsed = Math.max(0, Math.floor((Date.now() - new Date(session.last_resumed_at || session.start_time).getTime()) / 1000));
      totalDuration += elapsed;
    }

    const updated = WorkSessionModel.updateSession(session.id, {
      duration: totalDuration,
      last_resumed_at: null,
      end_time: new Date().toISOString(),
      status: 'completed'
    });
    return res.json({ success: true, data: updated });
  }
};

module.exports = TimerController;
