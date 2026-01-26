// api/netlify-functions/users.js
const { query } = require('./utils/db');
const { authMiddleware, requireRole, enforceEntityScope } = require('./middleware/auth');
const bcrypt = require('bcryptjs');

function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body),
  };
}

function parseBody(event) {
  if (!event.body) return {};
  try { return JSON.parse(event.body); }
  catch { throw new Error('Invalid JSON body'); }
}

exports.handler = async (event) => {
  // CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return json(200, { success: true }, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
  }

  const params = event.queryStringParameters || {};
  const action = params.action;

  console.log('USERS:', { method: event.httpMethod, action });

  try {
    if (event.httpMethod === 'GET') {
      if (action === 'list') return await handleListUsers(event, params);
      if (action === 'get') return await handleGetUser(event, params);
      return json(400, { success: false, error: 'Invalid action' });
    }

    if (event.httpMethod === 'POST') {
      if (action === 'create') return await handleCreateUser(event);
      return json(400, { success: false, error: 'Invalid action' });
    }

    if (event.httpMethod === 'PUT') {
      if (action === 'update') return await handleUpdateUser(event);
      return json(400, { success: false, error: 'Invalid action' });
    }

    return json(405, { success: false, error: 'Method not allowed' });
  } catch (e) {
    console.error('USERS ERROR:', e);
    return json(500, { success: false, error: 'Server error: ' + e.message });
  }
};

