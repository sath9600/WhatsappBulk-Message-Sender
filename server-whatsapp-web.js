const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// WhatsApp Web Client
let whatsappClient = null;
let isClientReady = false;
let qrCodeData = null;

// Initialize WhatsApp Web Client
console.log('Initializing WhatsApp Web client...');
whatsappClient = new Client({
  authStrategy: new LocalAuth({
    dataPath: '.wwebjs_auth'
  }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

// QR Code event
whatsappClient.on('qr', async (qr) => {
  console.log('QR Code received, please scan with your WhatsApp mobile app');
  qrCodeData = await qrcode.toDataURL(qr);
  io.emit('qr', qrCodeData);
});

// Ready event
whatsappClient.on('ready', () => {
  console.log('✅ WhatsApp client is ready!');
  isClientReady = true;
  qrCodeData = null;
  io.emit('ready', { message: 'WhatsApp is connected and ready!' });
});

// Authenticated event
whatsappClient.on('authenticated', () => {
  console.log('✅ WhatsApp authenticated successfully');
  io.emit('authenticated', { message: 'Authenticated successfully!' });
});

// Authentication failure event
whatsappClient.on('auth_failure', (msg) => {
  console.error('❌ Authentication failure:', msg);
  isClientReady = false;
  io.emit('auth_failure', { message: 'Authentication failed: ' + msg });
});

// Disconnected event
whatsappClient.on('disconnected', (reason) => {
  console.log('⚠️ WhatsApp client disconnected:', reason);
  isClientReady = false;
  io.emit('disconnected', { message: 'Disconnected: ' + reason });
});

// Initialize the client
whatsappClient.initialize();

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New client connected');
  
  // Send current status to newly connected client
  if (qrCodeData) {
    socket.emit('qr', qrCodeData);
  } else if (isClientReady) {
    socket.emit('ready', { message: 'WhatsApp is connected and ready!' });
  }
  
  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Route to serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index-whatsapp-web.html'));
});

// Route to check API status
app.get('/api/status', (req, res) => {
  res.json({
    status: 'running',
    connected: isClientReady,
    needsQR: !!qrCodeData,
    message: isClientReady 
      ? 'WhatsApp is connected and ready' 
      : qrCodeData 
        ? 'Please scan QR code to connect'
        : 'Initializing WhatsApp Web client...'
  });
});

// Route to get QR code
app.get('/api/qr', (req, res) => {
  if (qrCodeData) {
    res.json({ qr: qrCodeData });
  } else if (isClientReady) {
    res.json({ message: 'Already connected' });
  } else {
    res.json({ message: 'QR code not ready yet' });
  }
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

  // Check if WhatsApp is connected
  if (!isClientReady) {
    return res.status(500).json({ 
      error: 'WhatsApp is not connected. Please scan the QR code first.',
      needsQR: true
    });
  }

  const results = [];
  const errors = [];

  // Send messages to each phone number
  for (const phoneNumber of phoneNumbers) {
    try {
      // Format phone number (remove + and spaces)
      let formattedNumber = phoneNumber.trim().replace(/[^0-9]/g, '');
      
      // Add country code if not present (assuming format is correct)
      // WhatsApp Web uses format: countrycode+number@c.us
      const chatId = `${formattedNumber}@c.us`;

      // Check if number exists on WhatsApp
      const isRegistered = await whatsappClient.isRegisteredUser(chatId);
      
      if (!isRegistered) {
        errors.push({
          phoneNumber: phoneNumber,
          status: 'failed',
          error: 'Number is not registered on WhatsApp'
        });
        continue;
      }

      // Send message
      await whatsappClient.sendMessage(chatId, message);

      results.push({
        phoneNumber: phoneNumber,
        status: 'sent',
        chatId: chatId
      });

      // Add a small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      console.error(`Error sending to ${phoneNumber}:`, error);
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

// Route to logout/disconnect
app.post('/api/logout', async (req, res) => {
  try {
    await whatsappClient.logout();
    isClientReady = false;
    qrCodeData = null;
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
server.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════════════════════╗`);
  console.log(`║  WhatsApp Bulk Message Sender (WhatsApp Web Version)  ║`);
  console.log(`╚════════════════════════════════════════════════════════╝`);
  console.log(`\n🌐 Server running at: http://localhost:${PORT}`);
  console.log(`📱 Please open the URL and scan the QR code with WhatsApp\n`);
  console.log(`⚠️  IMPORTANT NOTICE:`);
  console.log(`   This version uses WhatsApp Web automation which may`);
  console.log(`   violate WhatsApp's Terms of Service. Use at your own risk.`);
  console.log(`   For commercial use, consider the official WhatsApp Business API.\n`);
});
