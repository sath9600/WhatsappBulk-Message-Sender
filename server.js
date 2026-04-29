const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Twilio Configuration (for WhatsApp)
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER;

let twilioClient = null;

// Initialize Twilio client if credentials are available
if (accountSid && authToken) {
  const twilio = require('twilio');
  twilioClient = twilio(accountSid, authToken);
}

// Route to serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Route to check API status
app.get('/api/status', (req, res) => {
  const isConfigured = !!(accountSid && authToken && twilioWhatsAppNumber);
  res.json({
    status: 'running',
    configured: isConfigured,
    message: isConfigured 
      ? 'WhatsApp API is configured and ready' 
      : 'WhatsApp API not configured. Please set up your .env file'
  });
});

// Route to send bulk WhatsApp messages
app.post('/api/send-messages', async (req, res) => {
  const { phoneNumbers, message } = req.body;

  // Validate input
  if (!phoneNumbers || !Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
    return res.status(400).json({ 
      error: 'Please provide an array of phone numbers' 
    });
  }

  if (!message || message.trim() === '') {
    return res.status(400).json({ 
      error: 'Please provide a message to send' 
    });
  }

  // Check if Twilio is configured
  if (!twilioClient) {
    return res.status(500).json({ 
      error: 'WhatsApp API not configured. Please set up your .env file with Twilio credentials',
      demo: true
    });
  }

  const results = [];
  const errors = [];

  // Send messages to each phone number
  for (const phoneNumber of phoneNumbers) {
    try {
      // Format phone number (should be in E.164 format, e.g., +1234567890)
      const formattedNumber = phoneNumber.trim().startsWith('+') 
        ? phoneNumber.trim() 
        : `+${phoneNumber.trim()}`;

      const messageResult = await twilioClient.messages.create({
        body: message,
        from: `whatsapp:${twilioWhatsAppNumber}`,
        to: `whatsapp:${formattedNumber}`
      });

      results.push({
        phoneNumber: formattedNumber,
        status: 'sent',
        sid: messageResult.sid
      });
    } catch (error) {
      errors.push({
        phoneNumber: phoneNumber,
        status: 'failed',
        error: error.message
      });
    }
  }

  res.json({
    success: true,
    sent: results.length,
    failed: errors.length,
    results: results,
    errors: errors
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`WhatsApp Bulk Message Sender is ready!`);
  
  if (!accountSid || !authToken || !twilioWhatsAppNumber) {
    console.log('\n⚠️  WARNING: Twilio credentials not configured!');
    console.log('Please create a .env file with your Twilio credentials.');
  }
});
