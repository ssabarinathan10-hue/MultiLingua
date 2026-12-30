const db = require('../config/database');

const MessageModel = {
  findAll() {
    return db.prepare(`
      SELECT m.*, comp.company_name, u.name AS employee_name
      FROM messages m
      JOIN companies comp ON comp.id = m.company_id
      JOIN employees e ON e.id = m.employee_id
      JOIN users u ON u.id = e.user_id
      ORDER BY m.id DESC
    `).all();
  },

  findByEmployee(employeeId) {
    return db.prepare(`
      SELECT m.*, comp.company_name
      FROM messages m
      JOIN companies comp ON comp.id = m.company_id
      WHERE m.employee_id = ?
      ORDER BY m.id DESC
    `).all(employeeId);
  },

  create({ company_id, employee_id, customer_name, customer_phone, language, message_date, message_count = 1, enquiry_status = 'resolved', notes = '' }) {
    const result = db.prepare(`
      INSERT INTO messages (company_id, employee_id, customer_name, customer_phone, language, message_date, message_count, enquiry_status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(company_id, employee_id, customer_name, customer_phone, language, message_date, message_count, enquiry_status, notes);
    return db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid);
  }
};

module.exports = MessageModel;
