/**
 * Stripe Webhook - Netlify Function
 * Syncs subscription lifecycle events to entities table in Neon DB.
 * 
 * Webhook URL: https://yourdomain.com/.netlify/functions/stripe-webhook
 * Events: checkout.session.completed, customer.subscription.updated,
 *         customer.subscription.deleted, invoice.payment_failed
 */

require('dotenv').config();
const { query } = require('./utils/db');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

let stripe = null;
function getStripe() {
  if (!stripe) {
    if (!STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY not configured');
    stripe = require('stripe')(STRIPE_SECRET_KEY);
  }
  return stripe;
}

// Seat limits by plan
const SEAT_LIMITS = {
  starter: 2,
  professional: 5,
  business: 15,
  corporate: 50,
};

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };

  const s = getStripe();
  const sig = event.headers['stripe-signature'] || event.headers['Stripe-Signature'];

  let stripeEvent;
  try {
    if (STRIPE_WEBHOOK_SECRET) {
      stripeEvent = s.webhooks.constructEvent(event.body, sig, STRIPE_WEBHOOK_SECRET);
    } else {
      // Dev fallback — no signature verification
      stripeEvent = JSON.parse(event.body);
      console.warn('⚠️ Webhook signature verification skipped (no STRIPE_WEBHOOK_SECRET)');
    }
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Webhook verification failed' }) };
  }

  console.log(`📩 Stripe event: ${stripeEvent.type}`);

  try {
    switch (stripeEvent.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(stripeEvent.data.object);
        break;

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await handleSubscriptionChange(stripeEvent.data.object);
        break;

      case 'invoice.payment_failed':
        await handlePaymentFailed(stripeEvent.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${stripeEvent.type}`);
    }
  } catch (err) {
    console.error('Webhook processing error:', err);
    // Return 200 to prevent Stripe retries on processing errors
    return { statusCode: 200, headers, body: JSON.stringify({ received: true, error: err.message }) };
  }

  return { statusCode: 200, headers, body: JSON.stringify({ received: true }) };
};

/**
 * checkout.session.completed
 * Maps Stripe customer + subscription to the entity in our DB.
 */
async function handleCheckoutCompleted(session) {
  if (session.mode !== 'subscription') return;

											   
														
  const subscriptionId = session.subscription;
  const customerId = session.customer;
  let entityId = session.metadata?.entity_id;
  const plan = session.metadata?.plan || inferPlanFromPriceId(session) || 'professional';

  if (!entityId && customerId) {
    const byCustomer = await query('SELECT id FROM entities WHERE stripe_customer_id = $1 LIMIT 1', [customerId]);
    entityId = byCustomer.rows[0]?.id || null;
  }

  if (!entityId) {
    console.warn(`No entity mapping found for checkout session ${session.id} (customer: ${customerId})`);
    return;
  }

  let result = await query(`
    UPDATE entities
    SET stripe_customer_id = $1,
        stripe_subscription_id = $2,
        subscription_status = 'active',
        subscription_plan = $3
    WHERE id = $4
  `, [customerId, subscriptionId, plan, entityId]);

  if (result.rowCount === 0 && customerId) {
    result = await query(`
      UPDATE entities
      SET stripe_subscription_id = $1,
          subscription_status = 'active',
          subscription_plan = $2
      WHERE stripe_customer_id = $3
    `, [subscriptionId, plan, customerId]);
  }

  console.log(`✅ Checkout sync for entity ${entityId} (${plan}) rows=${result.rowCount}`);
}

/**
 * customer.subscription.created / updated / deleted
 * Sync status, plan, and period end.
 */
async function handleSubscriptionChange(subscription) {
  const plan = subscription.metadata?.plan || inferPlanFromPriceId(subscription);
  const periodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000)
    : null;

									 
  let result = await query(`
    UPDATE entities
    SET subscription_status = $1,
        subscription_current_period_end = $2
        ${plan ? ', subscription_plan = $3' : ''}
    WHERE stripe_subscription_id = ${plan ? '$4' : '$3'}
  `, plan
    ? [subscription.status, periodEnd, plan, subscription.id]
    : [subscription.status, periodEnd, subscription.id]
  );

  if (result.rowCount === 0 && subscription.customer) {
    result = await query(`
				 
      UPDATE entities
      SET subscription_status = $1,
          subscription_current_period_end = $2
          ${plan ? ', subscription_plan = $3' : ''},
          stripe_subscription_id = ${plan ? '$4' : '$3'}
      WHERE stripe_customer_id = ${plan ? '$5' : '$4'}
    `, plan
      ? [subscription.status, periodEnd, plan, subscription.id, subscription.customer]
      : [subscription.status, periodEnd, subscription.id, subscription.customer]
    );
  }

  if (result.rowCount === 0 && subscription.metadata?.entity_id) {
    await query(`
      UPDATE entities
      SET stripe_customer_id = COALESCE(stripe_customer_id, $1),
          stripe_subscription_id = $2,
          subscription_status = $3,
          subscription_current_period_end = $4
          ${plan ? ', subscription_plan = $5' : ''}
      WHERE id = ${plan ? '$6' : '$5'}
    `, plan
      ? [subscription.customer, subscription.id, subscription.status, periodEnd, plan, subscription.metadata.entity_id]
      : [subscription.customer, subscription.id, subscription.status, periodEnd, subscription.metadata.entity_id]
    );
  }

  console.log(`✅ Subscription sync ${subscription.id} → ${subscription.status} (plan: ${plan || 'unknown'})`);
}

function inferPlanFromPriceId(source) {
  const priceId = source?.line_items?.[0]?.price?.id || source?.items?.data?.[0]?.price?.id;
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_STARTER_MONTHLY || priceId === process.env.STRIPE_PRICE_STARTER_ANNUAL) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_PRO_MONTHLY || priceId === process.env.STRIPE_PRICE_PRO_ANNUAL) return 'professional';
  if (priceId === process.env.STRIPE_PRICE_CORP_MONTHLY || priceId === process.env.STRIPE_PRICE_CORP_ANNUAL) return 'corporate';
  return null;
}

/**
 * invoice.payment_failed
 * Mark subscription as past_due.
 */
async function handlePaymentFailed(invoice) {
  if (!invoice.subscription) return;

  await query(`
    UPDATE entities
    SET subscription_status = 'past_due'
    WHERE stripe_subscription_id = $1
  `, [invoice.subscription]);

  console.log(`⚠️ Payment failed for subscription ${invoice.subscription}`);
}
