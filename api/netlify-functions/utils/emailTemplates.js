// ===========================================
// EMAIL TEMPLATES - AegisIQ Branded
// ===========================================

// Shared email wrapper with AegisIQ branding
function emailWrapper(content, appUrl) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AegisIQ</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: 'Inter', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f7;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #c9a84c; letter-spacing: 1px;">AegisIQ</h1>
              <p style="margin: 6px 0 0; font-size: 13px; color: #8b8fa3; letter-spacing: 0.5px;">Stock Ledger Platform</p>
            </td>
          </tr>
          
          <!-- Body Content -->
          <tr>
            <td style="padding: 40px;">
              ${content}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8f9fa; padding: 24px 40px; border-top: 1px solid #e9ecef;">
              <p style="margin: 0 0 8px; font-size: 12px; color: #868e96; text-align: center;">
                This is an automated message from AegisIQ. Please do not reply directly.
              </p>
              <p style="margin: 0; font-size: 12px; color: #868e96; text-align: center;">
                Need help? Contact us at <a href="mailto:support@aegisiq.com" style="color: #c9a84c; text-decoration: none;">support@aegisiq.com</a>
              </p>
              <p style="margin: 8px 0 0; font-size: 11px; color: #adb5bd; text-align: center;">
                &copy; ${new Date().getFullYear()} AegisIQ. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// CTA Button component
function ctaButton(text, link) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 28px auto;">
      <tr>
        <td style="background: linear-gradient(135deg, #c9a84c, #d4b96a); border-radius: 8px;">
          <a href="${link}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 16px; font-weight: 600; color: #1a1a2e; text-decoration: none; letter-spacing: 0.3px;">
            ${text}
          </a>
        </td>
      </tr>
    </table>`;
}

// ── Password Reset Email (with token link) ──
function buildPasswordResetEmail(fullName, resetLink, appUrl) {
  const content = `
    <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 700; color: #1a1a2e;">Password Reset Request</h2>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      Hi ${fullName},
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      We received a request to reset your password. Click the button below to set a new password:
    </p>
    ${ctaButton('Reset Your Password', resetLink)}
    <p style="margin: 0 0 8px; font-size: 13px; color: #868e96; line-height: 1.5;">
      This link will expire in <strong>1 hour</strong>. If you didn't request a password reset, you can safely ignore this email.
    </p>
    <p style="margin: 0; font-size: 13px; color: #868e96; line-height: 1.5;">
      If the button doesn't work, copy and paste this URL into your browser:
    </p>
    <p style="margin: 8px 0 0; font-size: 12px; color: #adb5bd; word-break: break-all;">
      ${resetLink}
    </p>`;

  return {
    subject: 'AegisIQ – Reset Your Password',
    htmlBody: emailWrapper(content, appUrl),
    textBody: `Hi ${fullName}, reset your password using this link: ${resetLink} (expires in 1 hour).`,
  };
}

// ── Temp Password Email (for registration) ──
function buildTempPasswordEmail(fullName, tempPassword) {
  const content = `
    <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 700; color: #1a1a2e;">Welcome, ${fullName}!</h2>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      Your AegisIQ account has been created successfully. Here is your temporary password:
    </p>
    <div style="background: #f8f9fa; border: 2px solid #c9a84c; border-radius: 8px; padding: 20px; text-align: center; margin: 24px 0;">
      <span style="font-size: 24px; font-weight: 700; color: #c9a84c; letter-spacing: 3px; font-family: monospace;">${tempPassword}</span>
    </div>
    <p style="margin: 0 0 8px; font-size: 15px; color: #495057; line-height: 1.6;">
      Please log in with this temporary password and change it as soon as possible for security.
    </p>`;

  return {
    subject: 'Welcome to AegisIQ – Your Temporary Password',
    htmlBody: emailWrapper(content, ''),
    textBody: `Welcome ${fullName}! Your temporary password is: ${tempPassword}. Please change it after logging in.`,
  };
}

// ── Forgot Password (temp password fallback) ──
function buildForgotPasswordEmail(fullName, tempPassword) {
  const content = `
    <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 700; color: #1a1a2e;">Password Reset</h2>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      Hi ${fullName}, we received a password reset request. Here is your new temporary password:
    </p>
    <div style="background: #f8f9fa; border: 2px solid #c9a84c; border-radius: 8px; padding: 20px; text-align: center; margin: 24px 0;">
      <span style="font-size: 24px; font-weight: 700; color: #c9a84c; letter-spacing: 3px; font-family: monospace;">${tempPassword}</span>
    </div>
    <p style="margin: 0; font-size: 15px; color: #495057; line-height: 1.6;">
      Please log in with this password and change it immediately. If you did not request this, contact support.
    </p>`;

  return {
    subject: 'AegisIQ – Password Reset',
    htmlBody: emailWrapper(content, ''),
    textBody: `Hi ${fullName}, your new temporary password is: ${tempPassword}. Please change it after logging in.`,
  };
}

// ── Welcome Subscription Email ──
function buildWelcomeSubscriptionEmail(email, unsubscribeLink, appUrl) {
  const content = `
    <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 700; color: #1a1a2e;">Welcome to AegisIQ Newsletter! 🎉</h2>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      Thank you for subscribing to the AegisIQ newsletter. You'll receive updates on:
    </p>
    <ul style="margin: 0 0 16px; padding-left: 20px; font-size: 15px; color: #495057; line-height: 1.8;">
      <li>New features and product updates</li>
      <li>Industry insights on cap table management</li>
      <li>Best practices for equity administration</li>
      <li>Exclusive tips and guides</li>
    </ul>
    ${ctaButton('Visit AegisIQ', appUrl)}
    <p style="margin: 0; font-size: 12px; color: #adb5bd; text-align: center;">
      Don't want to receive these emails? <a href="${unsubscribeLink}" style="color: #c9a84c; text-decoration: underline;">Unsubscribe</a>
    </p>`;

  return {
    subject: 'Welcome to the AegisIQ Newsletter!',
    htmlBody: emailWrapper(content, appUrl),
    textBody: `Welcome to the AegisIQ newsletter! You'll receive product updates and industry insights. Unsubscribe: ${unsubscribeLink}`,
  };
}

