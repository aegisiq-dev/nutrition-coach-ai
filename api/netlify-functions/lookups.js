/**
 * Locations API - Countries, Subdivisions, Cities
 * GET ?action=countries
 * GET ?action=subdivisions&country_id=X
 * GET ?action=cities&country_id=X|country_code=US[&subdivision_id=Y]
 */

const { query } = require('./utils/db');

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const params = event.queryStringParameters || {};
  const action = params.action;

  try {
    switch (action) {
      case 'countries': {
        const result = await query(
          `SELECT id, iso2, iso3, name, official_name, phone_code, currency_code
           FROM countries WHERE is_active = true ORDER BY sort_order, name`
        );
        return { statusCode: 200, headers, body: JSON.stringify(result.rows) };
      }

      case 'subdivisions': {
        let countryId = params.country_id;
		const countryCode = params.country_code;

		// Resolve country_id from ISO code if needed
		if (!countryId && countryCode) {
		 const countryRes = await query(
		  `SELECT id FROM countries WHERE iso2 = $1`,
		  [countryCode]
		 );
		 countryId = countryRes.rows[0]?.id;
		}

		if (!countryId) {
		 return {
		  statusCode: 400,
		  headers,
		  body: JSON.stringify({ error: 'country_id or country_code required' })
		 };
		}
        const result = await query(
          `SELECT id, code, name, type
           FROM subdivisions WHERE country_id = $1 AND is_active = true ORDER BY sort_order, name`,
          [countryId]
        );
        return { statusCode: 200, headers, body: JSON.stringify(result.rows) };
      }

      case 'cities': {
        let countryId = params.country_id;
        const countryCode = params.country_code;
        if (!countryId && countryCode) {
          const countryRes = await query(
            `SELECT id FROM countries WHERE iso2 = $1`,
            [countryCode]
          );
          countryId = countryRes.rows[0]?.id;
        }
        if (!countryId) {
          return { statusCode: 400, headers, body: JSON.stringify({ error: 'country_id or country_code required' }) };
        }
        let sql = `SELECT id, name FROM cities WHERE country_id = $1 AND is_active = true`;
        const qParams = [countryId];
        if (params.subdivision_id) {
          sql += ` AND subdivision_id = $2`;
          qParams.push(params.subdivision_id);
        }
        sql += ` ORDER BY sort_order, name`;
        const result = await query(sql, qParams);
        return { statusCode: 200, headers, body: JSON.stringify(result.rows) };
      }

      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action. Use: countries, subdivisions, cities' }) };
    }
  } catch (err) {
    console.error('Locations error:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal server error' }) };
  }
};
