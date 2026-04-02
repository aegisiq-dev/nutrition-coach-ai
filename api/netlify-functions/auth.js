// ===========================================
// AUTH NETLIFY FUNCTION
// Handles: login, register, forgot-password, reset-password, create-user
// ===========================================

const bcrypt = require('bcryptjs');
const { query } = require('./utils/db');
const { generateToken, authMiddleware, requireRole } = require('./middleware/auth');
const {
  sendEmail,
  sendPasswordResetEmail,
  generateSecureToken,
  generateTempPassword,
  buildTempPasswordEmail,
} = require('./utils/email');


// JSON response helper with CORS headers
function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  };
}

// Email validation helper
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Get client IP from Netlify event
function getClientIpFromEvent(event) {
  return (
    event.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    event.headers['client-ip'] ||
    event.headers['x-real-ip'] ||
    'unknown'
  );
}

// Simple in-memory rate limiter
const rateLimitStore = new Map();

function checkRateLimit(key, maxAttempts, windowMs) {
  const now = Date.now();

  if (!rateLimitStore.has(key)) {
    rateLimitStore.set(key, []);
  }

  const attempts = rateLimitStore.get(key).filter(
    timestamp => now - timestamp < windowMs
  );

  if (attempts.length >= maxAttempts) {
    const retryAfterMs = windowMs - (now - attempts[0]);

    return {
      allowed: false,
      retryAfterMs,
    };
  }

  attempts.push(now);
  rateLimitStore.set(key, attempts);

  return {
    allowed: true,
    retryAfterMs: 0,
  };
}

function rateLimitResponse(retryAfterMs) {
  const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);

  return json(429, {
    success: false,
    error: `Too many requests. Please try again in ${retryAfterSeconds} seconds.`,
  }, {
    'Retry-After': String(retryAfterSeconds),
  });
}

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return json(200, {});
  }

  const params = event.queryStringParameters || {};
  const action = params.action;

  let body = {};
  if (event.body) {
    try {
      body = JSON.parse(event.body);
    } catch {
      return json(400, { success: false, error: 'Invalid JSON in request body' });
    }
  }

  console.log('AUTH:', { method: event.httpMethod, action });

  if (event.httpMethod !== 'POST') {
    return json(405, { success: false, error: 'Method not allowed' });
  }

  try {
    if (action === 'login') return await handleLogin(event, body);
    if (action === 'register') return await handleRegister(body);
    if (action === 'forgot-password') return await handleForgotPassword(event, body);
    if (action === 'reset-password') return await handleResetPassword(body);
    if (action === 'logout') return json(200, { success: true, message: 'Logged out' });
    if (action === 'create-user') return await handleCreateUser(event, body);

    return json(400, { success: false, error: 'Invalid action or method' });
  } catch (e) {
    console.error('AUTH ERROR:', e);
    return json(500, { success: false, error: 'Server error: ' + e.message });
  }
};

// ── Login ──
async function handleLogin(event, body) {
  const { email, password, rememberMe } = body;
  if (!email || !password) return json(400, { success: false, error: 'Email and password are required' });
  if (!isValidEmail(email)) return json(400, { success: false, error: 'Invalid email format' });
 // Rate limit by IP + email combo
  const clientIp = getClientIpFromEvent(event);
  const rateLimitKey = `login:${clientIp}:${email.toLowerCase()}`;
  const ipRateLimitKey = `login-ip:${clientIp}`;

  // Per-email: 5 attempts per 15 min; Per-IP: 20 attempts per 15 min
  const emailLimit = checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000);
  if (!emailLimit.allowed) return rateLimitResponse(emailLimit.retryAfterMs);

  const ipLimit = checkRateLimit(ipRateLimitKey, 20, 15 * 60 * 1000);
  if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterMs);

  const result = await query(`
    SELECT u.*, e.name as entity_name, e.is_active as entity_is_active
    FROM users u
    LEFT JOIN entities e ON u.entity_id = e.id
    WHERE u.email = $1 AND u.is_active = TRUE
  `, [email.toLowerCase()]);

  if (result.rows.length === 0) return json(401, { success: false, error: 'Invalid email or password' });

  const user = result.rows[0];
  if (user.entity_is_active === false) return json(403, { success: false, error: 'Entity is inactive' });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return json(401, { success: false, error: 'Invalid email or password' });

  // Token expiry: 7 days if rememberMe, else 30 minutes
  const expiresIn = rememberMe ? '7d' : '30m';
  const token = generateToken(user, expiresIn);

  // Audit log: successful login
  try {
    await logAudit({
      user_id: user.id,
      user_email: user.email,
      user_role: user.role,
      entity_id: user.entity_id,
      action: 'LOGIN',
      resource_type: 'SESSION',
      resource_id: user.id,
      details: { rememberMe: !!rememberMe },
      ip_address: clientIp,
    });
  } catch (_) { /* never block login for audit failure */ }

  return json(200, {
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      entity_id: user.entity_id,
      entity_name: user.entity_name,
    },
  });
}

