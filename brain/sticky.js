// brain/sticky.js - Handles sticky overlay visibility and updates
// Called by content.js to manage the stats panel on VSCO pages

// Get sticky element reference
let stickyElement = null;
let updateInterval = null;

// Initialize sticky overlay
export async function initSticky() {
  // Check if already injected
  if (document.getElementById('keleweleSticky')) {
    stickyElement = document.getElementById('keleweleSticky');
    return;
  }

  // Fetch and inject sticky HTML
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
      
      // Apply current theme colors
      await applyThemeToSticky();
      
      // Start updating stats
      startStatsUpdates();
      
      return true;
    }
  } catch (error) {
    console.error('Failed to inject sticky:', error);
    return false;
  }
}

// Show sticky overlay
export function showSticky() {
  if (stickyElement) {
    stickyElement.classList.remove('hidden');
    stickyElement.style.display = 'block';
  }
}

// Hide sticky overlay
export function hideSticky() {
  if (stickyElement) {
    stickyElement.classList.add('hidden');
    stickyElement.style.display = 'none';
  }
}

// Remove sticky from DOM
export function removeSticky() {
  if (stickyElement && stickyElement.parentNode) {
    stickyElement.parentNode.removeChild(stickyElement);
    stickyElement = null;
  }
  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }
}

// Apply theme colors to sticky
async function applyThemeToSticky() {
  try {
    const result = await chrome.storage.local.get([
      'kelewele_primary_color',
      'kelewele_secondary_color'
    ]);

    const primary = result.kelewele_primary_color || '#FF6B35';
    const secondary = result.kelewele_secondary_color || '#8B5CF6';

    if (stickyElement) {
      stickyElement.style.background = `linear-gradient(135deg, ${primary}E6, ${secondary}E6)`;
    }
  } catch (error) {
    console.error('Failed to apply theme to sticky:', error);
  }
}

// Update sticky stats
async function updateStickyStats() {
  if (!stickyElement) return;

  try {
    // Update active tabs count
    chrome.runtime.sendMessage({ type: 'TAB_COUNT_UPDATED' }, (response) => {
      if (response && response.count !== undefined) {
        const tabsEl = stickyElement.querySelector('#activeTabs');
        if (tabsEl) tabsEl.textContent = response.count;
      }
    });

    // Count media on current page
    const mediaTiles = document.querySelectorAll('img[src*="vsco.co"], figure img, [data-hook="grid-item"] img');
    const mediaEl = stickyElement.querySelector('#mediaCount');
    if (mediaEl) mediaEl.textContent = mediaTiles.length;

    // Get saved items count
    const savedResult = await chrome.storage.local.get(['kelewele_saved_items']);
    const savedItems = savedResult.kelewele_saved_items || [];
    const savedEl = stickyElement.querySelector('#savedCount');
    if (savedEl) savedEl.textContent = savedItems.length;

    // Update last viewed time for this profile
    const profileUrl = window.location.href;
    const viewKey = `kelewele_viewed_${profileUrl}`;
    const viewResult = await chrome.storage.local.get([viewKey]);
    const lastViewed = viewResult[viewKey];
    
    const lastViewedEl = stickyElement.querySelector('#lastViewed');
    if (lastViewedEl) {
      if (lastViewed) {
        lastViewedEl.textContent = getRelativeTime(lastViewed);
      } else {
        lastViewedEl.textContent = 'First visit';
      }
    }

    // Save current visit time
    await chrome.storage.local.set({ [viewKey]: Date.now() });

    // Try to calculate posts/day and latest post
    calculatePostStats();

  } catch (error) {
    console.error('Failed to update sticky stats:', error);
  }
}

// Calculate post statistics from page
function calculatePostStats() {
  if (!stickyElement) return;

  // Try to find date elements on VSCO
  const dateElements = document.querySelectorAll('time[datetime]');
  const dates = [];

  dateElements.forEach(el => {
    const datetime = el.getAttribute('datetime');
    if (datetime) {
      dates.push(new Date(datetime).getTime());
    }
  });

  if (dates.length > 0) {
    const latest = Math.max(...dates);
    const earliest = Math.min(...dates);

    const latestEl = stickyElement.querySelector('#latestPost');
    if (latestEl) {
      latestEl.textContent = getRelativeTime(latest);
    }

    const daysDiff = (latest - earliest) / (1000 * 60 * 60 * 24);
    if (daysDiff > 0) {
      const postsPerDay = (dates.length / daysDiff).toFixed(1);
      const ppdEl = stickyElement.querySelector('#postsPerDay');
      if (ppdEl) ppdEl.textContent = postsPerDay;
    }
  }
}

// Convert timestamp to relative time
function getRelativeTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 365) {
    const years = Math.floor(days / 365);
    return `${years}y ago`;
  } else if (days > 30) {
    const months = Math.floor(days / 30);
    return `${months}mo ago`;
  } else if (days > 0) {
    return `${days}d ago`;
  } else if (hours > 0) {
    return `${hours}h ago`;
  } else if (minutes > 0) {
    return `${minutes}m ago`;
  } else {
    return 'just now';
  }
}

// Start periodic stats updates
function startStatsUpdates() {
  // Update immediately
  updateStickyStats();

  // Then update every 5 seconds
  if (!updateInterval) {
    updateInterval = setInterval(updateStickyStats, 5000);
  }
}

// Export functions for use by content.js
export {
  initSticky,
  showSticky,
  hideSticky,
  removeSticky,
  updateStickyStats
};