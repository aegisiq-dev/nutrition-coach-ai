/**
 * Billing Enforcement Middleware
 * Checks subscription status and seat limits before allowing API actions.
 */

const { query } = require('../utils/db');

const PLAN_LIMITS = {
  starter:      { seats: 10,   entities: 1,   features: ['ledger', 'certificates_basic'] },
  professional: { seats: 100,  entities: 1,   features: ['ledger', 'certificates_basic', 'certificate_numbering', 'lost_certificate', 'affidavit', 'audit_trail', 'reports'] },
  corporate:    { seats: 9999, entities: 9999, features: ['ledger', 'certificates_basic', 'certificate_numbering', 'lost_certificate', 'affidavit', 'audit_trail', 'reports', 'multi_entity', 'document_archive', 'api_access'] }
};

/**
 * Check if the entity has an active subscription.
 * Returns { active, plan, limits } or throws.
 */
async function checkSubscription(entityId) {
  const result = await query(
    'SELECT subscription_plan, subscription_status FROM entities WHERE id = $1',
    [entityId]
  );

  if (result.rows.length === 0) {
    return { active: false, plan: null, limits: null, status: 'none' };
  }

  const { subscription_plan, subscription_status } = result.rows[0];

  // Allow active and trialing
  const isActive = ['active', 'trialing'].includes(subscription_status);

  return {
    active: isActive,
    plan: subscription_plan,
    status: subscription_status || 'none',
    limits: PLAN_LIMITS[subscription_plan] || PLAN_LIMITS.starter
  };
}

/**
 * Enforce that the entity hasn't exceeded its seat limit.
 * Call before creating a new user.
 */
async function enforceSeatLimit(entityId) {
  const sub = await checkSubscription(entityId);
  if (!sub.active) {
    throw new Error('SUBSCRIPTION_REQUIRED');
  }

  const countResult = await query(
    'SELECT COUNT(*) as cnt FROM users WHERE entity_id = $1 AND is_active = true',
    [entityId]
  );
  const currentSeats = parseInt(countResult.rows[0]?.cnt || '0');

  if (currentSeats >= sub.limits.seats) {
    throw new Error(`SEAT_LIMIT_REACHED: Your ${sub.limits.seats}-seat limit is full. Upgrade your plan to add more users.`);
  }

  return { currentSeats, seatLimit: sub.limits.seats, plan: sub.plan };
}

/**
 * Check if a specific feature is available on the entity's plan.
 */
async function enforceFeature(entityId, featureKey) {
  const sub = await checkSubscription(entityId);
  if (!sub.active) {
    throw new Error('SUBSCRIPTION_REQUIRED');
  }

  if (!sub.limits.features.includes(featureKey)) {
    throw new Error(`FEATURE_NOT_AVAILABLE: "${featureKey}" requires a higher plan. Current plan: ${sub.plan || 'none'}.`);
  }

  return sub;
}

/**
 * Check multi-entity access (Corporate only).
 */
async function enforceEntityLimit(userId) {
  // Count entities this user's org manages
  const userResult = await query('SELECT entity_id FROM users WHERE id = $1', [userId]);
  if (userResult.rows.length === 0) throw new Error('User not found');

  const entityId = userResult.rows[0].entity_id;
  const sub = await checkSubscription(entityId);

  if (!sub.active) throw new Error('SUBSCRIPTION_REQUIRED');

  const entityCount = await query(
    'SELECT COUNT(*) as cnt FROM entities WHERE is_active = true'
  );
  const count = parseInt(entityCount.rows[0]?.cnt || '0');

  if (count >= sub.limits.entities) {
    throw new Error(`ENTITY_LIMIT_REACHED: Your plan supports ${sub.limits.entities} entity/entities. Upgrade to Corporate for unlimited.`);
  }

  return sub;
}

module.exports = {
  PLAN_LIMITS,
  checkSubscription,
  enforceSeatLimit,
  enforceFeature,
  enforceEntityLimit
};
