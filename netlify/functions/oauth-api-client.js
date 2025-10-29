// OAuth-authenticated API client for Loyverse
// This handles token refresh and authenticated API calls

class LoyverseOAuthAPIClient {
  constructor() {
    this.tokens = null;
    this.baseUrl = 'https://api.loyverse.com/v1.0';
  }

  // Initialize with tokens (would come from database in production)
  setTokens(accessToken, refreshToken, expiresIn) {
    this.tokens = {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: expiresIn,
      expires_at: Date.now() + (expiresIn * 1000)
    };
  }

  // Make authenticated API request with token refresh
  async makeRequest(endpoint, options = {}) {
    // Check if token needs refresh
    if (this.isTokenExpired()) {
      console.log('🔄 Access token expired, refreshing...');
      await this.refreshAccessToken();
    }

    const authOptions = {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.tokens.access_token}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, authOptions);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    return response.json();
  }

  // Check if access token is expired
  isTokenExpired() {
    if (!this.tokens?.expires_at) return true;
    return Date.now() >= (this.tokens.expires_at - 60000); // 1 minute buffer
  }

  // Refresh access token using refresh token
  async refreshAccessToken() {
    if (!this.tokens?.refresh_token) {
      throw new Error('No refresh token available');
    }

    console.log('🔄 Refreshing OAuth access token...');

    const tokenRequest = new URLSearchParams({
      client_id: process.env.LOYVERSE_CLIENT_ID || 'gEl0aG7Bzm8rhOemFP21',     // Your real Loyverse App ID
      client_secret: process.env.LOYVERSE_CLIENT_SECRET || 'kjePmOoLcscrfEA0tim81DK6OIOtgOaZXLckL1H8cUInWgAEivLDyQ==', // Your real App Secret
      refresh_token: this.tokens.refresh_token,
      grant_type: 'refresh_token'
    });

    const response = await fetch(`${this.baseUrl.replace('/v1.0', '')}/oauth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: tokenRequest.toString()
    });

    if (!response.ok) {
      throw new Error('Failed to refresh access token');
    }

    const newTokens = await response.json();

    // Update tokens
    this.tokens = {
      access_token: newTokens.access_token,
      refresh_token: newTokens.refresh_token || this.tokens.refresh_token,
      expires_in: newTokens.expires_in,
      expires_at: Date.now() + (newTokens.expires_in * 1000)
    };

    console.log('✅ Access token refreshed successfully');

    // In production, save new tokens to database here
    return this.tokens;
  }

  // API methods with automatic token handling
  async getStores() {
    return this.makeRequest('/stores');
  }

  async getEmployees() {
    return this.makeRequest('/employees');
  }

  async getPaymentTypes() {
    return this.makeRequest('/payment_types');
  }

  async getCategories() {
    return this.makeRequest('/categories');
  }

  async getItems(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.makeRequest(`/items${queryString ? '?' + queryString : ''}`);
  }

  async getInventory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.makeRequest(`/inventory${queryString ? '?' + queryString : ''}`);
  }

  async getReceipts(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.makeRequest(`/receipts${queryString ? '?' + queryString : ''}`);
  }

  async createReceipt(receiptData) {
    return this.makeRequest('/receipts', {
      method: 'POST',
      body: JSON.stringify(receiptData)
    });
  }

  async getMerchant() {
    return this.makeRequest('/merchant');
  }
}

// Export instance that can be used by other functions
const oauthAPIClient = new LoyverseOAuthAPIClient();

exports.OAuthAPIClient = LoyverseOAuthAPIClient;
exports.oauthAPIClient = oauthAPIClient;

// Main handler for testing OAuth API
exports.handler = async (event, context) => {
  console.log('🔐 OAuth API Client test endpoint');

  return {
    statusCode: 200,
    body: JSON.stringify({
      message: 'OAuth API Client ready',
      status: 'initialized',
      usage: {
        endpoint: '/.netlify/functions/oauth-api-client',
        description: 'Use this in your Netlify functions with OAuth tokens',
        example: 'oauthAPIClient.setTokens(accessToken, refreshToken, expiresIn);'
      }
    })
  };
};
