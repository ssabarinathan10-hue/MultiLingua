const db = require('../config/database');

const CallModel = {
  findAll() {
    return db.prepare(`
      SELECT c.*, comp.company_name, u.name AS employee_name
      FROM calls c
      JOIN companies comp ON comp.id = c.company_id
      JOIN employees e ON e.id = c.employee_id
      JOIN users u ON u.id = e.user_id
      ORDER BY c.id DESC
    `).all();
  },

  findById(id) {
    return db.prepare(`
      SELECT c.*, comp.company_name, u.name AS employee_name
      FROM calls c
      JOIN companies comp ON comp.id = c.company_id
      JOIN employees e ON e.id = c.employee_id
      JOIN users u ON u.id = e.user_id
      WHERE c.id = ?
    `).get(id);
  },

  findByEmployee(employeeId) {
    return db.prepare(`
      SELECT c.*, comp.company_name
      FROM calls c
      JOIN companies comp ON comp.id = c.company_id
      WHERE c.employee_id = ?
      ORDER BY c.id DESC
    `).all(employeeId);
  },

  create({ company_id, employee_id, customer_name, customer_phone, language, call_date, start_time, end_time, duration, call_status = 'completed', notes = '' }) {
    const result = db.prepare(`
      INSERT INTO calls (company_id, employee_id, customer_name, customer_phone, language, call_date, start_time, end_time, duration, call_status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(company_id, employee_id, customer_name, customer_phone, language, call_date, start_time, end_time, duration, call_status, notes);
    return this.findById(result.lastInsertRowid);
  }
};

module.exports = CallModel;
