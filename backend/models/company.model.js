const db = require('../config/database');

const CompanyModel = {
  findAll() {
    return db.prepare(`
      SELECT c.*, p.package_name, s.id AS subscription_id, s.status AS subscription_status, s.renewal_date
      FROM companies c
      LEFT JOIN subscriptions s ON s.company_id = c.id AND s.status = 'active'
      LEFT JOIN packages p ON p.id = s.package_id
      ORDER BY c.id DESC
    `).all();
  },

  findById(id) {
    return db.prepare(`
      SELECT c.*, p.package_name, p.id AS package_id, s.id AS subscription_id, s.start_date, s.renewal_date, s.status AS subscription_status
      FROM companies c
      LEFT JOIN subscriptions s ON s.company_id = c.id AND s.status = 'active'
      LEFT JOIN packages p ON p.id = s.package_id
      WHERE c.id = ?
    `).get(id);
  },

  create({ company_name, contact_person, phone, email, business_type = 'General', address = '', status = 'active' }) {
    const result = db.prepare(`
      INSERT INTO companies (company_name, contact_person, phone, email, business_type, address, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(company_name, contact_person, phone, email, business_type, address, status);
    return this.findById(result.lastInsertRowid);
  },

  update(id, { company_name, contact_person, phone, email, business_type, address, status }) {
    db.prepare(`
      UPDATE companies
      SET company_name = ?, contact_person = ?, phone = ?, email = ?, business_type = ?, address = ?, status = ?
      WHERE id = ?
    `).run(company_name, contact_person, phone, email, business_type, address, status, id);
    return this.findById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM companies WHERE id = ?').run(id);
  }
};

module.exports = CompanyModel;
