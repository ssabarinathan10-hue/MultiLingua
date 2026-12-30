const db = require('../config/database');

const PackageModel = {
  findAll() {
    return db.prepare('SELECT * FROM packages ORDER BY monthly_price ASC').all();
  },

  findById(id) {
    return db.prepare('SELECT * FROM packages WHERE id = ?').get(id);
  },

  create({ package_name, monthly_price, call_limit, message_limit, working_hours_limit, followup_enabled = 1, report_enabled = 1, description = '' }) {
    const result = db.prepare(`
      INSERT INTO packages (package_name, monthly_price, call_limit, message_limit, working_hours_limit, followup_enabled, report_enabled, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(package_name, monthly_price, call_limit, message_limit, working_hours_limit, followup_enabled ? 1 : 0, report_enabled ? 1 : 0, description);
    return this.findById(result.lastInsertRowid);
  },

  update(id, { package_name, monthly_price, call_limit, message_limit, working_hours_limit, followup_enabled, report_enabled, description }) {
    db.prepare(`
      UPDATE packages
      SET package_name = ?, monthly_price = ?, call_limit = ?, message_limit = ?, working_hours_limit = ?, followup_enabled = ?, report_enabled = ?, description = ?
      WHERE id = ?
    `).run(package_name, monthly_price, call_limit, message_limit, working_hours_limit, followup_enabled ? 1 : 0, report_enabled ? 1 : 0, description, id);
    return this.findById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM packages WHERE id = ?').run(id);
  }
};

module.exports = PackageModel;
