const CompanyModel = require('../models/company.model');
const SubscriptionModel = require('../models/subscription.model');
const UsageService = require('../services/usage.service');

const CompanyController = {
  list(req, res) {
    res.json({ success: true, data: CompanyModel.findAll() });
  },

  getById(req, res) {
    const company = CompanyModel.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, error: 'Company not found.' });
    const usage = UsageService.getCompanyUsage(company.id);
    return res.json({ success: true, data: { ...company, usage } });
  },

  create(req, res) {
    const { company_name, contact_person, phone, email, business_type, address, status, package_id } = req.body || {};
    if (!company_name || !contact_person || !phone || !email) {
      return res.status(400).json({ success: false, error: 'Company name, contact person, phone, and email are required.' });
    }
    try {
      const company = CompanyModel.create({ company_name, contact_person, phone, email, business_type, address, status });
      if (package_id) {
        const start = new Date().toISOString().slice(0, 10);
        const renewal = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        SubscriptionModel.create({ company_id: company.id, package_id: Number(package_id), start_date: start, renewal_date: renewal });
      }
      return res.status(201).json({ success: true, data: CompanyModel.findById(company.id) });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  update(req, res) {
    const existing = CompanyModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Company not found.' });
    const updated = CompanyModel.update(req.params.id, {
      company_name: req.body.company_name ?? existing.company_name,
      contact_person: req.body.contact_person ?? existing.contact_person,
      phone: req.body.phone ?? existing.phone,
      email: req.body.email ?? existing.email,
      business_type: req.body.business_type ?? existing.business_type,
      address: req.body.address ?? existing.address,
      status: req.body.status ?? existing.status
    });
    return res.json({ success: true, data: updated });
  },

  remove(req, res) {
    const result = CompanyModel.delete(req.params.id);
    if (result.changes === 0) return res.status(404).json({ success: false, error: 'Company not found.' });
    return res.json({ success: true, message: 'Company deleted.' });
  },

  // Client-scoped endpoints
  clientProfile(req, res) {
    const companyId = req.session.user.company_id;
    if (!companyId) return res.status(404).json({ success: false, error: 'No company linked to this client.' });
    const company = CompanyModel.findById(companyId);
    return res.json({ success: true, data: company });
  },

  clientPackage(req, res) {
    const companyId = req.session.user.company_id;
    if (!companyId) return res.status(404).json({ success: false, error: 'No company linked.' });
    const subscription = SubscriptionModel.findActiveByCompany(companyId);
    return res.json({ success: true, data: subscription || null });
  },

  clientUsage(req, res) {
    const companyId = req.session.user.company_id;
    if (!companyId) return res.status(404).json({ success: false, error: 'No company linked.' });
    const usage = UsageService.getCompanyUsage(companyId);
    return res.json({ success: true, data: usage });
  }
};

module.exports = CompanyController;
