// 1A - Content script for Kelewele extension
// runs on all VSCO gallery pages
// handles sticky overlay injection, stats computation, and click mode

// 1B - Global state tracking
let stickyInjected = false;
let stickyElement = null;
let clickModeEnabled = false;
let clickHandler = null;
let mutationObserver = null;
let statsUpdateTimer = null;

// 1C - Initialize content script when page loads
async function initContentScript() {
  try {
    // 1D - Check if we are on a VSCO gallery page
    if (!window.location.href.includes('vsco.co')) {
      return;
    }

    // 1E - Load settings from storage
    const result = await chrome.storage.local.get([
      'kelewele_ken_enabled',
      'kelewele_click_mode',
      'kelewele_primary_color',
      'kelewele_secondary_color'
    ]);

    const kenEnabled = result.kelewele_ken_enabled;
    clickModeEnabled = result.kelewele_click_mode || false;
    const primary = result.kelewele_primary_color || '#FF6B35';
    const secondary = result.kelewele_secondary_color || '#8B5CF6';

    // 1F - Apply theme colors to page
    applyThemeColors(primary, secondary);

    // 1G - Inject sticky if ken is enabled (defaults to true now)
    if (kenEnabled !== false && !stickyInjected) {
      await injectSticky();
      updateStats();
    }

    // 1H - Enable click mode if it was on
    if (clickModeEnabled) {
      enableClickMode();
    }

    // 1I - Set up mutation observer for SPA navigation
    setupMutationObserver();

  } catch (error) {
    console.error('Kelewele init failed:', error);
  }
}

// 2A - Apply theme colors using CSS variables
function applyThemeColors(primary, secondary) {
  document.documentElement.style.setProperty('--kelewele-primary', primary);
  document.documentElement.style.setProperty('--kelewele-secondary', secondary);

  if (stickyElement) {
    stickyElement.style.background = `linear-gradient(135deg, ${primary}E6, ${secondary}E6)`;
  }
}

// 3A - Inject sticky overlay into page
async function injectSticky() {
  if (stickyInjected || document.getElementById('keleweleSticky')) {
    stickyElement = document.getElementById('keleweleSticky');
    return;
  }

  try {
    const stickyURL = chrome.runtime.getURL('pages/sticky.html');
    const response = await fetch(stickyURL);
    const htmlText = await response.text();

    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlText, 'text/html');
    const stickyTemplate = doc.querySelector('.kelewele-sticky');

    if (stickyTemplate) {
      stickyElement = stickyTemplate.cloneNode(true);
      document.body.appendChild(stickyElement);
      stickyInjected = true;

      const result = await chrome.storage.local.get([
        'kelewele_primary_color',
        'kelewele_secondary_color'
      ]);
      applyThemeColors(
        result.kelewele_primary_color || '#FF6B35',
        result.kelewele_secondary_color || '#8B5CF6'
      );
    }
  } catch (error) {
    console.error('Failed to inject sticky:', error);
  }
}

// 3B - Remove sticky from page
function removeSticky() {
  if (stickyElement && stickyElement.parentNode) {
    stickyElement.parentNode.removeChild(stickyElement);
    stickyElement = null;
    stickyInjected = false;
  }
}

// 3A - Inject sticky overlay into page
async function injectSticky() {
  // 3B - Dont inject if already present
  if (stickyInjected || document.getElementById('keleweleSticky')) {
    return;
  }

  // 3C - Fetch sticky HTML template
  const stickyURL = chrome.runtime.getURL('pages/sticky.html');
  const response = await fetch(stickyURL);
  const htmlText = await response.text();

  // 3D - Parse HTML and extract the sticky div
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, 'text/html');
  const stickyTemplate = doc.querySelector('.kelewele-sticky');

  if (stickyTemplate) {
    // 3E - Clone and inject into page
    stickyElement = stickyTemplate.cloneNode(true);
    document.body.appendChild(stickyElement);
    stickyInjected = true;

    // 3F - Apply current theme colors
    const result = await chrome.storage.local.get([
      'kelewele_primary_color',
      'kelewele_secondary_color'
    ]);
    applyThemeColors(
      result.kelewele_primary_color || '#FF6B35',
      result.kelewele_secondary_color || '#FF1493'
    );
  }
}

