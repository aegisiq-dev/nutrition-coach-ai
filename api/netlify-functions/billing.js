/**
 * Billing - Netlify Function
 * Handles Stripe checkout sessions, billing portal, and subscription queries.
 * Uses pre-created Stripe Price IDs from environment variables.
 */

require('dotenv').config();
const { query } = require('./utils/db');
const { authMiddleware, requireRole } = require('./middleware/auth');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const SITE_URL = process.env.SITE_URL || process.env.URL || 'https://aegisiqstockledger.com';

// Plan → Price ID mapping from env vars
const PRICE_MAP = {
  starter: {
    monthly: () => process.env.STRIPE_PRICE_STARTER_MONTHLY,
    annual:  () => process.env.STRIPE_PRICE_STARTER_ANNUAL,
    seats: 1,
    extraSeatPrice: null,
    label: 'Starter',
  },
  professional: {
    monthly: () => process.env.STRIPE_PRICE_PRO_MONTHLY,
    annual:  () => process.env.STRIPE_PRICE_PRO_ANNUAL,
    seats: 5,
    extraSeatPrice: 7,
    label: 'Professional',
  },
  corporate: {
    monthly: () => process.env.STRIPE_PRICE_CORP_MONTHLY,
    annual:  () => process.env.STRIPE_PRICE_CORP_ANNUAL,
    seats: 25,
    extraSeatPrice: 5,
    label: 'Corporate',
  },
};

let stripe = null;
function getStripe() {
  if (!stripe) {
    if (!STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY is not configured');
    stripe = require('stripe')(STRIPE_SECRET_KEY);
  }
  return stripe;
}

exports.handler = async (event) => {
  // Preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders(), body: '' };
  }

  const action = (event.queryStringParameters || {}).action;

  try {
    // All billing actions require auth
    const auth = await authMiddleware(event);
    if (auth.statusCode) return auth;
    const { user, headers } = auth;

    switch (action) {
      case 'create-checkout': return await handleCreateCheckout(event, user, headers);
      case 'upgrade-plan':    return await handleUpgradePlan(event, user, headers);
      case 'portal':          return await handlePortal(user, headers);
      case 'subscription':    return await handleGetSubscription(event, user, headers);
      case 'seat-usage':      return await handleSeatUsage(user, headers);
      case 'buy-extra-seats': return await handleBuyExtraSeats(event, user, headers);
      default:
        return resp(400, { success: false, error: 'Invalid action' }, headers);
    }
  } catch (error) {
    console.error('Billing error:', error);
    return resp(500, { success: false, error: error.message }, corsHeaders());
  }
};