/* =====================================================
   GET: List Users
===================================================== */
async function handleListUsers(event, params) {
  const auth = await authMiddleware(event);
  if (auth.statusCode) return auth;
  const { user, headers } = auth;

  // Only ADMIN or SUPER_ADMIN can list users
  if (!requireRole(['SUPER_ADMIN', 'ADMIN'])(user)) {
    return json(403, { success: false, error: 'Forbidden' }, headers);
  }

  try {
    let queryText = `
      SELECT 
        u.id, u.email, u.full_name, u.role, u.entity_id, u.is_active,
        u.created_at, u.updated_at,
        e.name as entity_name
      FROM users u
      LEFT JOIN entities e ON u.entity_id = e.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    // ADMIN can only see users from their entity
    if (user.role !== 'SUPER_ADMIN') {
      paramCount++;
      queryText += ` AND u.entity_id = $${paramCount}`;
      queryParams.push(user.entity_id);
    }

    queryText += ' ORDER BY u.full_name';

    const result = await query(queryText, queryParams);

    return json(200, { 
      success: true, 
      users: result.rows.map(u => ({
        ...u,
        password_hash: undefined // Never expose password hash
      }))
    }, headers);
  } catch (e) {
    console.error('List users error:', e);
    return json(500, { success: false, error: 'Failed to list users' }, headers);
  }
}

/* =====================================================
   GET: Get Single User
===================================================== */
async function handleGetUser(event, params) {
  const auth = await authMiddleware(event);
  if (auth.statusCode) return auth;
  const { user, headers } = auth;

  const { id } = params;
  if (!id) return json(400, { success: false, error: 'User ID is required' }, headers);

  try {
    const result = await query(`
      SELECT 
        u.id, u.email, u.full_name, u.role, u.entity_id, u.is_active,
        u.created_at, u.updated_at,
        e.name as entity_name
      FROM users u
      LEFT JOIN entities e ON u.entity_id = e.id
      WHERE u.id = $1
    `, [id]);

    if (!result.rows.length) {
      return json(404, { success: false, error: 'User not found' }, headers);
    }

    const targetUser = result.rows[0];

    // Check access: SUPER_ADMIN can see all, others only their entity
    if (user.role !== 'SUPER_ADMIN' && targetUser.entity_id !== user.entity_id) {
      return json(403, { success: false, error: 'Forbidden' }, headers);
    }

    return json(200, { 
      success: true, 
      user: { ...targetUser, password_hash: undefined }
    }, headers);
  } catch (e) {
    console.error('Get user error:', e);
    return json(500, { success: false, error: 'Failed to get user' }, headers);
  }
}

/* =====================================================
   POST: Create User
===================================================== */
async function handleCreateUser(event) {
  const auth = await authMiddleware(event);
  if (auth.statusCode) return auth;
  const { user, headers } = auth;

  // Only ADMIN or SUPER_ADMIN can create users
  if (!requireRole(['SUPER_ADMIN', 'ADMIN'])(user)) {
    return json(403, { success: false, error: 'Forbidden' }, headers);
  }

  const body = parseBody(event);
  const { email, password, full_name, role, entity_id, is_active } = body;

  // Validation
  if (!email || !password || !full_name || !role || !entity_id) {
    return json(400, { success: false, error: 'Missing required fields' }, headers);
  }

  // Role validation
  const allowedRoles = ['USER', 'ADMIN'];
  if (user.role === 'SUPER_ADMIN') {
    allowedRoles.push('SUPER_ADMIN');
  }
  
  if (!allowedRoles.includes(role)) {
    return json(400, { success: false, error: 'Invalid role' }, headers);
  }

  // Entity scope check for non-super admins
  if (user.role !== 'SUPER_ADMIN' && parseInt(entity_id) !== user.entity_id) {
    return json(403, { success: false, error: 'Cannot create users for other entities' }, headers);
  }

  try {
    // Check if email already exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return json(409, { success: false, error: 'User with this email already exists' }, headers);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const result = await query(`
      INSERT INTO users (email, password_hash, full_name, role, entity_id, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, full_name, role, entity_id, is_active, created_at
    `, [
      email.toLowerCase(),
      password_hash,
      full_name,
      role,
      entity_id,
      is_active !== false
    ]);

    return json(201, { success: true, user: result.rows[0] }, headers);
  } catch (e) {
    console.error('Create user error:', e);
    return json(500, { success: false, error: 'Failed to create user: ' + e.message }, headers);
  }
}

/* =====================================================
   PUT: Update User
===================================================== */
async function handleUpdateUser(event) {
  const auth = await authMiddleware(event);
  if (auth.statusCode) return auth;
  const { user, headers } = auth;

  // Only ADMIN or SUPER_ADMIN can update users
  if (!requireRole(['SUPER_ADMIN', 'ADMIN'])(user)) {
    return json(403, { success: false, error: 'Forbidden' }, headers);
  }

  const body = parseBody(event);
  const { id, email, password, full_name, role, entity_id, is_active } = body;

  if (!id) {
    return json(400, { success: false, error: 'User ID is required' }, headers);
  }

  try {
    // Get existing user
    const existing = await query('SELECT * FROM users WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return json(404, { success: false, error: 'User not found' }, headers);
    }

    const targetUser = existing.rows[0];

    // Entity scope check for non-super admins
    if (user.role !== 'SUPER_ADMIN' && targetUser.entity_id !== user.entity_id) {
      return json(403, { success: false, error: 'Cannot update users from other entities' }, headers);
    }

    // Build update query
    const updates = [];
    const values = [];
    let paramCount = 0;

    if (full_name !== undefined) {
      paramCount++;
      updates.push(`full_name = $${paramCount}`);
      values.push(full_name);
    }

    if (email !== undefined) {
      // Check if email is taken by another user
      const emailCheck = await query(
        'SELECT id FROM users WHERE email = $1 AND id != $2', 
        [email.toLowerCase(), id]
      );
      if (emailCheck.rows.length > 0) {
        return json(409, { success: false, error: 'Email already in use' }, headers);
      }
      paramCount++;
      updates.push(`email = $${paramCount}`);
      values.push(email.toLowerCase());
    }

    if (role !== undefined) {
      // Role validation
      const allowedRoles = ['USER', 'ADMIN'];
      if (user.role === 'SUPER_ADMIN') {
        allowedRoles.push('SUPER_ADMIN');
      }
      if (!allowedRoles.includes(role)) {
        return json(400, { success: false, error: 'Invalid role' }, headers);
      }
      paramCount++;
      updates.push(`role = $${paramCount}`);
      values.push(role);
    }

    if (entity_id !== undefined && user.role === 'SUPER_ADMIN') {
      paramCount++;
      updates.push(`entity_id = $${paramCount}`);
      values.push(entity_id);
    }

    if (is_active !== undefined) {
      paramCount++;
      updates.push(`is_active = $${paramCount}`);
      values.push(is_active);
    }

    if (password) {
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);
      paramCount++;
      updates.push(`password_hash = $${paramCount}`);
      values.push(password_hash);
    }

    if (updates.length === 0) {
      return json(400, { success: false, error: 'No fields to update' }, headers);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    paramCount++;
    values.push(id);

    const result = await query(`
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, email, full_name, role, entity_id, is_active, created_at, updated_at
    `, values);

    return json(200, { success: true, user: result.rows[0] }, headers);
  } catch (e) {
    console.error('Update user error:', e);
    return json(500, { success: false, error: 'Failed to update user: ' + e.message }, headers);
  }
}