// 3G - Remove sticky from page
function removeSticky() {
  if (stickyElement && stickyElement.parentNode) {
    stickyElement.parentNode.removeChild(stickyElement);
    stickyElement = null;
    stickyInjected = false;
  }
}

// 4A - Update stats in sticky overlay
// computes live data from current gallery page
async function updateStats() {
  if (!stickyElement) {
    return;
  }

  try {
    // 4B - Get all gallery tiles on page
    // VSCO uses different selectors depending on layout
    const tiles = document.querySelectorAll('[class*="Image"]') ||
                  document.querySelectorAll('figure img') ||
                  document.querySelectorAll('[data-hook="grid-item"]');

    // 4C - Update media count
    const mediaCount = tiles.length;
    const mediaEl = stickyElement.querySelector('#mediaCount');
    if (mediaEl) {
      mediaEl.textContent = mediaCount;
    }

    // 4D - Parse dates from visible tiles
    const dates = extractDatesFromTiles(tiles);

    // 4E - Calculate latest post
    if (dates.length > 0) {
      const latest = Math.max(...dates);
      const latestEl = stickyElement.querySelector('#latestPost');
      if (latestEl) {
        latestEl.textContent = getRelativeTime(latest);
      }

      // 4F - Calculate posts per day
      const earliest = Math.min(...dates);
      const daysDiff = (latest - earliest) / (1000 * 60 * 60 * 24);
      let postsPerDay = 'N/A';
      if (daysDiff > 0) {
        postsPerDay = (mediaCount / daysDiff).toFixed(1);
      }
      const ppdEl = stickyElement.querySelector('#postsPerDay');
      if (ppdEl) {
        ppdEl.textContent = postsPerDay;
      }
    }

    // 4G - Update last viewed time
    const lastViewedEl = stickyElement.querySelector('#lastViewed');
    if (lastViewedEl) {
      const profileUrl = window.location.href;
      const viewKey = `kelewele_viewed_${profileUrl}`;
      const viewResult = await chrome.storage.local.get([viewKey]);
      const lastViewed = viewResult[viewKey];
      
      if (lastViewed) {
        lastViewedEl.textContent = getRelativeTime(lastViewed);
      } else {
        lastViewedEl.textContent = 'First visit';
      }

      // save current visit time
      await chrome.storage.local.set({ [viewKey]: Date.now() });
    }

    // 4H - Update saved items count
    const savedResult = await chrome.storage.local.get(['kelewele_saved_items']);
    const savedItems = savedResult.kelewele_saved_items || [];
    const savedEl = stickyElement.querySelector('#savedCount');
    if (savedEl) {
      savedEl.textContent = savedItems.length;
    }

    // 4I - Update active tabs count
    chrome.runtime.sendMessage({ type: 'TAB_COUNT_UPDATED' }, (response) => {
      if (response && response.count !== undefined) {
        const tabsEl = stickyElement.querySelector('#activeTabs');
        if (tabsEl) {
          tabsEl.textContent = response.count;
        }
      }
    });

  } catch (error) {
    console.error('Failed to update stats:', error);
  }
}

// 5A - Extract dates from gallery tiles
// tries to parse VSCO date formats from visible elements
function extractDatesFromTiles(tiles) {
  const dates = [];
  
  tiles.forEach(tile => {
    // 5B - Look for date elements near the tile
    // VSCO sometimes shows dates in various formats
    const parent = tile.closest('[class*="GridItem"]') || 
                   tile.closest('figure') ||
                   tile.parentElement;
    
    if (parent) {
      // 5C - Try to find time elements or date text
      const timeEl = parent.querySelector('time');
      if (timeEl && timeEl.dateTime) {
        dates.push(new Date(timeEl.dateTime).getTime());
      } else {
        // 5D - Look for text that might be a date
        const text = parent.textContent;
        const dateMatch = text.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (dateMatch) {
          dates.push(new Date(dateMatch[0]).getTime());
        }
      }
    }
  });

  return dates;
}

