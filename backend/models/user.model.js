const db = require('../config/database');

const UserModel = {
  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findById(id) {
    return db.prepare('SELECT id, name, email, role, company_id, status, created_at FROM users WHERE id = ?').get(id);
  },

  create({ name, email, password_hash, role, company_id = null, status = 'active' }) {
    const stmt = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, company_id, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(name, email, password_hash, role, company_id, status);
    return this.findById(result.lastInsertRowid);
  }
};

module.exports = UserModel;
