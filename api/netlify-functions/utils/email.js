// ===========================================
// RESEND EMAIL UTILITY
// ===========================================

const { Resend } = require('resend');
const { buildPasswordResetEmail, buildWelcomeSubscriptionEmail, buildUnsubscribeConfirmationEmail, buildTempPasswordEmail, buildForgotPasswordEmail, buildGenericNotificationEmail } = require('./emailTemplates');

// Initialize Resend client
function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not set in environment variables');
  }
  return new Resend(apiKey);
}

// Get the sender email from env
function getFromEmail() {
  return process.env.EMAIL_FROM || 'sales@aegisiqstockledger.com';
}

// Get the app URL from env
function getAppUrl() {
  return process.env.APP_URL || 'http://localhost:8888';
}

/**
 * Send an email via Resend
 * @param {Object} options - { to, subject, htmlBody, textBody }
 * @returns {Promise<Object>} Resend API response
 */
async function sendEmail({ to, subject, htmlBody, textBody }) {
  const resend = getResendClient();
  const from = getFromEmail();

  try {
    const { data, error } = await resend.emails.send({
      from,
      to: [to],
      subject,
      html: htmlBody,
      text: textBody || subject,
    });

    if (error) {
      console.error('Resend error:', error);
      throw new Error('Failed to send email: ' + (error.message || JSON.stringify(error)));
    }

    console.log('Email sent successfully:', data?.id);
    return data;
  } catch (err) {
    console.error('Email send error:', err);
    throw err;
  }
}

/**
 * Send a password reset email with a secure token link
 * @param {string} to - Recipient email
 * @param {string} fullName - User's full name
 * @param {string} resetToken - Secure reset token
 * @returns {Promise<Object>}
 */
async function sendPasswordResetEmail(to, fullName, resetToken) {
  const appUrl = getAppUrl();
  const resetLink = `${appUrl}/reset-password.html?token=${resetToken}`;
  const { subject, htmlBody, textBody } = buildPasswordResetEmail(fullName, resetLink, appUrl);
  return sendEmail({ to, subject, htmlBody, textBody });
}

/**
 * Send a welcome email after newsletter subscription
 * @param {string} to - Subscriber email
 * @param {string} unsubscribeToken - Token for unsubscribing
 * @returns {Promise<Object>}
 */
async function sendWelcomeSubscriptionEmail(to, unsubscribeToken) {
  const appUrl = getAppUrl();
  const unsubscribeLink = `${appUrl}/unsubscribe.html?token=${unsubscribeToken}`;
  const { subject, htmlBody, textBody } = buildWelcomeSubscriptionEmail(to, unsubscribeLink, appUrl);
	
  return sendEmail({ to, subject, htmlBody, textBody });
}

/**
 * Send an unsubscribe confirmation email
 * @param {string} to - Subscriber email
 * @returns {Promise<Object>}
 */
async function sendUnsubscribeConfirmationEmail(to) {
  const appUrl = getAppUrl();
  const { subject, htmlBody, textBody } = buildUnsubscribeConfirmationEmail(to, appUrl);
  return sendEmail({ to, subject, htmlBody, textBody });
}

/**
 * Send a generic notification email
 * @param {string} to - Recipient email
 * @param {string} title - Email title/heading
 * @param {string} message - Email body message
 * @param {string} [ctaText] - Optional CTA button text
 * @param {string} [ctaLink] - Optional CTA button link
 * @returns {Promise<Object>}
 */
async function sendGenericNotificationEmail(to, title, message, ctaText, ctaLink) {
  const appUrl = getAppUrl();
  const { subject, htmlBody, textBody } = buildGenericNotificationEmail(title, message, ctaText, ctaLink, appUrl);
  return sendEmail({ to, subject, htmlBody, textBody });
}

/**
 * Generate a cryptographically secure random token
 * @param {number} length - Token length in bytes (default 32)
 * @returns {string} Hex-encoded token
 */
function generateSecureToken(length = 32) {
  const crypto = require('crypto');
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Generate a temporary password
 * @param {number} length - Password length (default 12)
 * @returns {string}
 */
function generateTempPassword(length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendWelcomeSubscriptionEmail,
  sendUnsubscribeConfirmationEmail,
  sendGenericNotificationEmail,
  generateSecureToken,
  generateTempPassword,
  buildTempPasswordEmail,
  buildForgotPasswordEmail,
  getAppUrl,
};
