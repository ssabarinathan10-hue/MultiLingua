const db = require('../config/database');
const SubscriptionModel = require('../models/subscription.model');

const UsageService = {
  getCompanyUsage(companyId) {
    const subscription = SubscriptionModel.findActiveByCompany(companyId);
    if (!subscription) {
      return {
        hasSubscription: false,
        callsUsed: 0,
        messagesUsed: 0,
        workingHoursUsed: 0,
        callLimit: 0,
        messageLimit: 0,
        workingHoursLimit: 0,
        callsRemaining: 0,
        messagesRemaining: 0,
        hoursRemaining: 0,
        warnings: []
      };
    }

    const start = subscription.start_date;
    const end = subscription.renewal_date;

    const callsUsed = db.prepare(`
      SELECT COUNT(*) AS count FROM calls
      WHERE company_id = ? AND call_date >= ? AND call_date <= ?
    `).get(companyId, start, end).count;

    const messagesUsed = db.prepare(`
      SELECT COALESCE(SUM(message_count), 0) AS total FROM messages
      WHERE company_id = ? AND message_date >= ? AND message_date <= ?
    `).get(companyId, start, end).total;

    const totalSeconds = db.prepare(`
      SELECT COALESCE(SUM(duration), 0) AS total FROM work_sessions
      WHERE company_id = ? AND status = 'completed' AND substr(start_time, 1, 10) >= ? AND substr(start_time, 1, 10) <= ?
    `).get(companyId, start, end).total;

    const workingHoursUsed = Number((totalSeconds / 3600).toFixed(2));
    const callLimit = subscription.call_limit;
    const messageLimit = subscription.message_limit;
    const workingHoursLimit = subscription.working_hours_limit;

    const callsRemaining = Math.max(0, callLimit - callsUsed);
    const messagesRemaining = Math.max(0, messageLimit - messagesUsed);
    const hoursRemaining = Math.max(0, Number((workingHoursLimit - workingHoursUsed).toFixed(2)));

    const warnings = [];
    if (callLimit > 0 && callsUsed / callLimit >= 0.9) {
      warnings.push({ type: 'calls', message: `Call usage is at ${Math.round((callsUsed / callLimit) * 100)}% of limit`, overage: Math.max(0, callsUsed - callLimit) });
    }
    if (messageLimit > 0 && messagesUsed / messageLimit >= 0.9) {
      warnings.push({ type: 'messages', message: `WhatsApp message usage is at ${Math.round((messagesUsed / messageLimit) * 100)}% of limit`, overage: Math.max(0, messagesUsed - messageLimit) });
    }
    if (workingHoursLimit > 0 && workingHoursUsed / workingHoursLimit >= 0.9) {
      warnings.push({ type: 'hours', message: `Working hours usage is at ${Math.round((workingHoursUsed / workingHoursLimit) * 100)}% of limit`, overage: Math.max(0, Number((workingHoursUsed - workingHoursLimit).toFixed(2))) });
    }

    return {
      hasSubscription: true,
      subscription,
      callsUsed,
      messagesUsed,
      workingHoursUsed,
      callLimit,
      messageLimit,
      workingHoursLimit,
      callsRemaining,
      messagesRemaining,
      hoursRemaining,
      warnings
    };
  }
};

module.exports = UsageService;
