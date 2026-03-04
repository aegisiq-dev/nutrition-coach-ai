/**
 * Billing API – Netlify Function
 * Handles Stripe checkout, portal, subscription queries, and seat usage.
 * Uses env-based Stripe Price IDs (no on-the-fly price creation).
 */

require('dotenv').config();
const { query } = require('./utils/db');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const SITE_URL = process.env.SITE_URL || process.env.URL || 'https://aegisiqstockledger.com';

// Plan metadata (for seat limits & labels only – prices live in Stripe)
const PLANS = {
  starter:      { name: 'Starter',      seats: 10,  entities: 1 },
  professional: { name: 'Professional', seats: 100, entities: 1 },
  corporate:    { name: 'Corporate',    seats: 9999, entities: 9999 }
};

// Map plan+period to env-var names for Stripe Price IDs
const PRICE_ENV_MAP = {
  starter_monthly:      'STRIPE_PRICE_STARTER_MONTHLY',
  starter_annual:       'STRIPE_PRICE_STARTER_ANNUAL',
  professional_monthly: 'STRIPE_PRICE_PRO_MONTHLY',
  professional_annual:  'STRIPE_PRICE_PRO_ANNUAL',
  corporate_monthly:    'STRIPE_PRICE_CORP_MONTHLY',
  corporate_annual:     'STRIPE_PRICE_CORP_ANNUAL',
};

let stripe = null;
function getStripe() {
  if (!stripe) {
    if (!STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY is not configured');
    stripe = require('stripe')(STRIPE_SECRET_KEY);
  }
  return stripe;
}

// Inline auth
const jwt = require('jsonwebtoken');
function verifyToken(headers) {
  const auth = headers.authorization || headers.Authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
  } catch { return null; }
}

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  const action = event.queryStringParameters?.action;

  try {
    // Webhook doesn't need auth
    if (action === 'webhook') return await handleWebhook(event, headers);

    // All other actions need auth
    const user = verifyToken(event.headers);
    if (!user) return { statusCode: 401, headers, body: JSON.stringify({ success: false, error: 'Unauthorized' }) };

    switch (action) {
      case 'create-checkout': return await handleCreateCheckout(event, user, headers);
      case 'portal':          return await handlePortal(user, headers);
      case 'subscription':    return await handleGetSubscription(user, headers);
      case 'seat-usage':      return await handleSeatUsage(user, headers);
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ success: false, error: 'Invalid action' }) };
    }
  } catch (error) {
    console.error('Billing function error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ success: false, error: error.message }) };
  }
};

// ─── Checkout ────────────────────────────────────────────────────────────────

async function handleCreateCheckout(event, user, headers) {
  const s = getStripe();
  const body = JSON.parse(event.body || '{}');
  const { plan, period } = body;

  const planConfig = PLANS[plan];
  if (!planConfig) throw new Error('Invalid plan. Must be starter, professional, or corporate.');

  // Resolve Stripe Price ID from env vars
  const envKey = PRICE_ENV_MAP[`${plan}_${period || 'monthly'}`];
  const priceId = envKey ? process.env[envKey] : null;
  if (!priceId) throw new Error(`Stripe price not configured for ${plan}/${period}. Set ${envKey} in environment.`);

  // Resolve entity_id from token
  const entityId = user.entityId || user.entity_id;
  const userId = user.userId || user.id;

  // Find or create Stripe customer
  let stripeCustomerId = null;
  const userResult = await query('SELECT stripe_customer_id FROM users WHERE id = $1', [userId]);
  if (userResult.rows.length > 0 && userResult.rows[0].stripe_customer_id) {
    stripeCustomerId = userResult.rows[0].stripe_customer_id;
  } else {
    const customer = await s.customers.create({
      email: user.email,
      metadata: { user_id: String(userId), entity_id: String(entityId) }
    });
    stripeCustomerId = customer.id;
    try {
      await query('UPDATE users SET stripe_customer_id = $1 WHERE id = $2', [stripeCustomerId, userId]);
    } catch (e) {
      console.warn('Could not save stripe_customer_id:', e.message);
    }
  }

  const session = await s.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${SITE_URL}/app.html?subscription=success`,
    cancel_url: `${SITE_URL}/pricing.html?subscription=cancelled`,
    subscription_data: {
      metadata: {
        plan,
        period: period || 'monthly',
        entity_id: String(entityId),
        user_id: String(userId),
        seat_limit: String(planConfig.seats)
      }
    },
    metadata: { plan, entity_id: String(entityId) }
  });

  return {
    statusCode: 200, headers,
    body: JSON.stringify({ success: true, url: session.url, session_id: session.id })
  };
}

// ─── Billing Portal ──────────────────────────────────────────────────────────

async function handlePortal(user, headers) {
  const s = getStripe();
  const userId = user.userId || user.id;
  const userResult = await query('SELECT stripe_customer_id FROM users WHERE id = $1', [userId]);
  const customerId = userResult.rows[0]?.stripe_customer_id;
  if (!customerId) throw new Error('No subscription found. Please subscribe first.');

  const portalSession = await s.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${SITE_URL}/admin.html`
  });

  return { statusCode: 200, headers, body: JSON.stringify({ success: true, url: portalSession.url }) };
}

