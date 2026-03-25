/**
 * AegisIQ – Geography Lookup API
 * Endpoints: countries, subdivisions (by country_id or country_code), cities (by subdivision_id)
 */
const { query } = require('./utils/db');
const { authMiddleware } = require('./middleware/auth');

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(204, {});
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed' });

  const params = event.queryStringParameters || {};
  const action = params.action;

  // Auth check
  const authResult = await authMiddleware(event);
  if (authResult.statusCode) return authResult;

  try {
    switch (action) {
      case 'countries':
        return await handleCountries();
      case 'subdivisions':
        return await handleSubdivisions(params);
      case 'cities':
        return await handleCities(params);
      default:
        return json(400, { error: 'Invalid action. Use: countries, subdivisions, cities' });
    }
  } catch (err) {
    console.error('Lookup error:', err);
    return json(500, { error: err.message });
  }
};

async function handleCountries() {
  const result = await query(`
    SELECT id, iso2, iso3, name, official_name, region, phone_code, currency_code
    FROM countries
    WHERE is_active = true
    ORDER BY sort_order ASC, name ASC
  `);
  return json(200, { success: true, countries: result.rows });
}

async function handleSubdivisions(params) {
  // Support both country_id (UUID) and country_code (iso2) for flexibility
  const countryId = params.country_id;
  const countryCode = params.country_code;

  if (!countryId && !countryCode) {
    return json(400, { error: 'country_id or country_code is required' });
  }

  let result;
  if (countryId) {
    result = await query(`
      SELECT id, code, name, type
      FROM subdivisions
      WHERE country_id = $1 AND is_active = true
      ORDER BY sort_order ASC, name ASC
    `, [countryId]);
  } else {
    result = await query(`
      SELECT s.id, s.code, s.name, s.type
      FROM subdivisions s
      JOIN countries c ON c.id = s.country_id
      WHERE c.iso2 = $1 AND s.is_active = true
      ORDER BY s.sort_order ASC, s.name ASC
    `, [countryCode.toUpperCase()]);
  }
  
  return json(200, { success: true, subdivisions: result.rows });
	
}

async function handleCities(params) {
  const subdivisionId = params.subdivision_id;
  if (!subdivisionId) return json(400, { error: 'subdivision_id is required' });

  const result = await query(`
    SELECT id, name
    FROM cities
    WHERE subdivision_id = $1 AND is_active = true
    ORDER BY sort_order ASC, name ASC
  `, [subdivisionId]);

  return json(200, { success: true, cities: result.rows });
}
