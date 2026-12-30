const PaymentModel = require('../models/payment.model');
const SubscriptionModel = require('../models/subscription.model');

const PaymentController = {
  list(req, res) {
    res.json({ success: true, data: PaymentModel.findAll() });
  },

  clientList(req, res) {
    const companyId = req.session.user.company_id;
    if (!companyId) return res.status(404).json({ success: false, error: 'No company linked.' });
    return res.json({ success: true, data: PaymentModel.findByCompany(companyId) });
  },

  create(req, res) {
    const { company_id, subscription_id, amount, payment_date, payment_method, payment_status, transaction_reference } = req.body || {};
    if (!company_id || amount === undefined || !payment_date) {
      return res.status(400).json({ success: false, error: 'Company, amount, and payment date are required.' });
    }

    let subId = subscription_id;
    if (!subId) {
      const sub = SubscriptionModel.findActiveByCompany(Number(company_id));
      if (!sub) return res.status(400).json({ success: false, error: 'No active subscription found for this company.' });
      subId = sub.id;
    }

    const payment = PaymentModel.create({
      company_id: Number(company_id),
      subscription_id: Number(subId),
      amount: Number(amount),
      payment_date,
      payment_method: payment_method || 'Bank Transfer',
      payment_status: payment_status || 'Pending',
      transaction_reference: transaction_reference || ''
    });
    return res.status(201).json({ success: true, data: payment });
  },

  update(req, res) {
    const existing = PaymentModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Payment not found.' });
    const updated = PaymentModel.updateStatus(
      req.params.id,
      req.body.payment_status ?? existing.payment_status,
      req.body.transaction_reference
    );
    return res.json({ success: true, data: updated });
  }
};

module.exports = PaymentController;
