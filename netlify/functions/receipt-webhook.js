// Netlify serverless function to handle Loyverse webhooks for QR order notifications
// This receives instant notifications when QR orders are created and alerts POS staff

exports.handler = async (event, context) => {
  // Only accept POST requests for webhooks
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    console.log('🎣 Webhook received:', new Date().toISOString());

    // Parse webhook payload
    const webhookData = JSON.parse(event.body);
    console.log('📦 Event type:', webhookData.event);
    console.log('📋 Has receipt data:', !!webhookData.data);

    // Validate webhook event
    if (!webhookData.event || !webhookData.data) {
      console.log('⚠️ Invalid webhook payload structure');
      return { statusCode: 400, body: 'OK' };
    }

    const { event: webhookEvent, data: receiptData } = webhookData;

    // Only process receipts.update events for QR orders
    if (webhookEvent === 'receipts.update' &&
        receiptData.source === 'QR_MENU_APP' &&
        receiptData.receipt_type === 'SALE') {

      console.log('🚨 QR ORDER DETECTED! Processing notification...');
      console.log('📄 Receipt #:', receiptData.receipt_number || 'Unknown');

      // Trigger POS alert processing
      await processQrOrderAlert(receiptData);

      console.log('✅ QR order alert processed successfully');
      return { statusCode: 200, body: 'OK' };
    }

    // Ignore non-QR order events
    console.log('📄 Ignored event - not a QR order');
    return { statusCode: 200, body: 'OK' };

  } catch (error) {
    console.error('❌ Webhook processing error:', error.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};

// Process QR order alerts and notify POS staff
async function processQrOrderAlert(receiptData) {
  const notifications = [];

  try {
    // 1. Update original receipt with urgent POS alert metadata
    notifications.push(updateReceiptForPosVisibility(receiptData));

    // 2. Create a separate POS alert notification (if configured)
    if (process.env.CREATE_POS_ALERT_RECEIPTS === 'true') {
      notifications.push(createPosAlertNotification(receiptData));
    }

    // 3. Log alert for monitoring
    console.log('🚨 ALERTING POS STAFF FOR ORDER:', receiptData.receipt_number);

    // Execute all notification methods in parallel
    const results = await Promise.allSettled(notifications);

    console.log('🔔 Notification results:', results.map(r => r.status));

  } catch (error) {
    console.error('❌ Error processing QR order alert:', error.message);
  }
}

// Update the QR receipt with POS-visible alert metadata
async function updateReceiptForPosVisibility(receiptData) {
  try {
    // Extract table number from order field
    const tableMatch = receiptData.order.match(/TABLE-(\d+)/);
    const tableNumber = tableMatch ? tableMatch[1] : 'Unknown';

    // Update receipt note to include urgent POS alert
    const alertNote = `
🚨 ⚡ QR ORDER ALERT - ACTION REQUIRED ⚡ 🚨

⏰ Order Received: ${new Date().toISOString()}
🏷️ Table: ${tableNumber}
📊 Status: URGENT - PROCESS IMMEDIATELY
👤 Customer waiting at table - please acknowledge

Original Notes: ${receiptData.note || 'None'}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔔 POS STAFF: This order requires immediate attention
`;

    const updateData = {
      note: receiptData.note + alertNote
    };

    // Get API credentials
    const ACCESS_TOKEN = process.env.LOYVERSE_ACCESS_TOKEN || '197b2806872b40c6ac0ffcb67b91bb66';
    const LOYVERSE_API_URL = 'https://api.loyverse.com/v1.0';

    // Update the receipt via Loyverse API
    const response = await fetch(`${LOYVERSE_API_URL}/receipts/${receiptData.receipt_number}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Failed to update receipt for POS alert:', errorText);
      throw new Error(`API Error: ${response.status}`);
    }

    console.log('✅ Updated QR receipt with POS alert metadata');

  } catch (error) {
    console.error('❌ Error updating receipt for POS visibility:', error.message);
  }
}

// Create a separate POS alert receipt for additional visibility
async function createPosAlertNotification(qrReceipt) {
  try {
    // Extract table number
    const tableMatch = qrReceipt.order.match(/TABLE-(\d+)/);
    const tableNumber = tableMatch ? tableMatch[1] : qrReceipt.receipt_number;

    // Create alert notification receipt
    const alertReceipt = {
      store_id: qrReceipt.store_id,
      employee_id: process.env.POS_ALERT_EMPLOYEE_ID || '21ff9f20-d93b-484f-9146-3d05dc39d823',
      receipt_type: 'SALE',
      receipt_date: new Date().toISOString(),
      order: `ALERT-QR-${qrReceipt.receipt_number}`,
      source: 'POS_QR_ALERT_SYSTEM',
      note: `🚨 NEW QR ORDER ALERT 🚨

Original Order: ${qrReceipt.receipt_number}
Table: ${tableNumber}
Time: ${new Date().toISOString()}

⚡ Process immediately at Loyverse POS!
This alert receipt can be marked as processed.`,
      line_items: [{
        variant_id: process.env.ALERT_ITEM_VARIANT_ID || '202921d3-8ffd-47cc-bc93-532ec656b896', // Sample alert variant
        quantity: 1,
        price: 0,
        cost: 0,
        line_note: 'System notification - no transaction value'
      }],
      payments: [{
        payment_type_id: process.env.ZERO_PAYMENT_TYPE_ID || 'd3a6538c-5bc6-444b-a914-2d3c879cd7f5', // Cash payment type
        amount: 0,
        paid_at: new Date().toISOString()
      }]
    };

    // Get API credentials
    const ACCESS_TOKEN = process.env.LOYVERSE_ACCESS_TOKEN || '197b2806872b40c6ac0ffcb67b91bb66';
    const LOYVERSE_API_URL = 'https://api.loyverse.com/v1.0';

    // Create alert receipt
    const response = await fetch(`${LOYVERSE_API_URL}/receipts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(alertReceipt)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Failed to create POS alert receipt:', errorText);
      throw new Error(`API Error: ${response.status}`);
    }

    const alertReceiptResponse = await response.json();
    console.log('✅ Created POS alert receipt:', alertReceiptResponse.receipt_number);

  } catch (error) {
    console.error('❌ Error creating POS alert notification:', error.message);
  }
}
