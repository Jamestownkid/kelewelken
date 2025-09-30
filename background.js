// 1A - Service worker for Kelewele extension
// handles message routing between popup and content scripts
// sets default storage values on fresh install

// 1B - Listen for extension install event
chrome.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === 'install') {
      // 1C - Check if user already has saved data
      // we use hasOwnProperty pattern to avoid overwriting existing stuff
      const existing = await chrome.storage.local.get([
        'kelewele_theme',
        'kelewele_primary_color',
        'kelewele_secondary_color',
        'kelewele_ken_enabled',
        'kelewele_click_mode',
        'kelewele_saved_items'
      ]);
  
      // 1D - Only set defaults if keys dont exist yet
      // this prevents nuking user data on extension updates
      const defaults = {};
      if (!existing.hasOwnProperty('kelewele_theme')) {
        defaults.kelewele_theme = 'kelewele-orange';
      }
      if (!existing.hasOwnProperty('kelewele_primary_color')) {
        defaults.kelewele_primary_color = '#FF6B35';
      }
      if (!existing.hasOwnProperty('kelewele_secondary_color')) {
        defaults.kelewele_secondary_color = '#FF1493';
      }
      if (!existing.hasOwnProperty('kelewele_button_color')) {
        defaults.kelewele_button_color = '#FFB6C1';
      }
      if (!existing.hasOwnProperty('kelewele_ken_enabled')) {
        defaults.kelewele_ken_enabled = false;
      }
      if (!existing.hasOwnProperty('kelewele_click_mode')) {
        defaults.kelewele_click_mode = false;
      }
      if (!existing.hasOwnProperty('kelewele_saved_items')) {
        defaults.kelewele_saved_items = [];
      }
  
      // 1E - Write defaults to storage if we built any
      if (Object.keys(defaults).length > 0) {
        await chrome.storage.local.set(defaults);
      }
    }
  });
  
  // 2A - Debounce timer for theme changes
  // prevents spamming tabs when user drags color picker
  let themeDebounceTimer = null;
  
  // 2B - Listen for messages from popup or content scripts
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    
    // 2C - Route OPEN_GALLERY message
    // popup sends this when user clicks Gallery button
    if (message.type === 'OPEN_GALLERY') {
      chrome.tabs.create({ url: chrome.runtime.getURL('pages/gallery.html') });
      sendResponse({ success: true });
      return true;
    }
  
    // 2D - Route OPEN_EDITOR message
    // popup sends this when user clicks Editor button
    if (message.type === 'OPEN_EDITOR') {
      chrome.tabs.create({ url: chrome.runtime.getURL('pages/editor.html') });
      sendResponse({ success: true });
      return true;
    }
  
    // 2E - Handle THEME_CHANGED message
    // popup sends this when user changes colors
    // we broadcast to all VSCO tabs so they update live
    if (message.type === 'THEME_CHANGED') {
      // 2F - Debounce theme broadcasts to avoid spamming
      // clear previous timer if user is still dragging picker
      clearTimeout(themeDebounceTimer);
      
      themeDebounceTimer = setTimeout(() => {
        // 2G - Query all VSCO tabs
        chrome.tabs.query({ url: '*://*.vsco.co/*' }, (tabs) => {
          tabs.forEach(tab => {
            // 2H - Send theme update to each VSCO tab
            // use callback pattern to silence "no receiver" errors
            chrome.tabs.sendMessage(tab.id, message, () => {
              // 2I - Suppress lastError warnings
              // service workers wake up tabs which may not have listeners yet
              void chrome.runtime.lastError;
            });
          });
        });
      }, 100); // wait 100ms for user to finish adjusting
  
      sendResponse({ success: true });
      return true;
    }
  
    // 2J - Handle KEN_STATE_CHANGED message
    // popup sends this when user toggles sticky overlay
    if (message.type === 'KEN_STATE_CHANGED') {
      chrome.tabs.query({ url: '*://*.vsco.co/*' }, (tabs) => {
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, message, () => {
            void chrome.runtime.lastError;
          });
        });
      });
      sendResponse({ success: true });
      return true;
    }
  
    // 2K - Handle CLICK_MODE_CHANGED message
    // popup or sticky sends this when user toggles click mode
    if (message.type === 'CLICK_MODE_CHANGED') {
      chrome.tabs.query({ url: '*://*.vsco.co/*' }, (tabs) => {
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, message, () => {
            void chrome.runtime.lastError;
          });
        });
      });
      sendResponse({ success: true });
      return true;
    }
  
    // 2L - Handle TAB_COUNT_UPDATED request
    // sticky requests current VSCO tab count for display
    if (message.type === 'TAB_COUNT_UPDATED') {
      chrome.tabs.query({ url: '*://*.vsco.co/*' }, (tabs) => {
        sendResponse({ count: tabs.length });
      });
      return true;
    }
  
  // C.1 - popup asks to open the sticky overlay on the active VSCO tab
  if (message.type === 'OPEN_STICKY') {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!tab || !tab.id) return;
      chrome.tabs.sendMessage(tab.id, { type: 'OPEN_STICKY' }, () => void chrome.runtime.lastError);
    });
    return true;
  }

  // 2M - Unknown message type, just acknowledge
  sendResponse({ success: false, error: 'Unknown message type' });
  return true;
  });