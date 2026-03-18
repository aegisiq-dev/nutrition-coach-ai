/**
 * Subscription Enforcement Utilities
 * Used by other Netlify functions to gate features behind active subscriptions
 * and enforce seat limits.
 */

const { query } = require('./db');

const SEAT_LIMITS = {
  starter: 1,
  professional: 5,
			   
  corporate: 25,
};

const EXTRA_SEAT_PRICE = {
  starter: null,       // Not allowed
  professional: 7,     // $7/seat/month
  corporate: 5,        // $5/seat/month
};

/**
 * Check if an entity has an active subscription.
 * @param {number} entityId
 * @returns {{ active: boolean, plan: string|null, status: string, seatLimit: number }}
 */
async function checkSubscription(entityId) {
  const result = await query(
    `SELECT subscription_plan, subscription_status, subscription_current_period_end, extra_seats
     FROM entities WHERE id = $1`,
    [entityId]
  );

  if (!result.rows.length) {
    return { active: false, plan: null, status: 'none', seatLimit: 1 };
  }

  const entity = result.rows[0];
  const status = entity.subscription_status || 'none';
  const plan = entity.subscription_plan || null;
  const active = ['active', 'trialing'].includes(status);
  const baseSeatLimit = SEAT_LIMITS[plan] || 1;
  const extraSeats = parseInt(entity.extra_seats || '0');
  const seatLimit = baseSeatLimit + extraSeats;

  return { active, plan, status, seatLimit };
}

/**
 * Check if entity can add more users (seat enforcement).
 * @param {number} entityId
 * @returns {{ allowed: boolean, seatsUsed: number, seatLimit: number, plan: string|null }}
 */
async function checkSeatLimit(entityId) {
  const sub = await checkSubscription(entityId);

  const countResult = await query(
    'SELECT COUNT(*) AS cnt FROM users WHERE entity_id = $1 AND is_active = true',
    [entityId]
  );
  const seatsUsed = parseInt(countResult.rows[0]?.cnt || '0');

  return {
    allowed: seatsUsed < sub.seatLimit,
    seatsUsed,
    seatLimit: sub.seatLimit,
    plan: sub.plan,
  };
}

/**
 * Middleware-style: reject if subscription is not active.
 * Returns null if OK, or an error response object.
 */
function requireActiveSubscription(sub, headers) {
  if (!sub.active) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Active subscription required. Please subscribe to continue.',
        error_code: 'ERR_NO_SUBSCRIPTION',
        subscription_status: sub.status,
      }),
    };
  }
  return null;
}

module.exports = { checkSubscription, checkSeatLimit, requireActiveSubscription, SEAT_LIMITS, EXTRA_SEAT_PRICE };
