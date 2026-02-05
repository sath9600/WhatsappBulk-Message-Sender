// Connect to Socket.IO
const socket = io();

// DOM elements
const statusElement = document.getElementById('status');
const statusText = document.getElementById('status-text');
const qrSection = document.getElementById('qrSection');
const qrCode = document.getElementById('qrCode');
const messageSection = document.getElementById('messageSection');
const messageForm = document.getElementById('messageForm');
const sendBtn = document.getElementById('sendBtn');
const logoutBtn = document.getElementById('logoutBtn');

// Socket.IO event listeners
socket.on('qr', (qrData) => {
    console.log('QR Code received');
    statusElement.classList.remove('connected', 'error');
    statusElement.classList.add('warning');
    statusText.textContent = 'Scan QR Code';
    
    qrCode.src = qrData;
    qrSection.style.display = 'block';
    messageSection.style.display = 'none';
});

socket.on('authenticated', (data) => {
    console.log('Authenticated:', data.message);
    statusText.textContent = 'Authenticating...';
});

socket.on('ready', (data) => {
    console.log('Ready:', data.message);
    statusElement.classList.remove('error', 'warning');
    statusElement.classList.add('connected');
    statusText.textContent = 'Connected & Ready';
    
    qrSection.style.display = 'none';
    messageSection.style.display = 'block';
});

socket.on('auth_failure', (data) => {
    console.error('Authentication failed:', data.message);
    statusElement.classList.remove('connected', 'warning');
    statusElement.classList.add('error');
    statusText.textContent = 'Authentication Failed';
    alert('Authentication failed: ' + data.message);
});

socket.on('disconnected', (data) => {
    console.log('Disconnected:', data.message);
    statusElement.classList.remove('connected', 'warning');
    statusElement.classList.add('error');
    statusText.textContent = 'Disconnected';
    
    messageSection.style.display = 'none';
    qrSection.style.display = 'none';
});

// Check initial status
async function checkStatus() {
    try {
        const response = await fetch('/api/status');
        const data = await response.json();
        
        if (data.connected) {
            statusElement.classList.add('connected');
            statusText.textContent = 'Connected & Ready';
            messageSection.style.display = 'block';
        } else if (data.needsQR) {
            statusText.textContent = 'Loading QR Code...';
            // QR will be received via socket
        } else {
            statusText.textContent = data.message || 'Initializing...';
        }
    } catch (error) {
        statusElement.classList.add('error');
        statusText.textContent = 'Server Error';
    }
}

// Character counter for message
const messageTextarea = document.getElementById('message');
const charCount = document.getElementById('charCount');

messageTextarea.addEventListener('input', () => {
    const length = messageTextarea.value.length;
    charCount.textContent = `${length} character${length !== 1 ? 's' : ''}`;
});

// Handle form submission
const btnText = sendBtn.querySelector('.btn-text');
const btnLoader = sendBtn.querySelector('.btn-loader');

messageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Get form data
    const phoneNumbersText = document.getElementById('phoneNumbers').value;
    const message = document.getElementById('message').value;
    
    // Parse phone numbers (split by newline and filter empty lines)
    const phoneNumbers = phoneNumbersText
        .split('\n')
        .map(num => num.trim())
        .filter(num => num.length > 0);
    
    if (phoneNumbers.length === 0) {
        alert('Please enter at least one phone number');
        return;
    }
    
    // Disable button and show loader
    sendBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline';
    
    try {
        const response = await fetch('/api/send-messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phoneNumbers,
                message
            })
        });
        
        const data = await response.json();
        
        if (data.error) {
            if (data.needsQR) {
                alert('Error: ' + data.error + '\n\nPlease scan the QR code first.');
            } else {
                alert('Error: ' + data.error);
            }
        } else {
            // Show results
            displayResults(data);
        }
    } catch (error) {
        alert('Error sending messages: ' + error.message);
    } finally {
        // Re-enable button
        sendBtn.disabled = false;
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
    }
});

// Display results
function displayResults(data) {
    const resultsDiv = document.getElementById('results');
    const successCount = document.getElementById('successCount');
    const errorCount = document.getElementById('errorCount');
    const resultsList = document.getElementById('resultsList');
    
    // Update counts
    successCount.textContent = data.sent;
    errorCount.textContent = data.failed;
    
    // Clear previous results
    resultsList.innerHTML = '';
    
    // Add successful sends
    data.results.forEach(result => {
        const item = document.createElement('div');
        item.className = 'result-item success';
        item.innerHTML = `
            <div>
                <div class="result-phone">${result.phoneNumber}</div>
                <div class="result-sid" style="font-size: 0.75rem; color: #6b7280; margin-top: 2px;">Chat ID: ${result.chatId}</div>
            </div>
            <span class="result-status">✓ Sent</span>
        `;
        resultsList.appendChild(item);
    });
    
    // Add failed sends
    data.errors.forEach(error => {
        const item = document.createElement('div');
        item.className = 'result-item error';
        item.innerHTML = `
            <div>
                <div class="result-phone">${error.phoneNumber}</div>
                <div class="result-error">${error.error}</div>
            </div>
            <span class="result-status">✗ Failed</span>
        `;
        resultsList.appendChild(item);
    });
    
    // Show results section
    resultsDiv.style.display = 'block';
    
    // Scroll to results
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Logout button
logoutBtn.addEventListener('click', async () => {
    if (!confirm('Are you sure you want to disconnect WhatsApp?')) {
        return;
    }
    
    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Disconnected successfully. Please refresh the page to reconnect.');
            location.reload();
        }
    } catch (error) {
        alert('Error disconnecting: ' + error.message);
    }
});

// Add CSS for warning status
const style = document.createElement('style');
style.textContent = `
    .status.warning .status-dot {
        background: #f59e0b;
    }
    .btn-secondary:hover {
        opacity: 0.9;
    }
`;
document.head.appendChild(style);

// Initialize
checkStatus();
