const db = require('../config/database');

const SubscriptionModel = {
  findActiveByCompany(companyId) {
    return db.prepare(`
      SELECT s.*, p.package_name, p.monthly_price, p.call_limit, p.message_limit, p.working_hours_limit, p.followup_enabled, p.report_enabled, p.description
      FROM subscriptions s
      JOIN packages p ON p.id = s.package_id
      WHERE s.company_id = ? AND s.status = 'active'
      ORDER BY s.id DESC LIMIT 1
    `).get(companyId);
  },

  create({ company_id, package_id, start_date, renewal_date, status = 'active' }) {
    if (status === 'active') {
      db.prepare("UPDATE subscriptions SET status = 'expired' WHERE company_id = ? AND status = 'active'").run(company_id);
    }
    const result = db.prepare(`
      INSERT INTO subscriptions (company_id, package_id, start_date, renewal_date, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(company_id, package_id, start_date, renewal_date, status);
    return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(result.lastInsertRowid);
  }
};

module.exports = SubscriptionModel;