// 5E - Convert timestamp to relative time string
function getRelativeTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 365) {
    const years = Math.floor(days / 365);
    return `${years} year${years > 1 ? 's' : ''} ago`;
  } else if (days > 30) {
    const months = Math.floor(days / 30);
    return `${months} month${months > 1 ? 's' : ''} ago`;
  } else if (days > 0) {
    return `${days} day${days > 1 ? 's' : ''} ago`;
  } else if (hours > 0) {
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else {
    return 'Just now';
  }
}

// 6A - Enable click mode on gallery
// adds event listener to capture tile clicks
function enableClickMode() {
  if (clickHandler) {
    return; // already enabled
  }

  // 6B - Add visual indicator to body
  document.body.classList.add('kelewele-click-mode-active');

  // 6C - Create delegated click handler for gallery
  clickHandler = async (event) => {
    // 6D - Find the clicked tile
    const tile = event.target.closest('[class*="Image"]') ||
                 event.target.closest('figure') ||
                 event.target.closest('[data-hook="grid-item"]');

    if (!tile) {
      return;
    }

    // 6E - Prevent default VSCO behavior
    event.preventDefault();
    event.stopPropagation();

    // 6F - Extract media info from tile
    const mediaInfo = extractMediaInfo(tile);
    if (!mediaInfo || !mediaInfo.url) {
      console.warn('Could not extract media info from tile');
      return;
    }

    // 6G - Save item to storage
    const saveResult = await saveMediaItem(mediaInfo);

    // 6H - Add ken badge to tile if save succeeded
    if (saveResult.success && !tile.querySelector('.kelewele-badge')) {
      addKenBadge(tile, saveResult.kenCount);
    }

    // 6I - Show toast notification
    showToast(saveResult.success ? 
      `Saved! (${saveResult.kenCount})` : 
      'Failed to save');
  };

  // 6J - Attach click handler to document
  document.addEventListener('click', clickHandler, true);
  clickModeEnabled = true;
}

// 6K - Disable click mode
function disableClickMode() {
  if (clickHandler) {
    document.removeEventListener('click', clickHandler, true);
    clickHandler = null;
  }
  
  document.body.classList.remove('kelewele-click-mode-active');
  clickModeEnabled = false;
}

// 7A - Extract media info from a gallery tile
function extractMediaInfo(tile) {
  try {
    // 7B - Find image element
    const img = tile.querySelector('img');
    if (!img) {
      return null;
    }

    // 7C - Get thumbnail URL
    const thumbnailUrl = img.src || img.dataset.src;

    // 7D - Try to find link to full media
    const link = tile.querySelector('a');
    const mediaUrl = link ? link.href : window.location.href;

    // 7E - Extract profile info from current page
    const profileMatch = window.location.href.match(/vsco\.co\/([^/]+)/);
    const profileUser = profileMatch ? profileMatch[1] : 'unknown';
    const profileUrl = `https://vsco.co/${profileUser}/gallery`;

    // 7F - Generate stable ID from URL
    const urlHash = simpleHash(mediaUrl);

    return {
      id: urlHash,
      url: mediaUrl,
      thumbnailUrl: thumbnailUrl,
      profileUser: profileUser,
      profileUrl: profileUrl,
      savedAt: Date.now(),
      galleryContext: window.location.href,
      tags: []
    };

  } catch (error) {
    console.error('Failed to extract media info:', error);
    return null;
  }
}

// 7G - Simple hash function for generating IDs
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

// 8A - Save media item to storage
async function saveMediaItem(item) {
  try {
    // 8B - Get existing saved items
    const result = await chrome.storage.local.get(['kelewele_saved_items']);
    const items = result.kelewele_saved_items || [];

    // 8C - Check if URL already exists
    const existingIndex = items.findIndex(i => i.url === item.url);

    if (existingIndex >= 0) {
      // 8D - Increment kenCount for duplicate
      items[existingIndex].kenCount = (items[existingIndex].kenCount || 1) + 1;
      items[existingIndex].lastSaved = Date.now();
      await chrome.storage.local.set({ kelewele_saved_items: items });
      return { success: true, kenCount: items[existingIndex].kenCount };
    } else {
      // 8E - Add new item with kenCount of 1
      const newItem = { ...item, kenCount: 1, lastSaved: Date.now() };
      items.push(newItem);

      // 8F - Prune if over 5000 items
      if (items.length > 5000) {
        items.sort((a, b) => a.savedAt - b.savedAt);
        items.splice(0, items.length - 5000);
      }

      await chrome.storage.local.set({ kelewele_saved_items: items });
      return { success: true, kenCount: 1 };
    }

  } catch (error) {
    console.error('Failed to save item:', error);
    return { success: false, error: error.message };
  }
}