// ─── Get Subscription ────────────────────────────────────────────────────────

async function handleGetSubscription(user, headers) {
  const entityId = user.entityId || user.entity_id;

  // Check entity billing columns first
  try {
    const entResult = await query(
      `SELECT subscription_plan, subscription_status, stripe_subscription_id, subscription_current_period_end
       FROM entities WHERE id = $1`, [entityId]
    );
    if (entResult.rows.length > 0 && entResult.rows[0].subscription_status === 'active') {
      const ent = entResult.rows[0];
      const planKey = ent.subscription_plan;
      const seatLimit = PLANS[planKey]?.seats || 10;
      return { statusCode: 200, headers, body: JSON.stringify({
        success: true,
        subscription: {
          plan: planKey,
          seat_limit: seatLimit,
          status: ent.subscription_status,
          current_period_end: ent.subscription_current_period_end,
          stripe_subscription_id: ent.stripe_subscription_id
        }
      })};
    }
  } catch (e) {
    console.warn('Entity subscription query failed:', e.message);
  }

  // Fallback: entity_subscriptions table
  try {
    const subResult = await query(
      `SELECT stripe_subscription_id, plan_name, seat_limit, status, current_period_end
       FROM entity_subscriptions WHERE entity_id = $1 AND status IN ('active', 'trialing')
       ORDER BY created_at DESC LIMIT 1`, [entityId]
    );
    if (subResult.rows.length > 0) {
      const sub = subResult.rows[0];
      return { statusCode: 200, headers, body: JSON.stringify({
        success: true,
        subscription: {
          plan: sub.plan_name,
          seat_limit: sub.seat_limit,
          status: sub.status,
          current_period_end: sub.current_period_end,
          stripe_subscription_id: sub.stripe_subscription_id
        }
      })};
    }
  } catch (e) {
    console.warn('entity_subscriptions query failed:', e.message);
  }

  return { statusCode: 200, headers, body: JSON.stringify({ success: true, subscription: null }) };
}

// ─── Seat Usage ──────────────────────────────────────────────────────────────

async function handleSeatUsage(user, headers) {
  const entityId = user.entityId || user.entity_id;
  const userId = user.userId || user.id;

  const countResult = await query(
    'SELECT COUNT(*) as seat_count FROM users WHERE entity_id = $1 AND is_active = true', [entityId]
  );
  const seatsUsed = parseInt(countResult.rows[0]?.seat_count || '0');

  let plan = null, seatLimit = 10, status = 'none';

  // Check entities table
  try {
    const entResult = await query(
      'SELECT subscription_plan, subscription_status FROM entities WHERE id = $1', [entityId]
    );
    if (entResult.rows.length > 0 && entResult.rows[0].subscription_plan) {
      plan = entResult.rows[0].subscription_plan;
      seatLimit = PLANS[plan]?.seats || 10;
      status = entResult.rows[0].subscription_status || 'none';
    }
  } catch (e) {
    console.warn('Entity billing query failed:', e.message);
  }

  const planLabel = plan ? (PLANS[plan]?.name || plan.charAt(0).toUpperCase() + plan.slice(1)) : 'No Plan';

  return {
    statusCode: 200, headers,
    body: JSON.stringify({
      success: true,
      seat_usage: {
        plan, plan_label: planLabel,
        seats_used: seatsUsed,
        seat_limit: seatLimit,
        status
      }
    })
  };
}