// ── Register (temp password emailed via Resend) ──
async function handleRegister(body) {
  const { email, full_name } = body;

  if (!email || !full_name) return json(400, { success: false, error: 'email and full_name are required' });
  if (!isValidEmail(email)) return json(400, { success: false, error: 'Invalid email format' });

  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length) return json(409, { success: false, error: 'User already exists' });

  const defaultEntityId = process.env.DEFAULT_ENTITY_ID;

  if (!defaultEntityId) return json(500, { success: false, error: 'DEFAULT_ENTITY_ID is not set' });
   

  const ent = await query('SELECT id, is_active FROM entities WHERE id = $1', [defaultEntityId]);
  if (!ent.rows.length) return json(500, { success: false, error: 'Default entity not found' });
  if (ent.rows[0].is_active === false) return json(403, { success: false, error: 'Default entity is inactive' });

  // Generate temporary password and hash it
  const tempPassword = generateTempPassword();
  const hashed = await bcrypt.hash(tempPassword, 10);

  const result = await query(`
    INSERT INTO users (entity_id, email, password_hash, full_name, role, is_active)
    VALUES ($1, $2, $3, $4, $5, TRUE)
    RETURNING id, email, full_name, role, entity_id
  `, [defaultEntityId, email.toLowerCase(), hashed, full_name, 'VIEWER']);

  // Send temp password email via Resend
  try {
    const emailContent = buildTempPasswordEmail(full_name, tempPassword);
    await sendEmail({ to: email.toLowerCase(), ...emailContent });
  } catch (emailErr) {
    console.error('Failed to send welcome email:', emailErr);

    return json(201, {
      success: true,
      message: 'Account created but email could not be sent. Contact support for your password.',
      user: result.rows[0],
    });
  }

  return json(201, {
    success: true,
    message: 'Account created! A temporary password has been sent to your email.',
    user: result.rows[0],
  });
}

// ── Forgot Password (sends reset link with token via Resend) ──
async function handleForgotPassword(event, body) {
  const { email } = body;
  if (!email) return json(400, { success: false, error: 'Email is required' });
  if (!isValidEmail(email)) return json(400, { success: false, error: 'Invalid email format' });

  // Always return success to prevent email enumeration
  const genericMessage = 'If an account exists with that email, a password reset link has been sent.';

  // Rate limit forgot-password by IP
  const clientIp = getClientIpFromEvent(event);
  const limitKey = `forgot:${clientIp}`;
  const limit = checkRateLimit(limitKey, 5, 15 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs);

  const result = await query(`
    SELECT id, email, full_name FROM users WHERE email = $1 AND is_active = TRUE
  `, [email.toLowerCase()]);

  if (result.rows.length === 0) {
    return json(200, { success: true, message: genericMessage });
  }

  const user = result.rows[0];

  // Audit log: password reset
  try {
    await logAudit({
      user_id: user.id,
      user_email: user.email,
      user_role: user.role,
      entity_id: user.entity_id,
      action: 'PASSWORD_RESET',
      resource_type: 'USER',
      resource_id: user.id,
      details: { method: 'forgot-password' },
      ip_address: clientIp,
    });
  } catch (_) { /* never block for audit failure */ }

  // Generate secure reset token (64 hex chars)
  const resetToken = generateSecureToken();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

  // Invalidate any existing unused tokens for this user
  await query(
    'UPDATE password_reset_tokens SET used = TRUE WHERE user_id = $1 AND used = FALSE',
    [user.id]
  );

  // Store the new reset token
  await query(`
    INSERT INTO password_reset_tokens (user_id, token, expires_at)
    VALUES ($1, $2, $3)
  `, [user.id, resetToken, expiresAt.toISOString()]);

  // Send reset email via Resend
  try {
    await sendPasswordResetEmail(user.email, user.full_name, resetToken);

  } catch (emailErr) {
    console.error('Failed to send reset email:', emailErr);
    return json(500, { success: false, error: 'Failed to send reset email. Please try again.' });
  }

  return json(200, { success: true, message: genericMessage });
}

