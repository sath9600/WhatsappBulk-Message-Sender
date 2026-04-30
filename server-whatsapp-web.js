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

// Keep the server alive when Puppeteer's Chrome navigates and destroys an
// execution context mid-operation. These errors are recoverable — the
// WhatsApp client will reconnect / retry on the next request.
process.on('uncaughtException', (err) => {
  console.error('⚠️  Uncaught exception (server stays up):', err.message);
});
process.on('unhandledRejection', (reason) => {
  const msg = reason && reason.message ? reason.message : reason;
  console.error('⚠️  Unhandled rejection (server stays up):', msg);
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// WhatsApp Web Client
let whatsappClient = null;
let isClientReady = false;
let qrCodeData = null;
let isSending = false;

// Initialize WhatsApp Web Client
function createClient() {
  console.log('Initializing WhatsApp Web client...');
  const client = new Client({
    authStrategy: new LocalAuth({
      dataPath: '.wwebjs_auth'
    }),
    puppeteer: {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--disable-gpu'
      ]
    },
    webVersionCache: {
      type: 'remote',
      remotePath: 'https://raw.githubusercontent.com/nicekid1/whatsapp-versions/main/versions.json',
    }
  });
  return client;
}

whatsappClient = createClient();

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

// Helper: check if an error is a transient WhatsApp Web page/context error
function isTransientError(error) {
  if (!error || !error.message) return false;
  return (
    error.message.includes('detached Frame') ||
    error.message.includes('Execution context was destroyed') ||
    error.message.includes('Cannot read properties of undefined') ||
    error.message.includes('Session closed') ||
    error.message.includes('Target closed')
  );
}

// Helper: retry a function up to maxRetries times on transient WhatsApp errors
async function retryOnDetachedFrame(fn, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (isTransientError(error) && attempt < maxRetries) {
        const waitMs = 3000 * attempt;
        console.log(`  ⟳ Transient error "${error.message.split('\n')[0]}", waiting ${waitMs / 1000}s then retrying (attempt ${attempt + 1}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, waitMs));
        continue;
      }
      throw error;
    }
  }
}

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

  if (isSending) {
    return res.status(429).json({ 
      error: 'A bulk send is already in progress. Please wait for it to finish.' 
    });
  }

  isSending = true;
  const results = [];
  const errors = [];

  try {
    // Send messages to each phone number
    for (const phoneNumber of phoneNumbers) {
      try {
        // Format phone number (remove + and spaces)
        let formattedNumber = phoneNumber.trim().replace(/[^0-9]/g, '');
        
        // WhatsApp Web uses format: countrycode+number@c.us
        const chatId = `${formattedNumber}@c.us`;

        // Check if number exists on WhatsApp (with retry)
        let isRegistered = false;
        try {
          isRegistered = await retryOnDetachedFrame(
            () => whatsappClient.isRegisteredUser(chatId)
          );
        } catch (checkError) {
          console.warn(`  ⚠ Could not verify ${formattedNumber}, attempting to send anyway...`);
          isRegistered = true; // try to send anyway
        }
        
        if (!isRegistered) {
          errors.push({
            phoneNumber: phoneNumber,
            status: 'failed',
            error: 'Number is not registered on WhatsApp'
          });
          continue;
        }

        // Send message (with retry)
        await retryOnDetachedFrame(
          () => whatsappClient.sendMessage(chatId, message)
        );

        console.log(`  ✅ Sent to ${formattedNumber}`);
        results.push({
          phoneNumber: phoneNumber,
          status: 'sent',
          chatId: chatId
        });

        // Emit progress via socket
        io.emit('sendProgress', {
          current: results.length + errors.length,
          total: phoneNumbers.length,
          lastSent: phoneNumber,
          lastStatus: 'sent'
        });

        // Add delay to avoid rate limiting (2 seconds)
        await new Promise(resolve => setTimeout(resolve, 2000));

      } catch (error) {
        console.error(`  ❌ Error sending to ${phoneNumber}:`, error.message);
        errors.push({
          phoneNumber: phoneNumber,
          status: 'failed',
          error: error.message
        });

        // Emit progress via socket
        io.emit('sendProgress', {
          current: results.length + errors.length,
          total: phoneNumbers.length,
          lastSent: phoneNumber,
          lastStatus: 'failed'
        });

        // If we get too many consecutive transient errors, the client is broken
        const recentErrors = errors.slice(-5);
        if (recentErrors.length >= 5 && recentErrors.every(e =>
          e.error && (
            e.error.includes('detached Frame') ||
            e.error.includes('Execution context was destroyed') ||
            e.error.includes('Cannot read properties of undefined') ||
            e.error.includes('Session closed') ||
            e.error.includes('Target closed')
          )
        )) {
          console.error('  🔴 Too many consecutive transient errors. Client may need restart.');
          isClientReady = false;
          io.emit('disconnected', { message: 'Client connection lost. Please refresh and reconnect.' });
          break;
        }
      }
    }
  } finally {
    isSending = false;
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