// ─── Webhook ─────────────────────────────────────────────────────────────────

async function handleWebhook(event, headers) {
  const s = getStripe();
  const sig = event.headers['stripe-signature'];
  const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

  let stripeEvent;
  try {
    if (STRIPE_WEBHOOK_SECRET) {
      stripeEvent = s.webhooks.constructEvent(event.body, sig, STRIPE_WEBHOOK_SECRET);
    } else {
      stripeEvent = JSON.parse(event.body);
    }
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Webhook verification failed' }) };
  }

  switch (stripeEvent.type) {
    case 'checkout.session.completed': {
      const session = stripeEvent.data.object;
      if (session.mode === 'subscription') {
        await onCheckoutCompleted(session);
      }
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      await onSubscriptionChanged(stripeEvent.data.object);
      break;
    }
    case 'invoice.payment_failed': {
      await onPaymentFailed(stripeEvent.data.object);
      break;
    }
  }

  return { statusCode: 200, headers, body: JSON.stringify({ received: true }) };
}

async function onCheckoutCompleted(session) {
  const plan = session.metadata?.plan || 'starter';
  const entityId = session.metadata?.entity_id;
  const seatLimit = parseInt(session.metadata?.seat_limit || PLANS[plan]?.seats || 10);
  const subscriptionId = session.subscription;

  if (!entityId) { console.warn('No entity_id in session metadata'); return; }

  try {
    // Update entities table directly
    await query(`
      UPDATE entities
      SET stripe_customer_id = $1,
          stripe_subscription_id = $2,
          subscription_status = 'active',
          subscription_plan = $3,
          subscription_current_period_end = NULL
      WHERE id = $4
    `, [session.customer, subscriptionId, plan, entityId]);

    // Also save to entity_subscriptions for history
    try {
      await query(`
        UPDATE entity_subscriptions SET status = 'replaced', updated_at = NOW()
        WHERE entity_id = $1 AND status IN ('active', 'trialing')`, [entityId]);

      await query(`
        INSERT INTO entity_subscriptions (entity_id, stripe_subscription_id, stripe_customer_id, plan_name, seat_limit, status)
        VALUES ($1, $2, $3, $4, $5, 'active')`,
        [entityId, subscriptionId, session.customer, plan, seatLimit]);
    } catch (e) {
      console.warn('entity_subscriptions save failed (table may not exist):', e.message);
    }

    console.log(`✅ Subscription activated: entity=${entityId} plan=${plan} seats=${seatLimit}`);
  } catch (e) {
    console.error('Error saving subscription:', e.message);
  }
}

async function onSubscriptionChanged(sub) {
  try {
    await query(`
      UPDATE entities
      SET subscription_status = $1,
          subscription_current_period_end = to_timestamp($2)
      WHERE stripe_subscription_id = $3
    `, [sub.status, sub.current_period_end, sub.id]);

    // Also update entity_subscriptions
    try {
      await query(`
        UPDATE entity_subscriptions
        SET status = $1, current_period_end = to_timestamp($2), updated_at = NOW()
        WHERE stripe_subscription_id = $3
      `, [sub.status, sub.current_period_end, sub.id]);
    } catch (e) { /* table may not exist */ }

    console.log(`✅ Subscription ${sub.id} → ${sub.status}`);
  } catch (e) {
    console.error('Error updating subscription:', e.message);
  }
}

async function onPaymentFailed(invoice) {
  const subId = invoice.subscription;
  if (!subId) return;
  try {
    await query(`
      UPDATE entities SET subscription_status = 'past_due'
      WHERE stripe_subscription_id = $1
    `, [subId]);
    console.log(`⚠️ Payment failed for subscription ${subId}`);
  } catch (e) {
    console.error('Error handling payment failure:', e.message);
  }
}