// 9A - Add ken badge overlay to tile
function addKenBadge(tile, kenCount) {
  // 9B - Check if badge already exists
  if (tile.querySelector('.kelewele-badge')) {
    return;
  }

  // 9C - Create badge element
  const badge = document.createElement('div');
  badge.className = 'kelewele-badge';

  // 9D - Add ken2 icon to badge
  const icon = document.createElement('img');
  icon.src = chrome.runtime.getURL('icons/ken2.png');
  icon.alt = 'Saved';
  badge.appendChild(icon);

  // 9E - Position badge relative to tile
  tile.style.position = 'relative';
  tile.appendChild(badge);
}

// 10A - Show toast notification
function showToast(message) {
  // 10B - Remove existing toast if present
  const existing = document.querySelector('.kelewele-toast');
  if (existing) {
    existing.remove();
  }

  // 10C - Create toast element
  const toast = document.createElement('div');
  toast.className = 'kelewele-toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  // 10D - Auto remove after 2 seconds
  setTimeout(() => {
    toast.classList.add('fading');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 2000);
}

// 11A - Set up mutation observer for SPA navigation
function setupMutationObserver() {
  // 11B - Disconnect existing observer if any
  if (mutationObserver) {
    mutationObserver.disconnect();
  }

  // 11C - Create new observer to watch for DOM changes
  mutationObserver = new MutationObserver((mutations) => {
    // 11D - Debounce stats updates
    clearTimeout(statsUpdateTimer);
    statsUpdateTimer = setTimeout(() => {
      if (stickyInjected && stickyElement) {
        updateStats();
      }
    }, 500);
  });

  // 11E - Observe the main content area
  const target = document.body;
  mutationObserver.observe(target, {
    childList: true,
    subtree: true
  });
}

// 12A - Listen for messages from background and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  // 12B - Handle theme changes
  if (message.type === 'THEME_CHANGED') {
    const { primary, secondary } = message.colors;
    applyThemeColors(primary, secondary);
    sendResponse({ success: true });
    return true;
  }

  // 12C - Handle ken state changes
  if (message.type === 'KEN_STATE_CHANGED') {
    if (message.enabled && !stickyInjected) {
      injectSticky().then(() => {
        if (stickyElement) {
          stickyElement.style.display = 'block';
          updateStats();
        }
      });
    } else if (!message.enabled && stickyElement) {
      stickyElement.style.display = 'none';
    } else if (message.enabled && stickyElement) {
      stickyElement.style.display = 'block';
      updateStats();
    }
    sendResponse({ success: true });
    return true;
  }

  // 12D - Handle click mode changes
  if (message.type === 'CLICK_MODE_CHANGED') {
    if (message.enabled) {
      enableClickMode();
    } else {
      disableClickMode();
    }
    sendResponse({ success: true });
    return true;
  }

  // D.1 - inject/toggle sticky iframe at top-right
  if (message.type === 'OPEN_STICKY') {
    const id = 'kelewele-sticky-iframe';
    let iframe = document.getElementById(id);
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = id;
      iframe.src = chrome.runtime.getURL('pages/sticky.html');
      Object.assign(iframe.style, {
        position: 'fixed', top: '20px', right: '20px',
        width: '280px', height: '320px', border: '0',
        zIndex: '2147483646', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,.35)'
      });
      document.documentElement.appendChild(iframe);
    } else {
      iframe.style.display = (iframe.style.display === 'none') ? 'block' : 'none';
    }
    sendResponse?.({ ok: true });
    return true;
  }

  sendResponse({ success: false });
  return true;
});

// 13A - Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initContentScript);
} else {
  initContentScript();
}