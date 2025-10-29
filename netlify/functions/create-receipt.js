// Netlify serverless function to handle Loyverse receipt creation
// This avoids CORS issues from the React app and uses OAuth authentication

// Using native fetch (available in Node 18+)

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    // Parse the order data from the React app
    const orderData = JSON.parse(event.body);
    console.log('🎯 Received order data:', orderData);

    // Get OAuth tokens (in production, get from secure storage/database)
    // For demonstration, expect tokens in headers or use cached tokens
    const authHeader = event.headers.authorization || event.headers.Authorization;
    let accessToken = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      accessToken = authHeader.substring(7);
    }

    // If no token provided, check for cached OAuth tokens
    // In production: fetch from database based on user session
    if (!accessToken) {
      // Check if we have user session tokens (from OAuth flow)
      const cookies = event.headers.cookie || '';
      const tokenMatch = cookies.match(/loyverse_tokens=([^;]+)/);
      if (tokenMatch) {
        try {
          const tokenData = JSON.parse(decodeURIComponent(tokenMatch[1]));
          accessToken = tokenData.access_token;
          console.log('✅ Using OAuth tokens from session');
        } catch (parseError) {
          console.log('⚠️ Could not parse session tokens');
        }
      }
    }

    // If still no token, use fallback API key for demo (NOT RECOMMENDED IN PRODUCTION)
    if (!accessToken) {
      console.log('⚠️ No OAuth token, falling back to demo API key');
      console.log('🚨 WARNING: This will NOT create orders in your REAL Loyverse account');
      accessToken = '197b2806872b40c6ac0ffcb67b91bb66'; // Fallback for demo
    }

    // Validate order data
    if (!orderData.table || !orderData.items || orderData.items.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ success: false, error: 'Invalid order data' }),
      };
    }

    // Validate variant_ids - must be proper UUIDs, not placeholders like "var-001"
    const invalidItems = orderData.items.filter(item =>
      !item.variant_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.variant_id)
    );

    if (invalidItems.length > 0) {
      console.error('❌ Invalid variant_ids found:', invalidItems);
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          error: 'Some items have invalid variant IDs. Please refresh the menu and try again.'
        }),
      };
    }

    // Realistic store and API configuration
    // You can replace these with proper environment variables when needed
    const LOYVERSE_CONFIG = {
      ACCESS_TOKEN: '197b2806872b40c6ac0ffcb67b91bb66',
      STORE_ID: 'ea4a23fd-5a99-4a30-a3bb-1c079e53fde3',
      ONLINE_EMPLOYEE_ID: '21ff9f20-d93b-484f-9146-3d05dc39d823',
      PAY_AT_COUNTER_ID: '4ae7ede9-025c-4458-9f0b-38a6dc6167ef',
      CASH_PAYMENT_ID: 'd3a6538c-5bc6-444b-a914-2d3c879cd7f5',
    };

    console.log('🔧 Using store ID:', LOYVERSE_CONFIG.STORE_ID);

    // Transform order data into Loyverse receipt format
    const loyverseReceipt = {
      store_id: LOYVERSE_CONFIG.STORE_ID,
      employee_id: LOYVERSE_CONFIG.ONLINE_EMPLOYEE_ID,
      receipt_type: 'SALE',
      receipt_date: new Date().toISOString(),
      order: `TABLE-${orderData.table}`,
      source: 'QR_MENU_APP',
      note: `Table ${orderData.table} QR Order${orderData.notes ? ` - ${orderData.notes}` : ''}`,
      line_items: orderData.items.map(item => ({
        variant_id: item.variant_id, // May fail if not real UUID, but that's expected
        quantity: item.quantity,
        price: item.price, // Already in cents
        cost: 0,
        line_note: ''
      })),
      payments: [{
        payment_type_id: LOYVERSE_CONFIG.PAY_AT_COUNTER_ID,
        amount: orderData.total, // In cents
        paid_at: new Date().toISOString()
      }]
    };

    console.log('📋 Prepared Loyverse receipt:', JSON.stringify(loyverseReceipt, null, 2));

    // Send to Loyverse API using OAuth token
    const oauthHeaders = {
      'Content-Type': 'application/json'
    };

    if (accessToken) {
      oauthHeaders['Authorization'] = `Bearer ${accessToken}`;
      console.log('🔐 Using OAuth authentication');
    } else {
      oauthHeaders['Authorization'] = `Bearer ${LOYVERSE_CONFIG.ACCESS_TOKEN}`;
      console.log('⚠️ Using fallback API key');
    }

    const response = await fetch('https://api.loyverse.com/v1.0/receipts', {
      method: 'POST',
      headers: oauthHeaders,
      body: JSON.stringify(loyverseReceipt),
    });

    // Log response details for debugging
    console.log('📨 Loyverse API response status:', response.status);
    console.log('📨 Response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Loyverse API error:', errorText);

      // Return error to the React app
      return {
        statusCode: response.status,
        body: JSON.stringify({
          success: false,
          error: `Loyverse API Error: ${errorText}`,
          receipt: loyverseReceipt // Include for debugging
        }),
      };
    }

    // Success! Parse the response
    const result = await response.json();
    console.log('✅ Receipt created successfully:', result);

    // Verify receipt was actually created by fetching it back
    if (result.receipt_id) {
      try {
        console.log('🔍 Verifying receipt exists...', result.receipt_id);
        const verifyResponse = await fetch(`https://api.loyverse.com/v1.0/receipts/${result.receipt_id}`, {
          headers: {
            'Authorization': `Bearer ${LOYVERSE_CONFIG.ACCESS_TOKEN}`,
          },
        });

        if (verifyResponse.ok) {
          const verifiedReceipt = await verifyResponse.json();
          console.log('✅ Receipt verified in Loyverse:', verifiedReceipt.receipt_id);
        } else {
          console.log('⚠️ Receipt creation acknowledged but couldn\'t verify');
        }
      } catch (verifyError) {
        console.log('⚠️ Could not verify receipt:', verifyError.message);
      }
    }

    // Return success to the React app
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        receipt: result,
        message: 'Order successfully sent to Loyverse POS',
        order_id: `TABLE-${orderData.table}`,
        table: orderData.table,
        total: orderData.total / 100 // Convert back to SAR
      }),
    };

  } catch (error) {
    console.error('❌ Function error:', error.message);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: `Server error: ${error.message}`,
      }),
    };
  }
};
