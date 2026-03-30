// ===========================================
// NEWSLETTER NETLIFY FUNCTION
// Handles: subscribe, unsubscribe, status
// ===========================================

const { query } = require('./utils/db');
const {
  sendWelcomeSubscriptionEmail,
  sendUnsubscribeConfirmationEmail,
  generateSecureToken,
} = require('./utils/email');

// JSON response helper with CORS headers
function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    },
    body: JSON.stringify(body),
  };
}

// Email validation
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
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
      return json(400, { success: false, error: 'Invalid JSON' });
    }
  }

  console.log('NEWSLETTER:', { method: event.httpMethod, action });

  try {
    // GET endpoints
    if (event.httpMethod === 'GET') {
      if (action === 'unsubscribe') return await handleUnsubscribeViaLink(params);
      return json(400, { success: false, error: 'Invalid action' });
    }

    // POST endpoints
    if (event.httpMethod === 'POST') {
      if (action === 'subscribe') return await handleSubscribe(body);
      if (action === 'unsubscribe') return await handleUnsubscribe(body);
      return json(400, { success: false, error: 'Invalid action' });
    }

    return json(405, { success: false, error: 'Method not allowed' });
  } catch (e) {
    console.error('NEWSLETTER ERROR:', e);
    return json(500, { success: false, error: 'Server error: ' + e.message });
  }
};

// ── Subscribe ──
async function handleSubscribe(body) {
  const { email } = body;
  if (!email) return json(400, { success: false, error: 'Email is required' });
  if (!isValidEmail(email)) return json(400, { success: false, error: 'Invalid email format' });

  const normalizedEmail = email.toLowerCase().trim();

  // Check for existing subscription
  const existing = await query(
    'SELECT id, is_active FROM newsletter_subscribers WHERE email = $1',
    [normalizedEmail]
  );

  if (existing.rows.length > 0) {
    const subscriber = existing.rows[0];

    if (subscriber.is_active) {
      return json(409, { success: false, error: 'You are already subscribed!' });
    }

    // Re-activate previously unsubscribed user
    const newToken = generateSecureToken();
    await query(
      'UPDATE newsletter_subscribers SET is_active = TRUE, unsubscribe_token = $1 WHERE id = $2',
      [newToken, subscriber.id]
    );

    // Send welcome email
    try {
      await sendWelcomeSubscriptionEmail(normalizedEmail, newToken);
    } catch (emailErr) {
      console.error('Failed to send welcome email:', emailErr);
    }

    return json(200, { success: true, message: 'Welcome back! You have been re-subscribed.' });
  }

  // New subscription
  const unsubscribeToken = generateSecureToken();

  await query(`
    INSERT INTO newsletter_subscribers (email, unsubscribe_token, is_active)
    VALUES ($1, $2, TRUE)
  `, [normalizedEmail, unsubscribeToken]);

  // Send welcome email
  try {
    await sendWelcomeSubscriptionEmail(normalizedEmail, unsubscribeToken);
  } catch (emailErr) {
    console.error('Failed to send welcome email:', emailErr);
  }

  return json(201, { success: true, message: 'Successfully subscribed! Check your email for confirmation.' });
}

// ── Unsubscribe (via POST) ──
async function handleUnsubscribe(body) {
  const { token } = body;
  if (!token) return json(400, { success: false, error: 'Unsubscribe token is required' });

  return await processUnsubscribe(token);
}

// ── Unsubscribe (via GET link from email) ──
async function handleUnsubscribeViaLink(params) {
  const { token } = params;
  if (!token) return json(400, { success: false, error: 'Unsubscribe token is required' });

  return await processUnsubscribe(token);
}

// ── Shared unsubscribe logic ──
async function processUnsubscribe(token) {
  const result = await query(
    'SELECT id, email, is_active FROM newsletter_subscribers WHERE unsubscribe_token = $1',
    [token]
  );

  if (result.rows.length === 0) {
    return json(404, { success: false, error: 'Invalid unsubscribe token' });
  }

  const subscriber = result.rows[0];

  if (!subscriber.is_active) {
    return json(200, { success: true, message: 'You are already unsubscribed.' });
  }

  // Deactivate subscription
  await query(
    'UPDATE newsletter_subscribers SET is_active = FALSE WHERE id = $1',
    [subscriber.id]
  );

  // Send confirmation email
  try {
    await sendUnsubscribeConfirmationEmail(subscriber.email);
  } catch (emailErr) {
    console.error('Failed to send unsubscribe confirmation:', emailErr);
  }

  return json(200, { success: true, message: 'You have been successfully unsubscribed.' });
}
