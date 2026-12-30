const db = require('../config/database');

const EmployeeModel = {
  findAll() {
    return db.prepare(`
      SELECT e.id, e.user_id, e.phone, e.languages, e.status, u.name, u.email, u.created_at
      FROM employees e
      JOIN users u ON u.id = e.user_id
      ORDER BY e.id DESC
    `).all();
  },

  findById(id) {
    return db.prepare(`
      SELECT e.id, e.user_id, e.phone, e.languages, e.status, u.name, u.email, u.created_at
      FROM employees e
      JOIN users u ON u.id = e.user_id
      WHERE e.id = ?
    `).get(id);
  },

  findByUserId(userId) {
    return db.prepare(`
      SELECT e.id, e.user_id, e.phone, e.languages, e.status, u.name, u.email
      FROM employees e
      JOIN users u ON u.id = e.user_id
      WHERE e.user_id = ?
    `).get(userId);
  },

  getAssignedCompanies(employeeId) {
    return db.prepare(`
      SELECT c.*, ca.assigned_at
      FROM company_assignments ca
      JOIN companies c ON c.id = ca.company_id
      WHERE ca.employee_id = ?
      ORDER BY c.company_name ASC
    `).all(employeeId);
  },

  isAssignedToCompany(employeeId, companyId) {
    const row = db.prepare('SELECT id FROM company_assignments WHERE employee_id = ? AND company_id = ?').get(employeeId, companyId);
    return Boolean(row);
  },

  assignCompany(employeeId, companyId) {
    return db.prepare('INSERT OR IGNORE INTO company_assignments (employee_id, company_id) VALUES (?, ?)').run(employeeId, companyId);
  },

  create({ user_id, phone, languages, status = 'active' }) {
    const result = db.prepare(`
      INSERT INTO employees (user_id, phone, languages, status)
      VALUES (?, ?, ?, ?)
    `).run(user_id, phone, languages, status);
    return this.findById(result.lastInsertRowid);
  },

  update(id, { phone, languages, status }) {
    db.prepare('UPDATE employees SET phone = ?, languages = ?, status = ? WHERE id = ?').run(phone, languages, status, id);
    return this.findById(id);
  },

  delete(id) {
    const emp = this.findById(id);
    if (!emp) return { changes: 0 };
    return db.prepare('DELETE FROM users WHERE id = ?').run(emp.user_id);
  }
};

module.exports = EmployeeModel;
