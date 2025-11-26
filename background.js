// ==============================================
// BACKGROUND.JS - With HTML Modification
// ==============================================

console.log('🛡️ Focus Privacy Shield: Background service started');

// Track statistics
let stats = {
    blockedToday: 0,
    totalBlocked: 0,
    sitesProtected: new Set(),
    lastReset: new Date().toDateString()
};

// Load saved stats on startup
chrome.storage.local.get(['stats'], (result) => {
    if (result.stats) {
        stats.blockedToday = result.stats.blockedToday || 0;
        stats.totalBlocked = result.stats.totalBlocked || 0;
        stats.sitesProtected = new Set(result.stats.sitesProtected || []);
        stats.lastReset = result.stats.lastReset || new Date().toDateString();
        
        if (stats.lastReset !== new Date().toDateString()) {
            stats.blockedToday = 0;
            stats.lastReset = new Date().toDateString();
            saveStats();
        }
        
        console.log('📊 Loaded stats:', stats);
    }
});

// Listen for messages from content/inject scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('📨 Message received:', message.type);
    
    if (message.type === 'EVENT_BLOCKED') {
        const count = message.count || 1;
        stats.blockedToday += count;
        stats.totalBlocked += count;
        
        if (sender.tab?.url) {
            try {
                const hostname = new URL(sender.tab.url).hostname;
                if (hostname && hostname !== 'newtab') {
                    stats.sitesProtected.add(hostname);
                }
            } catch (e) {
                console.log('Could not parse URL:', e);
            }
        }
        
        saveStats();
        console.log('✅ Stats updated:', {
            blockedToday: stats.blockedToday,
            totalBlocked: stats.totalBlocked,
            sitesCount: stats.sitesProtected.size
        });
        
        sendResponse({ success: true });
    }
    
    if (message.type === 'GET_STATS') {
        const response = {
            blockedToday: stats.blockedToday,
            totalBlocked: stats.totalBlocked,
            sitesCount: stats.sitesProtected.size
        };
        console.log('📤 Sending stats:', response);
        sendResponse(response);
    }
    
    return true;
});

// Save stats to storage
function saveStats() {
    const statsToSave = {
        blockedToday: stats.blockedToday,
        totalBlocked: stats.totalBlocked,
        sitesProtected: Array.from(stats.sitesProtected),
        lastReset: stats.lastReset
    };
    
    chrome.storage.local.set({ stats: statsToSave }, () => {
        console.log('💾 Stats saved:', statsToSave);
    });
}

// Reset daily stats at midnight
chrome.alarms.create('dailyReset', { periodInMinutes: 1440 });
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'dailyReset') {
        stats.blockedToday = 0;
        stats.lastReset = new Date().toDateString();
        saveStats();
        console.log('📊 Daily stats reset');
    }
});

// ===== NEW: INTERCEPT AND MODIFY HTML =====
chrome.webRequest.onBeforeRequest.addListener(
    function(details) {
        // Only intercept main frame HTML documents
        if (details.type === 'main_frame') {
            // Inject our script BEFORE page loads
            chrome.scripting.executeScript({
                target: { tabId: details.tabId },
                files: ['inject.js'],
                world: 'MAIN',
                injectImmediately: true
            }).catch(e => console.log('Injection error:', e));
        }
    },
    { urls: ["<all_urls>"] }
);