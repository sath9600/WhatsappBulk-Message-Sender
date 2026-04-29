# 📱 WhatsApp Bulk Message Sender

A simple web application to send WhatsApp messages to multiple recipients. **Now available in TWO versions:**

1. **WhatsApp Web Automation** (No API needed - DEFAULT)
2. **Twilio API** (Requires paid API service)

## ✨ Features

- 📤 Send WhatsApp messages to multiple phone numbers at once
- 🎨 Modern and responsive user interface
- 📊 Real-time status tracking for each message
- ⚡ Fast and efficient message delivery
- 🔒 Secure connection
- 📱 QR Code scanning for easy setup (WhatsApp Web version)

## 🚀 Quick Start (WhatsApp Web Version - NO API NEEDED)

### Prerequisites

- Node.js (v14 or higher)
- npm
- WhatsApp on your phone
- Chrome/Chromium browser (automatically installed with package)

### Installation & Usage

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the server**
   ```bash
   npm start
   ```

3. **Open your browser**
   
   Navigate to `http://localhost:3000`

4. **Scan QR Code**
   - A QR code will appear on the screen
   - Open WhatsApp on your phone
   - Go to Settings → Linked Devices → Link a Device
   - Scan the QR code displayed on the web page

5. **Send messages**
   - Once connected, enter phone numbers (one per line) with country code (no + sign)
   - Type your message
   - Click "Send Messages"
   - View results showing successful and failed deliveries

## 📝 Phone Number Format (WhatsApp Web Version)

Phone numbers should include country code WITHOUT the + sign:
- USA: `1234567890` or `11234567890`
- India: `919876543210`
- UK: `447123456789`

**Examples:**
```
919876543210
447123456789
11234567890
```

## ⚠️ Important Notice

**WhatsApp Web Automation Version:**
- Uses browser automation to control WhatsApp Web
- May violate WhatsApp's Terms of Service
- Use at your own risk
- Not recommended for commercial/bulk spam purposes
- WhatsApp may ban accounts that misuse this
- Best for personal use with small batches

**For commercial use, please use the official WhatsApp Business API or Twilio version.**

## 🔄 Alternative: Twilio API Version

If you prefer to use Twilio's official API (paid service):

1. **Switch to Twilio version**
   ```bash
   npm run start:twilio
   ```

2. **Configure Twilio credentials**
   - Copy `.env.example` to `.env`
   - Add your Twilio credentials:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid_here
   TWILIO_AUTH_TOKEN=your_auth_token_here
   TWILIO_WHATSAPP_NUMBER=+14155238886
   ```

3. **Get Twilio credentials**
   - Sign up at [Twilio](https://www.twilio.com/try-twilio)
   - Get $15 free credit
   - Set up WhatsApp Sandbox for testing
   - Use phone numbers in E.164 format (+1234567890)

## 🛠️ Tech Stack

- **Backend:** Node.js, Express.js
- **WhatsApp Web:** whatsapp-web.js, Puppeteer
- **Real-time:** Socket.io
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Alternative API:** Twilio WhatsApp API

## 📋 Available Scripts

- `npm start` - Start WhatsApp Web automation version (default)
- `npm run start:twilio` - Start Twilio API version
- `npm run dev` - Start with auto-reload (development)

## 🔧 API Endpoints

### WhatsApp Web Version

**GET `/api/status`**
```json
{
  "status": "running",
  "connected": true,
  "needsQR": false,
  "message": "WhatsApp is connected and ready"
}
```

**POST `/api/send-messages`**
```json
{
  "phoneNumbers": ["919876543210", "447123456789"],
  "message": "Your message here"
}
```

**POST `/api/logout`** - Disconnect WhatsApp session

## 🐛 Troubleshooting

### QR Code Not Appearing
- Wait a few seconds for initialization
- Refresh the page
- Check server console for errors
- Ensure Chrome/Chromium dependencies are installed

### Messages Not Sending
- Ensure you've scanned the QR code
- Check that phone numbers are in correct format (country code without +)
- Verify numbers are registered on WhatsApp
- Check your internet connection
- Look at server console for detailed errors

### "Authentication Failed"
- Delete `.wwebjs_auth` folder
- Restart server
- Scan QR code again

### Disconnected Randomly
- Keep the web page open while sending
- Don't logout from WhatsApp Web on your phone
- Ensure stable internet connection

### Chrome/Puppeteer Issues on Mac
If you encounter issues with Chromium/Puppeteer:
```bash
# Install Chromium dependencies
npm install puppeteer --force
```

## 📁 Project Structure

```
WhatsApp/
├── server-whatsapp-web.js     # WhatsApp Web automation server
├── server.js                  # Twilio API server
├── package.json
├── .env.example
├── public/
│   ├── index-whatsapp-web.html
│   ├── index.html
│   ├── app-whatsapp-web.js
│   ├── app.js
│   └── styles.css
└── README.md
```

## 💡 Tips

- **Small Batches:** Send to 10-20 numbers at a time
- **Delays:** Built-in 1-second delay between messages
- **Stay Connected:** Keep browser tab open while sending
- **Test First:** Test with 2-3 numbers before bulk sending
- **Personalization:** Modify code to add dynamic content per recipient

## 🔒 Security & Privacy

- Session data stored locally in `.wwebjs_auth/`
- No messages stored on server
- Delete `.wwebjs_auth/` to clear session
- Don't share your session folder

## 📄 License

ISC

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

## ⚖️ Legal Disclaimer

This tool is provided for educational and personal use only. Users are responsible for:
- Complying with WhatsApp's Terms of Service
- Following local regulations regarding bulk messaging
- Respecting recipient privacy and preferences
- Not using for spam or unsolicited messages

The authors are not responsible for any misuse or consequences arising from the use of this software.

## 📞 Support

For technical issues:
- Check the troubleshooting section
- Review server console logs
- Ensure all dependencies are installed

For WhatsApp Web library issues:
- [whatsapp-web.js Documentation](https://github.com/pedroslopez/whatsapp-web.js)

---

**Made with ❤️ for personal and educational use**