/* ─── Create Checkout Session ─── */
async function handleCreateCheckout(event, user, headers) {
  // Only SUPER_ADMIN and ENTITY_ADMIN can subscribe
  if (!['SUPER_ADMIN', 'ENTITY_ADMIN'].includes(user.role)) {
    return resp(403, { success: false, error: 'Only admins can manage subscriptions.' }, headers);
  }
  const s = getStripe();
  const body = JSON.parse(event.body || '{}');
  const { plan, period } = body; // plan: starter|professional|corporate, period: monthly|annual

  const planConfig = PRICE_MAP[plan];
  if (!planConfig) throw new Error('Invalid plan: ' + plan);

  const priceId = period === 'annual' ? planConfig.annual() : planConfig.monthly();
  if (!priceId) throw new Error(`Stripe price ID not configured for ${plan}/${period}. Set the env var.`);

  // Find or create Stripe customer tied to the entity
  let stripeCustomerId = await getOrCreateCustomer(s, user);

  const session = await s.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${SITE_URL}/app.html?subscription=success&billing=checkout`,
    cancel_url: `${SITE_URL}/app.html?subscription=cancelled&billing=checkout`,
    subscription_data: {
      metadata: {
        plan,
        period,
        entity_id: String(user.entity_id),
        user_id: String(user.id),
        seat_limit: String(planConfig.seats),
      },
    },
    metadata: {
      plan,
      entity_id: String(user.entity_id),
    },
  });

  return resp(200, { success: true, url: session.url, session_id: session.id }, headers);
}

/* ─── Upgrade Plan (cancel old, create new checkout) ─── */
async function handleUpgradePlan(event, user, headers) {
  if (!['SUPER_ADMIN', 'ENTITY_ADMIN'].includes(user.role)) {
    return resp(403, { success: false, error: 'Only admins can manage subscriptions.' }, headers);
  }

  const s = getStripe();
  const body = JSON.parse(event.body || '{}');
  const { plan, period } = body;

  const planConfig = PRICE_MAP[plan];
  if (!planConfig) throw new Error('Invalid plan: ' + plan);

  const priceId = period === 'annual' ? planConfig.annual() : planConfig.monthly();
  if (!priceId) throw new Error(`Stripe price ID not configured for ${plan}/${period}.`);

  // Get current entity subscription info
  const entityResult = await query(
    'SELECT subscription_plan, subscription_status, stripe_subscription_id, stripe_customer_id FROM entities WHERE id = $1',
    [user.entity_id]
  );
  const entity = entityResult.rows[0];

  if (!entity) throw new Error('Entity not found.');

  // Prevent "upgrading" to the same plan
  if (entity.subscription_plan === plan && ['active', 'trialing'].includes(entity.subscription_status)) {
    return resp(400, { success: false, error: 'You are already on this plan.' }, headers);
  }

  // Cancel existing Stripe subscription if active
  if (entity.stripe_subscription_id && ['active', 'trialing'].includes(entity.subscription_status)) {
    try {
      await s.subscriptions.cancel(entity.stripe_subscription_id, {
        prorate: true,
      });
      console.log(`🔄 Cancelled old subscription ${entity.stripe_subscription_id} for entity ${user.entity_id}`);
    } catch (err) {
      console.warn('Failed to cancel old subscription:', err.message);
      // Continue anyway — the new subscription will take over
    }
  }

  // Reset extra seats and clear old subscription ID, but KEEP stripe_customer_id
  // so the webhook can find this entity by customer ID when the new subscription arrives
  await query(
    `UPDATE entities SET subscription_status = 'pending', subscription_plan = NULL, stripe_subscription_id = NULL, extra_seats = 0 WHERE id = $1`,
    [user.entity_id]
  );

  // Create new checkout session
  let stripeCustomerId = await getOrCreateCustomer(s, user);

  const session = await s.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${SITE_URL}/app.html?subscription=success&billing=checkout`,
    cancel_url: `${SITE_URL}/app.html?subscription=cancelled&billing=checkout`,
    subscription_data: {
      metadata: {
        plan,
        period,
        entity_id: String(user.entity_id),
        user_id: String(user.id),
        seat_limit: String(planConfig.seats),
      },
    },
    metadata: {
      plan,
      entity_id: String(user.entity_id),
    },
  });

  return resp(200, { success: true, url: session.url, session_id: session.id }, headers);
}

