// API utility functions to work with Netlify functions

export interface OrderData {
  table: string;
  items: Array<{
    variant_id: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  total: number;
  notes: string;
  timestamp: string;
}

export const submitOrder = async (orderData: OrderData): Promise<any> => {
  try {
    // Check if running locally (localhost) or on Netlify
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    if (isLocalhost) {
      console.log('🏠 Running locally - calling Loyverse directly:', orderData);
      return await submitOrderDirectly(orderData);
    } else {
      console.log('🌐 Running on Netlify - using serverless function:', orderData);
      return await submitOrderViaFunction(orderData);
    }
  } catch (error) {
    console.error('❌ Order submission failed:', (error as Error).message);
    throw error;
  }
};

// Direct Loyverse API call (for local development)
const submitOrderDirectly = async (orderData: OrderData): Promise<any> => {
  console.log('🔄 Sending order directly to Loyverse:', JSON.stringify(orderData, null, 2));

  // Use config values
  const store_id = 'ea4a23fd-5a99-4a30-a3bb-1c079e53fde3';
  const employee_id = '21ff9f20-d93b-484f-9146-3d05dc39d823';
  const pay_at_counter_id = '4ae7ede9-025c-4458-9f0b-38a6dc6167ef';
  const access_token = '197b2806872b40c6ac0ffcb67b91bb66';

  // Prepare Loyverse receipt
  const loyverseReceipt = {
    store_id,
    employee_id,
    receipt_type: 'SALE',
    receipt_date: new Date().toISOString(),
    order: `TABLE-${orderData.table}`,
    source: 'QR_MENU_APP',
    note: `Table ${orderData.table} QR Order${orderData.notes ? ` - Notes: ${orderData.notes}` : ''}`,
    line_items: orderData.items.map(item => ({
      variant_id: item.variant_id,
      quantity: item.quantity,
      price: item.price,
      cost: 0,
      line_note: ''
    })),
    payments: [{
      payment_type_id: pay_at_counter_id,
      amount: orderData.total,
      paid_at: new Date().toISOString()
    }]
  };

  const LOYVERSE_API_URL = 'https://api.loyverse.com/v1.0/receipts';

  const response = await fetch(LOYVERSE_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(loyverseReceipt),
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('❌ Loyverse API Error:', errorData);
    throw new Error(`Loyverse API Error ${response.status}: ${errorData}`);
  }

  const result = await response.json();
  console.log('✅ SUCCESS! Order confirmed:', result);
  return result;
};

// Netlify function call (for production)
const submitOrderViaFunction = async (orderData: OrderData): Promise<any> => {
  const response = await fetch('/api/create-receipt', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderData),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error: ${response.status} - ${errorText}`);
  }

  const result = await response.json();
  console.log('✅ Order processed successfully:', result);
  return result;
};

// Configuration for Loyverse API (will be used by Netlify function)
export const LOYVERSE_API_BASE = 'https://api.loyverse.com/v1.0';

export const getLoyverseConfigs = async (): Promise<{
  store_id: string;
  employee_id: string;
  pay_at_counter_id: string;
}> => {
  // This could fetch from environment variables or a config endpoint
  return {
    store_id: 'ea4a23fd-5a99-4a30-a3bb-1c079e53fde3',
    employee_id: '21ff9f20-d93b-484f-9146-3d05dc39d823',
    pay_at_counter_id: '4ae7ede9-025c-4458-9f0b-38a6dc6167ef',
  };
};
