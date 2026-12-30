const PackageModel = require('../models/package.model');

const PackageController = {
  list(req, res) {
    res.json({ success: true, data: PackageModel.findAll() });
  },

  create(req, res) {
    const { package_name, monthly_price, call_limit, message_limit, working_hours_limit, followup_enabled, report_enabled, description } = req.body || {};
    if (!package_name || monthly_price === undefined) {
      return res.status(400).json({ success: false, error: 'Package name and monthly price are required.' });
    }
    try {
      const pkg = PackageModel.create({
        package_name,
        monthly_price: Number(monthly_price),
        call_limit: Number(call_limit || 0),
        message_limit: Number(message_limit || 0),
        working_hours_limit: Number(working_hours_limit || 0),
        followup_enabled,
        report_enabled,
        description
      });
      return res.status(201).json({ success: true, data: pkg });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  update(req, res) {
    const existing = PackageModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Package not found.' });
    const updated = PackageModel.update(req.params.id, {
      package_name: req.body.package_name ?? existing.package_name,
      monthly_price: req.body.monthly_price !== undefined ? Number(req.body.monthly_price) : existing.monthly_price,
      call_limit: req.body.call_limit !== undefined ? Number(req.body.call_limit) : existing.call_limit,
      message_limit: req.body.message_limit !== undefined ? Number(req.body.message_limit) : existing.message_limit,
      working_hours_limit: req.body.working_hours_limit !== undefined ? Number(req.body.working_hours_limit) : existing.working_hours_limit,
      followup_enabled: req.body.followup_enabled !== undefined ? req.body.followup_enabled : existing.followup_enabled,
      report_enabled: req.body.report_enabled !== undefined ? req.body.report_enabled : existing.report_enabled,
      description: req.body.description ?? existing.description
    });
    return res.json({ success: true, data: updated });
  },

  remove(req, res) {
    try {
      const result = PackageModel.delete(req.params.id);
      if (result.changes === 0) return res.status(404).json({ success: false, error: 'Package not found.' });
      return res.json({ success: true, message: 'Package deleted.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: 'Cannot delete package in use by active subscriptions.' });
    }
  }
};

module.exports = PackageController;
