// ==============================================
// POPUP.JS - Control Panel Logic
// ==============================================

console.log('🎛️ Popup opened');

// Load settings and stats when popup opens
document.addEventListener('DOMContentLoaded', async () => {
    console.log('📊 Loading stats...');
    
    // Get stats from background
    chrome.runtime.sendMessage({ type: 'GET_STATS' }, (response) => {
        if (response) {
            document.getElementById('blockedToday').textContent = response.blockedToday || 0;
            document.getElementById('totalBlocked').textContent = response.totalBlocked || 0;
            document.getElementById('sitesCount').textContent = response.sitesCount || 0;
            console.log('✅ Stats loaded:', response);
        }
    });
    
    // Load enabled state
    const settings = await chrome.storage.local.get({ enabled: true });
    document.getElementById('enableToggle').checked = settings.enabled;
});

// Enable/Disable toggle
document.getElementById('enableToggle').addEventListener('change', async (e) => {
    const enabled = e.target.checked;
    await chrome.storage.local.set({ enabled });
    
    console.log(`🔄 Protection ${enabled ? 'enabled' : 'disabled'}`);
    
    // Reload current tab to apply changes
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
            chrome.tabs.reload(tab.id);
        }
    } catch (e) {
        console.log('Could not reload tab:', e);
    }
});

// Test button - opens test.html
document.getElementById('testBtn').addEventListener('click', () => {
    chrome.tabs.create({ 
        url: chrome.runtime.getURL('test.html')
    });
    window.close(); // Close popup
});

// Reset statistics button
document.getElementById('resetBtn').addEventListener('click', async () => {
    await chrome.storage.local.set({
        stats: {
            blockedToday: 0,
            totalBlocked: 0,
            sitesProtected: [],
            lastReset: new Date().toDateString()
        }
    });
    
    // Update UI
    document.getElementById('blockedToday').textContent = '0';
    document.getElementById('totalBlocked').textContent = '0';
    document.getElementById('sitesCount').textContent = '0';
    
    console.log('🔄 Statistics reset');
});