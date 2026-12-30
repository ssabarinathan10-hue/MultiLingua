const db = require('../config/database');

const PaymentModel = {
  findAll() {
    return db.prepare(`
      SELECT p.*, comp.company_name, pkg.package_name
      FROM payments p
      JOIN companies comp ON comp.id = p.company_id
      JOIN subscriptions s ON s.id = p.subscription_id
      JOIN packages pkg ON pkg.id = s.package_id
      ORDER BY p.id DESC
    `).all();
  },

  findByCompany(companyId) {
    return db.prepare(`
      SELECT p.*, pkg.package_name
      FROM payments p
      JOIN subscriptions s ON s.id = p.subscription_id
      JOIN packages pkg ON pkg.id = s.package_id
      WHERE p.company_id = ?
      ORDER BY p.id DESC
    `).all(companyId);
  },

  findById(id) {
    return db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
  },

  create({ company_id, subscription_id, amount, payment_date, payment_method = 'Bank Transfer', payment_status = 'Pending', transaction_reference = '' }) {
    const result = db.prepare(`
      INSERT INTO payments (company_id, subscription_id, amount, payment_date, payment_method, payment_status, transaction_reference)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(company_id, subscription_id, amount, payment_date, payment_method, payment_status, transaction_reference);
    return this.findById(result.lastInsertRowid);
  },

  updateStatus(id, payment_status, transaction_reference) {
    db.prepare('UPDATE payments SET payment_status = ?, transaction_reference = COALESCE(?, transaction_reference) WHERE id = ?')
      .run(payment_status, transaction_reference || null, id);
    return this.findById(id);
  }
};

module.exports = PaymentModel;
