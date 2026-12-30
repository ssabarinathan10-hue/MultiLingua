const db = require('../config/database');

const WorkSessionModel = {
  findAll() {
    return db.prepare(`
      SELECT ws.*, comp.company_name, u.name AS employee_name
      FROM work_sessions ws
      JOIN companies comp ON comp.id = ws.company_id
      JOIN employees e ON e.id = ws.employee_id
      JOIN users u ON u.id = e.user_id
      ORDER BY ws.id DESC
    `).all();
  },

  findByEmployee(employeeId) {
    return db.prepare(`
      SELECT ws.*, comp.company_name
      FROM work_sessions ws
      JOIN companies comp ON comp.id = ws.company_id
      WHERE ws.employee_id = ?
      ORDER BY ws.id DESC
    `).all(employeeId);
  },

  findActiveOrPausedByEmployee(employeeId) {
    return db.prepare(`
      SELECT ws.*, comp.company_name
      FROM work_sessions ws
      JOIN companies comp ON comp.id = ws.company_id
      WHERE ws.employee_id = ? AND ws.status IN ('active', 'paused')
      ORDER BY ws.id DESC LIMIT 1
    `).get(employeeId);
  },

  create({ employee_id, company_id, start_time }) {
    const result = db.prepare(`
      INSERT INTO work_sessions (employee_id, company_id, start_time, duration, last_resumed_at, status)
      VALUES (?, ?, ?, 0, ?, 'active')
    `).run(employee_id, company_id, start_time, start_time);
    return db.prepare('SELECT * FROM work_sessions WHERE id = ?').get(result.lastInsertRowid);
  },

  updateSession(id, { duration, last_resumed_at, end_time = null, status }) {
    db.prepare(`
      UPDATE work_sessions
      SET duration = ?, last_resumed_at = ?, end_time = ?, status = ?
      WHERE id = ?
    `).run(duration, last_resumed_at, end_time, status, id);
    return db.prepare('SELECT * FROM work_sessions WHERE id = ?').get(id);
  }
};

module.exports = WorkSessionModel;
