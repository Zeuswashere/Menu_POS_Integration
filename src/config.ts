// Loyverse API Configuration - UPDATED WITH YOUR WORKING CREDENTIALS ✅

export const LOYVERSE_CONFIG = {
  // Your Loyverse API token - WORKING ✅
  ACCESS_TOKEN: '197b2806872b40c6ac0ffcb67b91bb66',

  // Your store ID - FOUND ✅
  STORE_ID: 'ea4a23fd-5a99-4a30-a3bb-1c079e53fde3',

  // Employee ID for "المالك" (Arabic for Owner) - FOUND ✅
  ONLINE_EMPLOYEE_ID: '21ff9f20-d93b-484f-9146-3d05dc39d823',

  // Payment type ID for "Payment Pending (QR)" - FOUND ✅
  PAY_AT_COUNTER_ID: '4ae7ede9-025c-4458-9f0b-38a6dc6167ef',
};

// HOW TO GET THESE VALUES:
//
// 1. ACCESS_TOKEN:
//    - Go to Loyverse Dashboard
//    - Settings → API → Access Tokens
//    - Create new token with read/write permissions
//    - Copy the token string
//
// 2. STORE_ID:
//    - Go to Loyverse Dashboard
//    - Settings → Stores
//    - Click on your store, copy the ID from URL or response
//
// 3. EMPLOYEE_ID:
//    - Create new employee in Loyverse called "Online Orders"
//    - Get the employee ID from API or from the employee settings
//
// 4. PAYMENT_TYPE_ID:
//    - Go to Loyverse → Settings → Payment Types
//    - Find or create "Pay at Counter" payment type
//    - Copy the payment type ID
//
// SECURITY NOTE: Never commit real API keys to version control!