// ── Unsubscribe Confirmation Email ──
function buildUnsubscribeConfirmationEmail(email, appUrl) {
  const content = `
    <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 700; color: #1a1a2e;">You've Been Unsubscribed</h2>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      You have been successfully unsubscribed from the AegisIQ newsletter. You will no longer receive our updates.
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      If this was a mistake, you can always re-subscribe on our website.
    </p>
    ${ctaButton('Visit AegisIQ', appUrl)}
    <p style="margin: 0; font-size: 13px; color: #868e96; text-align: center;">
      We're sorry to see you go. If you have feedback, please let us know at <a href="mailto:support@aegisiq.com" style="color: #c9a84c;">support@aegisiq.com</a>
    </p>`;

  return {
    subject: 'AegisIQ – You\'ve Been Unsubscribed',
    htmlBody: emailWrapper(content, appUrl),
    textBody: `You have been unsubscribed from the AegisIQ newsletter. Visit ${appUrl} to re-subscribe.`,
  };
}

// ── Generic Notification Email ──
function buildGenericNotificationEmail(title, message, ctaText, ctaLink, appUrl) {
  let ctaHtml = '';
  if (ctaText && ctaLink) {
    ctaHtml = ctaButton(ctaText, ctaLink);
  }

  const content = `
    <h2 style="margin: 0 0 16px; font-size: 22px; font-weight: 700; color: #1a1a2e;">${title}</h2>
    <p style="margin: 0 0 16px; font-size: 15px; color: #495057; line-height: 1.6;">
      ${message}
    </p>
    ${ctaHtml}`;

  return {
    subject: `AegisIQ – ${title}`,
    htmlBody: emailWrapper(content, appUrl),
    textBody: `${title}: ${message}`,
  };
}

module.exports = {
  buildPasswordResetEmail,
  buildTempPasswordEmail,
  buildForgotPasswordEmail,
  buildWelcomeSubscriptionEmail,
  buildUnsubscribeConfirmationEmail,
  buildGenericNotificationEmail,
};
