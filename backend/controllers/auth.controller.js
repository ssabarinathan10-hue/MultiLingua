const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../config/database');
const UserModel = require('../models/user.model');
const EmailService = require('../services/email.service');

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function validatePasswordStrength(password) {
  if (!password || password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number.';
  return null;
}

async function createAndSendOtp(user, purpose) {
  // Invalidate previous unverified OTPs for this user & purpose
  db.prepare(`
    UPDATE otp_verifications
    SET verified_at = CURRENT_TIMESTAMP
    WHERE user_id = ? AND purpose = ? AND verified_at IS NULL
  `).run(user.id, purpose);

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

  db.prepare(`
    INSERT INTO otp_verifications (user_id, otp_hash, purpose, expires_at, attempts, last_sent_at)
    VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `).run(user.id, otpHash, purpose, expiresAt);

  await EmailService.sendOtpEmail(user.email, otp);
}

const AuthController = {
  async login(req, res) {
    try {
      const { email, password, rememberMe } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Email and password are required.' });
      }

      const user = UserModel.findByEmail(String(email).trim().toLowerCase());
      if (!user || user.status !== 'active') {
        return res.status(401).json({ success: false, error: 'Invalid email or password.' });
      }

      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        return res.status(401).json({ success: false, error: 'Invalid email or password.' });
      }

      try {
        await createAndSendOtp(user, 'login');
      } catch (mailErr) {
        return res.status(503).json({
          success: false,
          error: 'Unable to send verification email. Please check email service configuration.'
        });
      }

      req.session.pendingOtpUserId = user.id;
      req.session.rememberMe = Boolean(rememberMe);
      return res.json({ success: true, requiresOtp: true, message: 'Verification code sent to your email.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Login failed.' });
    }
  },

  async verifyOtp(req, res) {
    try {
      const { otp } = req.body || {};
      const userId = req.session.pendingOtpUserId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Session expired. Please log in again.' });
      }
      if (!otp || !/^\d{6}$/.test(String(otp).trim())) {
        return res.status(400).json({ success: false, error: 'Please enter a valid 6-digit OTP.' });
      }

      const record = db.prepare(`
        SELECT * FROM otp_verifications
        WHERE user_id = ? AND purpose = 'login' AND verified_at IS NULL
        ORDER BY id DESC LIMIT 1
      `).get(userId);

      if (!record) {
        return res.status(400).json({ success: false, error: 'No active OTP found. Please request a new one.' });
      }
      if (new Date(record.expires_at).getTime() < Date.now()) {
        return res.status(400).json({ success: false, error: 'OTP has expired. Please request a new one.' });
      }
      if (record.attempts >= MAX_OTP_ATTEMPTS) {
        return res.status(429).json({ success: false, error: 'Too many incorrect OTP attempts. Please request a new OTP.' });
      }

      const isMatch = await bcrypt.compare(String(otp).trim(), record.otp_hash);
      if (!isMatch) {
        db.prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?').run(record.id);
        return res.status(400).json({ success: false, error: 'Invalid OTP. Please try again.' });
      }

      db.prepare('UPDATE otp_verifications SET verified_at = CURRENT_TIMESTAMP WHERE id = ?').run(record.id);
      db.prepare('UPDATE users SET email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(userId);

      const user = UserModel.findById(userId);
      const rememberMe = req.session.rememberMe;

      req.session.regenerate((err) => {
        if (err) return res.status(500).json({ success: false, error: 'Session error.' });
        req.session.user = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          company_id: user.company_id
        };
        if (rememberMe) {
          req.session.cookie.maxAge = 7 * 24 * 60 * 60 * 1000;
        }
        return res.json({ success: true, user: req.session.user });
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'OTP verification failed.' });
    }
  },

  async resendOtp(req, res) {
    try {
      const userId = req.session.pendingOtpUserId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Session expired. Please log in again.' });
      }

      const lastRecord = db.prepare(`
        SELECT last_sent_at FROM otp_verifications
        WHERE user_id = ? AND purpose = 'login'
        ORDER BY id DESC LIMIT 1
      `).get(userId);

      if (lastRecord && Date.now() - new Date(lastRecord.last_sent_at + 'Z').getTime() < RESEND_COOLDOWN_MS) {
        return res.status(429).json({ success: false, error: 'Please wait 60 seconds before requesting another OTP.' });
      }

      const user = UserModel.findById(userId);
      await createAndSendOtp(user, 'login');
      return res.json({ success: true, message: 'A new verification code has been sent.' });
    } catch (err) {
      return res.status(503).json({ success: false, error: 'Unable to resend verification email.' });
    }
  },

  async forgotPassword(req, res) {
    try {
      const { email } = req.body || {};
      if (!email) {
        return res.status(400).json({ success: false, error: 'Email address is required.' });
      }
      const normalized = String(email).trim().toLowerCase();
      const user = UserModel.findByEmail(normalized);

      if (user && user.status === 'active') {
        try {
          await createAndSendOtp(user, 'password_reset');
          req.session.resetEmail = normalized;
        } catch (mailErr) {
          return res.status(503).json({ success: false, error: 'Unable to send reset email. Please try again later.' });
        }
      }

      return res.json({
        success: true,
        message: 'If an account with that email exists, a verification code has been sent.'
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Request failed.' });
    }
  },

  async verifyResetOtp(req, res) {
    try {
      const { email, otp } = req.body || {};
      const targetEmail = String(email || req.session.resetEmail || '').trim().toLowerCase();
      if (!targetEmail || !otp || !/^\d{6}$/.test(String(otp).trim())) {
        return res.status(400).json({ success: false, error: 'Valid email and 6-digit OTP are required.' });
      }

      const user = UserModel.findByEmail(targetEmail);
      if (!user) {
        return res.status(400).json({ success: false, error: 'Invalid or expired OTP.' });
      }

      const record = db.prepare(`
        SELECT * FROM otp_verifications
        WHERE user_id = ? AND purpose = 'password_reset' AND verified_at IS NULL
        ORDER BY id DESC LIMIT 1
      `).get(user.id);

      if (!record || new Date(record.expires_at).getTime() < Date.now() || record.attempts >= MAX_OTP_ATTEMPTS) {
        return res.status(400).json({ success: false, error: 'OTP is invalid, expired, or exceeded max attempts.' });
      }

      const isMatch = await bcrypt.compare(String(otp).trim(), record.otp_hash);
      if (!isMatch) {
        db.prepare('UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?').run(record.id);
        return res.status(400).json({ success: false, error: 'Invalid OTP.' });
      }

      db.prepare('UPDATE otp_verifications SET verified_at = CURRENT_TIMESTAMP WHERE id = ?').run(record.id);
      req.session.resetVerifiedUserId = user.id;
      return res.json({ success: true, message: 'OTP verified. You may now reset your password.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'OTP verification failed.' });
    }
  },

  async resetPassword(req, res) {
    try {
      const userId = req.session.resetVerifiedUserId;
      if (!userId) {
        return res.status(401).json({ success: false, error: 'Please verify your reset OTP first.' });
      }

      const { newPassword } = req.body || {};
      const strengthError = validatePasswordStrength(newPassword);
      if (strengthError) {
        return res.status(400).json({ success: false, error: strengthError });
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(passwordHash, userId);

      req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.json({ success: true, message: 'Password reset successful. Please log in.' });
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: 'Password reset failed.' });
    }
  },

  logout(req, res) {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ success: true, message: 'Logged out successfully.' });
    });
  },

  me(req, res) {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ success: false, error: 'Not authenticated.' });
    }
    return res.json({ success: true, user: req.session.user });
  }
};

module.exports = AuthController;
