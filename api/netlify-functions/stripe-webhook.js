/**
 * Stripe Webhook - Netlify Function
 * Syncs subscription lifecycle events to entities table in Neon DB.
 * 
 * Webhook URL: https://yourdomain.com/.netlify/functions/stripe-webhook
 * Events: checkout.session.completed, customer.subscription.created/updated/deleted,
 *         invoice.paid, invoice.payment_failed, customer.updated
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
  starter: 1,
  professional: 5,
  corporate: 25,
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
      // Use raw body for signature verification (Netlify provides event.body as raw string)
      stripeEvent = s.webhooks.constructEvent(event.body, sig, STRIPE_WEBHOOK_SECRET);
    } else {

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

      case 'invoice.paid':
        await handleInvoicePaid(stripeEvent.data.object);
        break;

      case 'invoice.payment_failed':
        await handlePaymentFailed(stripeEvent.data.object);
        break;

      case 'customer.updated':
        await handleCustomerUpdated(stripeEvent.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${stripeEvent.type}`);
    }
  } catch (err) {
    console.error('Webhook processing error:', err);

    return { statusCode: 200, headers, body: JSON.stringify({ received: true, error: err.message }) };
  }

  return { statusCode: 200, headers, body: JSON.stringify({ received: true }) };
};

// ─── Helper: find entity by subscription_id, customer_id, or metadata entity_id ───
async function findEntityId(subscriptionId, customerId, metadataEntityId) {
  if (subscriptionId) {
    const r = await query('SELECT id FROM entities WHERE stripe_subscription_id = $1 LIMIT 1', [subscriptionId]);
    if (r.rows[0]) return { entityId: r.rows[0].id, matchedBy: 'subscription_id' };
  }
  if (customerId) {
    const r = await query('SELECT id FROM entities WHERE stripe_customer_id = $1 LIMIT 1', [customerId]);
    if (r.rows[0]) return { entityId: r.rows[0].id, matchedBy: 'customer_id' };
  }
  if (metadataEntityId) {
    const r = await query('SELECT id FROM entities WHERE id = $1 LIMIT 1', [metadataEntityId]);
    if (r.rows[0]) return { entityId: r.rows[0].id, matchedBy: 'metadata_entity_id' };
  }
  return null;
}

   
// ─── checkout.session.completed ───

   
async function handleCheckoutCompleted(session) {
  if (session.mode !== 'subscription') return;

  const subscriptionId = session.subscription;
  const customerId = session.customer;
  let entityId = session.metadata?.entity_id;
  const plan = session.metadata?.plan || inferPlanFromPriceId(session) || 'professional';

  // Resolve entity if not in metadata
  if (!entityId) {
    const match = await findEntityId(null, customerId, null);
    entityId = match?.entityId || null;
  }

  if (!entityId) {
    console.warn(`⚠️ No entity mapping for checkout ${session.id} (customer: ${customerId})`);
    return;
  }

  const priceId = session.line_items?.[0]?.price?.id || null;

  await query(`
    UPDATE entities
    SET stripe_customer_id = $1,
        stripe_subscription_id = $2,
        subscription_status = 'active',
        subscription_plan = $3,
        stripe_price_id = COALESCE($5, stripe_price_id)
    WHERE id = $4
  `, [customerId, subscriptionId, plan, entityId, priceId]);

  console.log(`✅ Checkout completed → entity ${entityId}, plan=${plan}, sub=${subscriptionId}`);
}

   
// ─── customer.subscription.created / updated / deleted ───
   
async function handleSubscriptionChange(subscription) {
  const currentPriceId = subscription.items?.data?.[0]?.price?.id || null;
  const plan = inferPlanFromPriceId(subscription);
  
  console.log('Subscription update details:', {
  subscriptionId: subscription.id,
  customerId: subscription.customer,
  currentPriceId,
  inferredPlan: plan,
  metadataPlan: subscription.metadata?.plan,
});
  
  const periodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000)
    : null;

  // Find the entity using 3-tier fallback
  const match = await findEntityId(
    subscription.id,
    subscription.customer,
    subscription.metadata?.entity_id
  );

  if (!match) {
    console.warn(`⚠️ Subscription sync failed — no entity for sub=${subscription.id}, customer=${subscription.customer}`);
    return;
  }

  // Build update query
  const setClauses = [
    'subscription_status = $1',
    'subscription_current_period_end = $2',
    'stripe_subscription_id = $3',
  ];
  const params = [subscription.status, periodEnd, subscription.id];

  // Always set customer_id if available
  if (subscription.customer) {
    setClauses.push(`stripe_customer_id = COALESCE(stripe_customer_id, $${params.length + 1})`);
    params.push(subscription.customer);
  }

  // Always store the current price ID
  if (currentPriceId) {
    setClauses.push(`stripe_price_id = $${params.length + 1}`);
    params.push(currentPriceId);
  }

  if (plan) {
    setClauses.push(`subscription_plan = $${params.length + 1}`);
    params.push(plan);
  }

  params.push(match.entityId);
  const whereIdx = params.length;

  await query(
    `UPDATE entities SET ${setClauses.join(', ')} WHERE id = $${whereIdx}`,
    params
  );

  console.log(`✅ Subscription sync (${match.matchedBy}): entity=${match.entityId}, status=${subscription.status}, plan=${plan || 'unchanged'}, sub=${subscription.id}`);
}

// ─── invoice.paid — confirm subscription is active after successful payment ───
async function handleInvoicePaid(invoice) {
  if (!invoice.subscription) return;

  const match = await findEntityId(invoice.subscription, invoice.customer, null);
  if (!match) {
    console.log(`ℹ️ invoice.paid — no entity found for sub=${invoice.subscription}`);
    return;
  }

  await query(`
    UPDATE entities
    SET subscription_status = 'active',
        stripe_subscription_id = $1
    WHERE id = $2
  `, [invoice.subscription, match.entityId]);

  console.log(`✅ Invoice paid → entity ${match.entityId} marked active (${match.matchedBy})`);
}

   
// ─── invoice.payment_failed — mark past_due ───
   
async function handlePaymentFailed(invoice) {
  if (!invoice.subscription) return;

  const match = await findEntityId(invoice.subscription, invoice.customer, null);
  if (!match) {
    console.warn(`⚠️ Payment failed — no entity for sub=${invoice.subscription}`);
    return;
  }

  await query(`
    UPDATE entities
    SET subscription_status = 'past_due'
    WHERE id = $1
  `, [match.entityId]);

  console.log(`⚠️ Payment failed → entity ${match.entityId} marked past_due (${match.matchedBy})`);
}

// ─── customer.updated — sync email/name changes from Stripe ───
async function handleCustomerUpdated(customer) {
  const match = await findEntityId(null, customer.id, null);
  if (!match) {
    console.log(`ℹ️ customer.updated — no entity for customer=${customer.id}`);
    return;
  }

  console.log(`✅ Customer updated for entity ${match.entityId} (customer=${customer.id})`);
  // Extend here if you need to sync email/name from Stripe back to DB
}

// ─── Infer plan from Stripe price ID ───
function inferPlanFromPriceId(source) {
  const priceId = source?.line_items?.[0]?.price?.id || source?.items?.data?.[0]?.price?.id;
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_STARTER_MONTHLY || priceId === process.env.STRIPE_PRICE_STARTER_ANNUAL) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_PRO_MONTHLY || priceId === process.env.STRIPE_PRICE_PRO_ANNUAL) return 'professional';
  if (priceId === process.env.STRIPE_PRICE_CORP_MONTHLY || priceId === process.env.STRIPE_PRICE_CORP_ANNUAL) return 'corporate';
  return null;
}
