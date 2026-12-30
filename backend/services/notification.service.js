const NotificationService = {
  notifyAdminOverage(companyId, usage) {
    if (usage && usage.warnings && usage.warnings.length > 0) {
      console.warn(`[MultiLingua Usage Alert] Company #${companyId}:`, usage.warnings.map(w => w.message).join(' | '));
    }
  }
};

module.exports = NotificationService;
