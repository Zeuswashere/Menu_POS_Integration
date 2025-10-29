// Netlify function to initiate OAuth authorization with Loyverse
// This redirects the user to Loyverse OAuth authorization page

exports.handler = async (event, context) => {
  // Loyverse OAuth configuration with your real app credentials
  const LOYVERSE_OAUTH = {
    CLIENT_ID: process.env.LOYVERSE_CLIENT_ID || 'gEl0aG7Bzm8rhOemFP21', // Your real Loyverse App ID
    REDIRECT_URI: process.env.NODE_ENV === 'development'
      ? 'http://localhost:8888/.netlify/functions/oauth-callback'
      : `${process.env.URL || 'https://69012f2313831582bba6443e--neon-panda-907890.netlify.app'}/.netlify/functions/oauth-callback`,
    SCOPE: 'RECEIPTS_READ RECEIPTS_WRITE ITEMS_READ EMPLOYEES_READ PAYMENT_TYPES_READ STORES_READ MERCHANT_READ'
  };

  // Generate random state for security
  const state = Math.random().toString(36).substring(2);

  // Build Loyverse authorization URL
  const authorizeUrl = new URL('https://api.loyverse.com/oauth/authorize');
  authorizeUrl.searchParams.set('client_id', LOYVERSE_OAUTH.CLIENT_ID);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('redirect_uri', LOYVERSE_OAUTH.REDIRECT_URI);
  authorizeUrl.searchParams.set('scope', LOYVERSE_OAUTH.SCOPE);
  authorizeUrl.searchParams.set('state', state);

  console.log('🔐 Initiating Loyverse OAuth authorization');
  console.log('Client ID:', LOYVERSE_OAUTH.CLIENT_ID);
  console.log('Redirect URI:', LOYVERSE_OAUTH.REDIRECT_URI);
  console.log('Scopes:', LOYVERSE_OAUTH.SCOPE);

  // Redirect to Loyverse authorization page
  return {
    statusCode: 302,
    headers: {
      'Location': authorizeUrl.toString()
    }
  };
};