/* ─── Billing Portal ─── */
async function handlePortal(user, headers) {
  const s = getStripe();
  const result = await query('SELECT stripe_customer_id FROM entities WHERE id = $1', [user.entity_id]);
  const customerId = result.rows[0]?.stripe_customer_id;
  if (!customerId) throw new Error('No subscription found. Please subscribe first.');

  const portalSession = await s.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${SITE_URL}/app.html?billing=portal`,
  });

  return resp(200, { success: true, url: portalSession.url }, headers);
}

/* ─── Get Current Subscription (with Stripe fallback sync) ─── */
async function handleGetSubscription(event, user, headers) {
  const forceRefresh = (event.queryStringParameters || {}).refresh === '1';
  const result = await query(
    `SELECT subscription_plan, subscription_status, stripe_subscription_id,
            subscription_current_period_end, stripe_customer_id, stripe_price_id
     FROM entities WHERE id = $1`,
    [user.entity_id]
  );

  if (!result.rows.length) {
    return resp(200, { success: true, subscription: null }, headers);
  }

  let e = result.rows[0];

  // Fallback / force refresh: query Stripe directly when requested after returning from checkout/portal,
  // or when the DB does not currently have an active subscription state.
  if (e.stripe_customer_id && (forceRefresh || !e.subscription_status || e.subscription_status === 'none')) {
    try {
      const s = getStripe();

      const subs = await s.subscriptions.list({ customer: e.stripe_customer_id, status: 'all', limit: 10 });
      const sub = pickPreferredSubscription(subs.data);

	   
      if (sub) {

        const plan = sub.metadata?.plan || inferPlanFromSubscription(sub) || 'professional';
        const periodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000) : null;

        const stripePriceId = sub.items?.data?.[0]?.price?.id || null;

        await query(`
          UPDATE entities
          SET stripe_subscription_id = $1,
              subscription_status = $2,
              subscription_plan = $3,
              subscription_current_period_end = $4,
              stripe_price_id = COALESCE($6, stripe_price_id)
          WHERE id = $5
        `, [sub.id, sub.status, plan, periodEnd, user.entity_id, stripePriceId]);

        e = { ...e, stripe_subscription_id: sub.id, subscription_status: sub.status, subscription_plan: plan, subscription_current_period_end: periodEnd, stripe_price_id: stripePriceId };
        console.log(`🔄 ${forceRefresh ? 'Force-synced' : 'Synced'} subscription from Stripe for entity ${user.entity_id}: ${plan} (${sub.status}), price=${stripePriceId}`);
      } else if (forceRefresh) {
        await query(`
          UPDATE entities
          SET stripe_subscription_id = NULL,
              subscription_status = 'none',
              subscription_plan = NULL,
              subscription_current_period_end = NULL,
              extra_seats = 0
          WHERE id = $1
        `, [user.entity_id]);

        e = {
          ...e,
          stripe_subscription_id: null,
          subscription_status: 'none',
          subscription_plan: null,
          subscription_current_period_end: null,
        };
        console.log(`🔄 Cleared subscription state from Stripe for entity ${user.entity_id} (no subscriptions found)`);
      }
    } catch (err) {
      console.warn('Stripe fallback sync failed:', err.message);
    }
  }

  const planConfig = PRICE_MAP[e.subscription_plan] || {};

  return resp(200, {
    success: true,
    subscription: e.subscription_status && e.subscription_status !== 'none' ? {
      plan: e.subscription_plan,
      plan_label: planConfig.label || e.subscription_plan,
      status: e.subscription_status,
      seat_limit: planConfig.seats || 5,
      current_period_end: e.subscription_current_period_end,
      stripe_subscription_id: e.stripe_subscription_id,
    } : null,
  }, headers);
}

function inferPlanFromSubscription(sub) {
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_STARTER_MONTHLY || priceId === process.env.STRIPE_PRICE_STARTER_ANNUAL) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_PRO_MONTHLY || priceId === process.env.STRIPE_PRICE_PRO_ANNUAL) return 'professional';
  if (priceId === process.env.STRIPE_PRICE_CORP_MONTHLY || priceId === process.env.STRIPE_PRICE_CORP_ANNUAL) return 'corporate';
  return null;
}

function pickPreferredSubscription(subscriptions = []) {
  const priority = new Map([
    ['active', 0],
    ['trialing', 1],
    ['past_due', 2],
    ['unpaid', 3],
    ['paused', 4],
    ['incomplete', 5],
    ['incomplete_expired', 6],
    ['canceled', 7],
  ]);

  return [...subscriptions].sort((a, b) => {
    const aPriority = priority.get(a.status) ?? 99;
    const bPriority = priority.get(b.status) ?? 99;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return (b.created || 0) - (a.created || 0);
  })[0] || null;
}

/* ─── Seat Usage ─── */
async function handleSeatUsage(user, headers) {
  const entityId = user.entity_id;

  const [countResult, entityResult] = await Promise.all([
    query('SELECT COUNT(*) AS seat_count FROM users WHERE entity_id = $1 AND is_active = true', [entityId]),
    query('SELECT subscription_plan, subscription_status, extra_seats FROM entities WHERE id = $1', [entityId]),
  ]);

  const seatsUsed = parseInt(countResult.rows[0]?.seat_count || '0');
  const entity = entityResult.rows[0] || {};
  const planConfig = PRICE_MAP[entity.subscription_plan] || {};
  const extraSeats = parseInt(entity.extra_seats || '0');
  const baseSeatLimit = planConfig.seats || 1;
  const totalSeatLimit = baseSeatLimit + extraSeats;

  return resp(200, {
    success: true,
    seat_usage: {
      plan: entity.subscription_plan || null,
      plan_label: planConfig.label || 'No Plan',
      seats_used: seatsUsed,
      seat_limit: totalSeatLimit,
      base_seat_limit: baseSeatLimit,
      extra_seats: extraSeats,
      extra_seat_allowed: planConfig.extraSeatPrice !== null && planConfig.extraSeatPrice !== undefined,
      extra_seat_price: planConfig.extraSeatPrice || null,
      status: entity.subscription_status || 'none',
    },
  }, headers);
}

/* ─── Buy Extra Seats ─── */
async function handleBuyExtraSeats(event, user, headers) {
  if (!['SUPER_ADMIN', 'ENTITY_ADMIN'].includes(user.role)) {
    return resp(403, { success: false, error: 'Only admins can purchase extra seats.' }, headers);
  }

  const body = JSON.parse(event.body || '{}');
  const quantity = parseInt(body.quantity);
  if (!quantity || quantity < 1 || quantity > 100) {
    return resp(400, { success: false, error: 'Invalid seat quantity (1-100).' }, headers);
  }

  // Get current entity subscription info
  const entityResult = await query(
    'SELECT subscription_plan, subscription_status, stripe_subscription_id, extra_seats FROM entities WHERE id = $1',
    [user.entity_id]
  );
  const entity = entityResult.rows[0];
  if (!entity || !['active', 'trialing'].includes(entity.subscription_status)) {
    return resp(403, { success: false, error: 'Active subscription required to purchase extra seats.' }, headers);
  }

  const planConfig = PRICE_MAP[entity.subscription_plan];
  if (!planConfig || planConfig.extraSeatPrice === null || planConfig.extraSeatPrice === undefined) {
    return resp(403, { success: false, error: 'Extra seats are not available on your current plan. Please upgrade.' }, headers);
  }

  // Simply increment extra_seats in the database
  // The admin can manage actual Stripe billing through the billing portal
  const currentExtra = parseInt(entity.extra_seats || '0');
  const newExtra = currentExtra + quantity;

  await query('UPDATE entities SET extra_seats = $1 WHERE id = $2', [newExtra, user.entity_id]);

  // If there's a Stripe subscription, create a one-time invoice item for the extra seats
  if (entity.stripe_subscription_id) {
    try {
      const s = getStripe();
      const customerResult = await query('SELECT stripe_customer_id FROM entities WHERE id = $1', [user.entity_id]);
      const customerId = customerResult.rows[0]?.stripe_customer_id;

      if (customerId) {
        // Add a recurring price for extra seats on the subscription
        // First check if an extra-seat price exists, otherwise create an invoice item
        await s.invoiceItems.create({
          customer: customerId,
          amount: planConfig.extraSeatPrice * 100 * quantity, // cents
          currency: 'usd',
          description: `${quantity} extra seat(s) — ${planConfig.label} plan`,
        });
        console.log(`💺 Added ${quantity} extra seat(s) for entity ${user.entity_id}, invoiced $${planConfig.extraSeatPrice * quantity}`);
      }
    } catch (err) {
      console.warn('Stripe invoice item creation failed (seats still added):', err.message);
    }
  }

  return resp(200, {
    success: true,
    message: `${quantity} extra seat(s) added successfully.`,
    extra_seats: newExtra,
    total_seat_limit: (planConfig.seats || 1) + newExtra,
  }, headers);
}


async function getOrCreateCustomer(s, user) {
  const result = await query('SELECT stripe_customer_id FROM entities WHERE id = $1', [user.entity_id]);
  const existingId = result.rows[0]?.stripe_customer_id;

  if (existingId) {
    // Verify the customer still exists in Stripe
    try {
      await s.customers.retrieve(existingId);
      return existingId;
    } catch (err) {
      console.warn(`Stale Stripe customer ${existingId}, creating new one`);
    }
  }

  const customer = await s.customers.create({
    email: user.email,
    name: user.entity_name || user.full_name || user.email,
    metadata: { entity_id: String(user.entity_id), user_id: String(user.id) },
  });

  await query('UPDATE entities SET stripe_customer_id = $1 WHERE id = $2', [customer.id, user.entity_id]);
  return customer.id;
}

function corsHeaders() {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };
}

function resp(statusCode, body, headers = {}) {
  return { statusCode, headers: { ...corsHeaders(), ...headers }, body: JSON.stringify(body) };
}
