// Netlify function to handle OAuth callback and exchange code for tokens
// This receives the authorization code and exchanges it for access/refresh tokens

exports.handler = async (event, context) => {
  const { code, state, error } = event.queryStringParameters || {};

  console.log('📩 OAuth callback received');
  console.log('Code:', code ? 'Present' : 'Missing');
  console.log('State:', state);
  console.log('Error:', error);

  // Handle errors from Loyverse
  if (error) {
    console.error('OAuth error:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'OAuth authorization failed', details: error })
    };
  }

  // Validate required parameters
  if (!code) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Authorization code missing' })
    };
  }

  // Loyverse OAuth configuration with your real app credentials
  const LOYVERSE_OAUTH = {
    CLIENT_ID: process.env.LOYVERSE_CLIENT_ID || 'gEl0aG7Bzm8rhOemFP21',     // Your real Loyverse App ID
    CLIENT_SECRET: process.env.LOYVERSE_CLIENT_SECRET || 'kjePmOoLcscrfEA0tim81DK6OIOtgOaZXLckL1H8cUInWgAEivLDyQ==', // Your real App Secret
    REDIRECT_URI: process.env.NODE_ENV === 'development'
      ? 'http://localhost:8888/.netlify/functions/oauth-callback'
      : `${process.env.URL || 'https://69012f2313831582bba6443e--neon-panda-907890.netlify.app'}/.netlify/functions/oauth-callback`
  };

  try {
    // Exchange authorization code for access token
    console.log('🔄 Exchanging authorization code for access token...');

    const tokenRequest = new URLSearchParams({
      client_id: LOYVERSE_OAUTH.CLIENT_ID,
      client_secret: LOYVERSE_OAUTH.CLIENT_SECRET,
      redirect_uri: LOYVERSE_OAUTH.REDIRECT_URI,
      code: code,
      grant_type: 'authorization_code'
    });

    const tokenResponse = await fetch('https://api.loyverse.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: tokenRequest.toString()
    });

    if (!tokenResponse.ok) {
      console.error('Token exchange failed:', await tokenResponse.text());
      throw new Error('Failed to exchange authorization code for tokens');
    }

    const tokens = await tokenResponse.json();
    console.log('✅ OAuth tokens received!');
    console.log('Access token expires in:', tokens.expires_in, 'seconds');
    console.log('Refresh token:', tokens.refresh_token ? 'Present' : 'Missing');

    // Try to get merchant info (optional verification)
    let merchantInfo = null;
    try {
      merchantInfo = await getMerchantInfo(tokens.access_token);
      console.log('🏪 Authenticated as merchant:', merchantInfo.business_name);
      console.log('📧 Email:', merchantInfo.email);
    } catch (error) {
      console.log('⚠️ Could not get merchant info (may be scope issue):', error.message);
      // Still proceed with OAuth - tokens are valid
    }

    // Save tokens (in production, store in secure database)
    // For demo, we'll show them to the user
    const authData = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_in: tokens.expires_in,
      token_type: tokens.token_type,
      scope: tokens.scope,
      merchant_info: merchantInfo
    };

    // Return success page with link back to app
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Set-Cookie': `loyverse_oauth_tokens=${JSON.stringify(authData)}; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`
      },
      body: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>تم الربط بنجاح - Pastries Lovers</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            margin: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .success-container {
            background: white;
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 500px;
            width: 90%;
        }
        .success-icon {
            font-size: 80px;
            color: #10b981;
            margin-bottom: 20px;
        }
        .title {
            color: #1f2937;
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 16px;
        }
        .subtitle {
            color: #6b7280;
            font-size: 16px;
            margin-bottom: 30px;
            line-height: 1.6;
        }
        .merchant-info {
            background: #f8fafc;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 30px;
            border: 1px solid #e2e8f0;
        }
        .back-button {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 25px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
            transition: transform 0.2s;
            text-decoration: none;
            display: inline-block;
        }
        .back-button:hover {
            transform: translateY(-2px);
        }
    </style>
</head>
<body>
    <div class="success-container">
        <div class="success-icon">🏪</div>
        <h1 class="title">تم الربط بنجاح!</h1>
        <p class="subtitle">
            تم ربط قائمة الطعام بنجاح بحسابك في Loyverse. ستظهر الطلبات الآن مباشرة في المدخل الخاص بك.
        </p>

        ${authData.merchant_info ? `
        <div class="merchant-info">
            <h3>ℹ️ معلومات الربط</h3>
            <p><strong>🏪 الشركة:</strong> ${authData.merchant_info.business_name}</p>
            <p><strong>📧 البريد الإلكتروني:</strong> ${authData.merchant_info.email}</p>
        </div>
        ` : ''}

        <a href="/" class="back-button">
            🏠 العودة إلى القائمة
        </a>
    </div>

    <script>
        // Save tokens to localStorage for the app to use
        const tokens = ${JSON.stringify({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          expires_in: tokens.expires_in,
          scope: tokens.scope
        })};
        localStorage.setItem('loyverse_oauth_tokens', JSON.stringify(tokens));

        // Auto-redirect after 5 seconds
        setTimeout(() => {
          window.location.href = '/';
        }, 5000);
    </script>
</body>
</html>`
    };

  } catch (tokenError) {
    console.error('❌ OAuth callback error:', tokenError.message);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to complete OAuth authorization',
        details: tokenError.message
      })
    };
  }
};

// Helper function to verify tokens by getting merchant info
async function getMerchantInfo(accessToken) {
  const response = await fetch('https://api.loyverse.com/v1.0/merchant', {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to get merchant info');
  }

  return response.json();
}
