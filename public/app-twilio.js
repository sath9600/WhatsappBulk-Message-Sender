// Check API status on page load
async function checkStatus() {
    try {
        const response = await fetch('/api/status');
        const data = await response.json();
        
        const statusElement = document.getElementById('status');
        const statusText = document.getElementById('status-text');
        
        if (data.configured) {
            statusElement.classList.add('connected');
            statusText.textContent = 'Connected & Ready';
        } else {
            statusElement.classList.add('error');
            statusText.textContent = 'Not Configured';
        }
    } catch (error) {
        const statusElement = document.getElementById('status');
        const statusText = document.getElementById('status-text');
        statusElement.classList.add('error');
        statusText.textContent = 'Server Offline';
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
const messageForm = document.getElementById('messageForm');
const sendBtn = document.getElementById('sendBtn');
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
            if (data.demo) {
                alert('Demo Mode: ' + data.error + '\n\nIn demo mode, no actual messages are sent. Please configure your Twilio credentials to send real messages.');
                showDemoResults(phoneNumbers);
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
                <div class="result-sid" style="font-size: 0.75rem; color: #6b7280; margin-top: 2px;">SID: ${result.sid}</div>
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

// Show demo results when API is not configured
function showDemoResults(phoneNumbers) {
    const demoData = {
        sent: phoneNumbers.length,
        failed: 0,
        results: phoneNumbers.map(num => ({
            phoneNumber: num,
            status: 'sent',
            sid: 'DEMO' + Math.random().toString(36).substring(7).toUpperCase()
        })),
        errors: []
    };
    
    displayResults(demoData);
}

// Initialize
checkStatus();
