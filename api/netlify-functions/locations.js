const { query } = require('./utils/db');

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const { action, country_id, state_id } = event.queryStringParameters || {};

  try {
    switch (action) {
      case 'countries': {
        const result = await query(
          'SELECT id, name, iso_code FROM lookup_countries WHERE is_active = true ORDER BY name'
        );
        return { statusCode: 200, headers, body: JSON.stringify(result.rows) };
      }

      case 'states': {
        if (!country_id) {
          return { statusCode: 400, headers, body: JSON.stringify({ error: 'country_id required' }) };
        }
        const result = await query(
          'SELECT id, name, state_code FROM lookup_states WHERE country_id = $1 AND is_active = true ORDER BY name',
          [country_id]
        );
        return { statusCode: 200, headers, body: JSON.stringify(result.rows) };
      }

      case 'cities': {
        if (!state_id) {
          return { statusCode: 400, headers, body: JSON.stringify({ error: 'state_id required' }) };
        }
        const result = await query(
          'SELECT id, name FROM lookup_cities WHERE state_id = $1 AND is_active = true ORDER BY name',
          [state_id]
        );
        return { statusCode: 200, headers, body: JSON.stringify(result.rows) };
      }

      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action. Use: countries, states, cities' }) };
    }
  } catch (err) {
    console.error('LOCATIONS ERROR:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Server error' }) };
  }
};
