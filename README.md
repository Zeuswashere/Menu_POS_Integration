# 🧁 QR Restaurant Menu with POS Alerts

A beautiful bilingual (Arabic/English) QR-based restaurant menu system that creates instant POS notifications for wait staff.

## 🌟 Features

- **📱 QR Table-Based Ordering**: Customer scans QR code → selects items → places order
- **🔔 Instant POS Alerts**: Serverless webhooks notify staff immediately via enhanced receipts
- **🌍 Bilingual UI**: Arabic RTL support with professional design
- **⚡ Real-time Updates**: Menu syncs with Loyverse inventory and prices
- **📊 No Extra Apps Needed**: Customers use menu app, staff use Loyverse POS
- **🔧 Production Ready**: Netlify deployment with environment configuration

## 🚀 Quick Start

### Development Setup

```bash
# Install dependencies
npm install

# Start development server
npm start

# Visit http://localhost:3000?table=1 to test table order
```

### Production Deployment

```bash
# Run from project root directory
./build_and_deploy_production.sh

# Or manually:
cd menu-app
npm install
npm run build
netlify deploy --prod
```

## 🏗️ System Architecture

```
Customer → QR Code → Menu App (React) → Loyverse API → Webhook → POS Alerts
                ↓
            Receipt Created
                ↓
           Instant Notification
                ↓
        Staff Sees Alert in POS
```

## ⚙️ Configuration

### Environment Variables (Netlify)

```toml
# menu-app/netlify.toml
[build.environment]
NODE_VERSION = "18.17.0"
LOYVERSE_ACCESS_TOKEN = "your-api-token"

# POS Alert Features
CREATE_POS_ALERT_RECEIPTS = "false"  # Enable separate alert receipts
POS_ALERT_EMPLOYEE_ID = "21ff9f20-d93b-484f-9146-3d05dc39d823"
```

### Webhook Setup

1. **Login**: Go to [r.loyverse.com/dashboard](https://r.loyverse.com/dashboard)
2. **Settings** → **Advanced** → **API**
3. **Create Webhook**:
   - URL: `https://your-app-name.netlify.app/api/receipt-webhook`
   - Event: `receipts.update`
   - Status: `Active`

For complete setup instructions, see `../WEBHOOK_SETUP_GUIDE.md`

## 🧪 Testing

### Test Webhook Alerts

```bash
# Test webhook functionality
node ../test_webhook_alert.js https://your-app-name.netlify.app
```

### Place Test Order

1. Visit your deployed menu: `https://your-app-name.netlify.app?table=TEST`
2. Add items to cart
3. Place order
4. Check Loyverse POS for instant alert notifications

### Expected Behavior

- ✅ **Customer**: Places order, sees confirmation
- ✅ **POS Staff**: Sees enhanced receipt with urgent alerts immediately
- ✅ **No Polling Required**: Real-time webhook notifications
- ✅ **No Extra Apps**: Everything works in existing Loyverse POS

## 🔧 Development Scripts

```bash
# Standard React commands
npm start          # Development server
npm run build      # Production build
npm test           # Run tests
npm run eject      # Eject from CRA (not recommended)
```

## 📁 Project Structure

```
menu-app/
├── src/
│   ├── App.tsx           # Main menu interface
│   ├── utils/
│   │   └── api.ts        # Loyverse API integration
│   └── config.ts         # App configuration
├── netlify/
│   └── functions/        # Serverless functions
│       ├── create-receipt.js    # Order submission
│       ├── get-menu.js          # Menu fetching
│       └── receipt-webhook.js   # POS alert webhook
├── build/                # Production build output
└── netlify.toml         # Deployment configuration
```

## 🌐 Live URLs

After deployment, you'll have:
- **Menu App**: `https://your-app-name.netlify.app`
- **Webhook Endpoint**: `https://your-app-name.netlify.app/api/receipt-webhook`
- **Table Order**: `https://your-app-name.netlify.app?table=N`

## 🐛 Troubleshooting

### Webhook Not Working
- Check Netlify function logs: Dashboard → Functions → receipt-webhook
- Verify webhook URL in Loyverse business dashboard
- Test webhook: `node test_webhook_alert.js <your-url>`

### Orders Not Appearing
- Check Loyverse API tokens in `netlify.toml`
- Verify `source: 'QR_MENU_APP'` in receipt creation
- Check function logs for API errors

### POS Not Seeing Alerts
- Verify webhook is configured for `receipts.update` event
- Check that receipt has `source: 'QR_MENU_APP'`
- Look for updated receipt notes with alert banners

## 📞 Support

- **API Documentation**: Loyverse API docs in project embeddings
- **Issues**: Check Netlify and Loyverse logs
- **Production Help**: See `../WEBHOOK_SETUP_GUIDE.md`

---

**🎉 Happy Ordering! May your customers and staff both be delighted!**
