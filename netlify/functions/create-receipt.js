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

    // Transform order data into Loyverse receipt format that appears as OPEN ORDER in KDS
    // Try to create it as an unpaid/open order by using dining option or withholding payment
    const loyverseReceipt = {
      store_id: LOYVERSE_CONFIG.STORE_ID,
      employee_id: LOYVERSE_CONFIG.ONLINE_EMPLOYEE_ID,
      receipt_type: 'SALE',
      receipt_date: new Date().toISOString(),
      order: `QR_TABLE_${orderData.table}`,
      source: 'QR_MENU_OPEN', // Different source for open orders
      dining_option: 'TAKEAWAY', // KDS shows takeaway orders in pending section
      note: `🚨 OPEN QR ORDER - Table ${orderData.table}
📱 Status: WAITING PROCESSING
⚡ Process immediately - customer at table
${orderData.notes ? `Notes: ${orderData.notes}` : ''}

🔄 To complete: Process in Loyverse POS/KDS and apply payment`,
      line_items: orderData.items.map(item => ({
        variant_id: item.variant_id,
        quantity: item.quantity,
        price: item.price, // In cents
        cost: 0,
        line_note: 'QR ORDER ITEM'
      })),
      // NO PAYMENT - this should create an unpaid/open order that appears in KDS
      // payments: [] // Empty array to create unpaid order
      payments: [{
        payment_type_id: LOYVERSE_CONFIG.PAY_AT_COUNTER_ID,
        amount: 0, // No payment yet - makes it open/unpaid
        paid_at: null // No payment time - indicates pending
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

    // IMMEDIATELY CREATE ALERT RECEIPT FOR STAFF NOTIFICATION
    // This creates a second receipt that's highly visible and alerts staff
    try {
      console.log('🚨 Creating immediate ALERT receipt for staff notification...');

      const alertReceipt = {
        store_id: loyverseReceipt.store_id,
        employee_id: loyverseReceipt.employee_id,
        receipt_type: 'SALE',
        receipt_date: new Date().toISOString(),
        order: `ALERT-${result.receipt_number}`,
        source: 'QR_ALERT_SYSTEM',
        note: `🚨 QR ORDER ALERT - RECEIPT ${result.receipt_number} 🚨

NEW QR ORDER - PROCESS IMMEDIATELY!
Table: ${tableNumber}
Items: ${orderData.items.length} items
Total: ${orderData.total / 100} SAR
Customer: Waiting at table
Order Time: ${new Date().toLocaleTimeString()}
Status: ✅ UNPAID - NEEDS PROCESSING

⚡ Go to Loyverse POS/KDS now!`,
        line_items: [{
          variant_id: '202921d3-8ffd-47cc-bc93-532ec656b896',
          quantity: 1,
          price: 1, // 0.01 SAR alert fee
          cost: 0,
          line_note: 'SYSTEM ALERT NOTIFICATION'
        }],
        payments: [{
          payment_type_id: LOYVERSE_CONFIG.PAY_AT_COUNTER_ID,
          amount: 0, // No payment - makes it clearly an unpaid alert
          paid_at: null
        }]
      };

      const alertResponse = await fetch('https://api.loyverse.com/v1.0/receipts', {
        method: 'POST',
        headers: oauthHeaders,
        body: JSON.stringify(alertReceipt)
      });

      if (alertResponse.ok) {
        const alertResult = await alertResponse.json();
        console.log('✅ ALERT receipt created:', alertResult.receipt_number);
        console.log('🔥 ALERT RECEIPT:', `${alertResult.receipt_number} for order #${result.receipt_number}`);
      } else {
        const alertError = await alertResponse.text();
        console.log('⚠️ Alert receipt creation failed:', alertError);
      }

    } catch (alertError) {
      console.log('⚠️ Could not create alert receipt:', alertError.message);
    }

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
