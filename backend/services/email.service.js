const nodemailer = require('nodemailer');

const EmailService = {
  createTransporter() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true';
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      return null;
    }

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass }
    });
  },

  async sendOtpEmail(toEmail, otp) {
    const transporter = this.createTransporter();
    if (!transporter) {
      throw new Error('Email provider is not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env.');
    }

    const from = process.env.EMAIL_FROM || process.env.SMTP_USER || 'v38134642@gmail.com';
    const subject = 'MultiLingua – Your Email Verification Code';
    const text = [
      'Hello,',
      '',
      'You requested to sign in to your MultiLingua account.',
      '',
      'Your verification code is:',
      otp,
      '',
      'This code is valid for 5 minutes.',
      '',
      'If you did not request this verification, please ignore this email.',
      '',
      'Regards,',
      'MultiLingua Team',
      'Hosur, Tamil Nadu.'
    ].join('\n');

    await transporter.sendMail({
      from: `"MultiLingua" <${from}>`,
      to: toEmail,
      subject,
      text
    });
  }
};

module.exports = EmailService;
