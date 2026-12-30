const db = require('../config/database');

const FollowupModel = {
  findAll() {
    return db.prepare(`
      SELECT f.*, comp.company_name, u.name AS employee_name
      FROM followups f
      JOIN companies comp ON comp.id = f.company_id
      JOIN employees e ON e.id = f.employee_id
      JOIN users u ON u.id = e.user_id
      ORDER BY f.id DESC
    `).all();
  },

  findById(id) {
    return db.prepare('SELECT * FROM followups WHERE id = ?').get(id);
  },

  findByEmployee(employeeId) {
    return db.prepare(`
      SELECT f.*, comp.company_name
      FROM followups f
      JOIN companies comp ON comp.id = f.company_id
      WHERE f.employee_id = ?
      ORDER BY f.id DESC
    `).all(employeeId);
  },

  create({ company_id, employee_id, customer_name, customer_phone, followup_date, status = 'pending', notes = '' }) {
    const result = db.prepare(`
      INSERT INTO followups (company_id, employee_id, customer_name, customer_phone, followup_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(company_id, employee_id, customer_name, customer_phone, followup_date, status, notes);
    return this.findById(result.lastInsertRowid);
  },

  update(id, { status, notes, followup_date }) {
    db.prepare('UPDATE followups SET status = ?, notes = ?, followup_date = ? WHERE id = ?').run(status, notes, followup_date, id);
    return this.findById(id);
  }
};

module.exports = FollowupModel;