// ── Reset Password (validate token, set new password) ──
async function handleResetPassword(body) {
  const { token, newPassword } = body;
  if (!token || !newPassword) {
    return json(400, { success: false, error: 'Token and new password are required' });
  }

  if (newPassword.length < 8) {
    return json(400, { success: false, error: 'Password must be at least 8 characters' });
  }

  // Look up the token
  const tokenResult = await query(`
    SELECT prt.*, u.email, u.full_name
    FROM password_reset_tokens prt
    JOIN users u ON prt.user_id = u.id
    WHERE prt.token = $1 AND prt.used = FALSE
  `, [token]);

  if (tokenResult.rows.length === 0) {
    return json(400, { success: false, error: 'Invalid or already used reset token' });
  }

  const resetRecord = tokenResult.rows[0];

  // Check expiry
  if (new Date(resetRecord.expires_at) < new Date()) {
    return json(400, { success: false, error: 'Reset token has expired. Please request a new one.' });
  }

  // Hash the new password
  const hashed = await bcrypt.hash(newPassword, 10);

  // Update user password
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hashed, resetRecord.user_id]);

  // Mark token as used
  await query('UPDATE password_reset_tokens SET used = TRUE WHERE id = $1', [resetRecord.id]);

  return json(200, { success: true, message: 'Password has been reset successfully. You can now log in.' });
}

// ── Admin-only user creation ──
async function handleCreateUser(event, body) {
  const auth = await authMiddleware(event);
  if (auth.statusCode) return auth;

  const { user, headers } = auth;

  const allowed = requireRole(['SUPER_ADMIN', 'ADMIN'])(user);
  if (!allowed) return json(403, { success: false, error: 'Forbidden: Insufficient permissions' }, headers);

  const { email, password, full_name, role, entity_id } = body;

  if (!email || !password || !full_name || !role) {
    return json(400, { success: false, error: 'email, password, full_name, role are required' }, headers);
  }

  if (!isValidEmail(email)) {
    return json(400, { success: false, error: 'Invalid email format' }, headers);
  }

  const validRoles = ['SUPER_ADMIN', 'ENTITY_ADMIN', 'MANAGER', 'VIEWER'];
  if (!validRoles.includes(role)) {
    return json(400, { success: false, error: 'Invalid role' }, headers);
  }

  let targetEntityId = entity_id;

  if (user.role !== 'SUPER_ADMIN') {
    targetEntityId = user.entity_id;

  } else if (!targetEntityId) {
    return json(400, { success: false, error: 'entity_id is required for SUPER_ADMIN' }, headers);
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length) return json(409, { success: false, error: 'User already exists' }, headers);

  const hashed = await bcrypt.hash(password, 10);

  const result = await query(`
    INSERT INTO users (entity_id, email, password_hash, full_name, role, is_active, created_by)
    VALUES ($1, $2, $3, $4, $5, TRUE, $6)
    RETURNING id, email, full_name, role, entity_id, is_active
  `, [targetEntityId, email.toLowerCase(), hashed, full_name, role, user.id]);

  return json(201, { success: true, user: result.rows[0] }, headers);
}
