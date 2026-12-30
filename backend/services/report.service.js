const PDFDocument = require('pdfkit');
const db = require('../config/database');
const CompanyModel = require('../models/company.model');
const UsageService = require('./usage.service');
const PaymentModel = require('../models/payment.model');

const ReportService = {
  generateCompanyMonthlyPDF(companyId, res) {
    const company = CompanyModel.findById(companyId);
    if (!company) {
      throw new Error('Company not found');
    }

    const usage = UsageService.getCompanyUsage(companyId);
    const payments = PaymentModel.findByCompany(companyId);
    const followupsCount = db.prepare('SELECT COUNT(*) AS count FROM followups WHERE company_id = ?').get(companyId).count;

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="multilingua-report-company-${companyId}.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).fillColor('#0F2557').text('MultiLingua Monthly Communication Report', { align: 'left' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#64748B').text(`Generated on: ${new Date().toISOString().slice(0, 10)}`);
    doc.moveDown(1);

    doc.fontSize(14).fillColor('#0F2557').text('Company Details');
    doc.fontSize(11).fillColor('#0F172A')
      .text(`Company Name: ${company.company_name}`)
      .text(`Contact Person: ${company.contact_person}`)
      .text(`Email: ${company.email}`)
      .text(`Package: ${usage.hasSubscription ? usage.subscription.package_name : 'No Active Package'}`);
    doc.moveDown(1);

    doc.fontSize(14).fillColor('#0F2557').text('Usage Summary');
    doc.fontSize(11).fillColor('#0F172A')
      .text(`Calls Completed: ${usage.callsUsed} / ${usage.callLimit} (Remaining: ${usage.callsRemaining})`)
      .text(`WhatsApp Messages Handled: ${usage.messagesUsed} / ${usage.messageLimit} (Remaining: ${usage.messagesRemaining})`)
      .text(`Working Hours: ${usage.workingHoursUsed} hrs / ${usage.workingHoursLimit} hrs (Remaining: ${usage.hoursRemaining} hrs)`)
      .text(`Follow-ups Recorded: ${followupsCount}`);
    doc.moveDown(1);

    doc.fontSize(14).fillColor('#0F2557').text('Payment History');
    if (payments.length === 0) {
      doc.fontSize(11).fillColor('#64748B').text('No payment records found.');
    } else {
      payments.slice(0, 10).forEach((p, idx) => {
        doc.fontSize(10).fillColor('#0F172A').text(
          `${idx + 1}. ${p.payment_date} | ₹${p.amount} | ${p.payment_method} | Status: ${p.payment_status} | Ref: ${p.transaction_reference || '-'}`
        );
      });
    }

    doc.end();
  }
};

module.exports = ReportService;
