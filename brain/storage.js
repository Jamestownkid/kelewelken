// 1A - Storage helper module for Kelewele
// single source of truth for all chrome storage operations
// handles deduplication, size limits, and safe promise wrapping

// 1B - Max items we allow in storage before pruning
const MAX_SAVED_ITEMS = 5000;

// 1C - Get all saved items from storage
// returns empty array if nothing saved yet
async function getSavedItems() {
  try {
    const result = await chrome.storage.local.get(['kelewele_saved_items']);
    return result.kelewele_saved_items || [];
  } catch (error) {
    console.error('Failed to get saved items:', error);
    return [];
  }
}

// 1D - Save a single item to storage
// handles deduplication by URL and increments kenCount if duplicate
async function saveItem(item) {
  try {
    const items = await getSavedItems();
    
    // 1E - Check if this URL already exists
    const existingIndex = items.findIndex(i => i.url === item.url);
    
    if (existingIndex >= 0) {
      // 1F - Item exists, increment kenCount instead of adding duplicate
      items[existingIndex].kenCount = (items[existingIndex].kenCount || 1) + 1;
      items[existingIndex].lastSaved = Date.now();
    } else {
      // 1G - New item, add with kenCount of 1
      const newItem = {
        ...item,
        kenCount: 1,
        savedAt: Date.now(),
        lastSaved: Date.now()
      };
      items.push(newItem);
    }

    // 1H - Prune oldest items if we exceed max size
    if (items.length > MAX_SAVED_ITEMS) {
      // sort by savedAt ascending, then slice off oldest
      items.sort((a, b) => a.savedAt - b.savedAt);
      items.splice(0, items.length - MAX_SAVED_ITEMS);
    }

    // 1I - Write updated array back to storage
    await chrome.storage.local.set({ kelewele_saved_items: items });
    return { success: true, kenCount: items[existingIndex]?.kenCount || 1 };
  } catch (error) {
    console.error('Failed to save item:', error);
    return { success: false, error: error.message };
  }
}

// 1J - Remove item by URL from storage
async function removeItem(url) {
  try {
    const items = await getSavedItems();
    const filtered = items.filter(i => i.url !== url);
    await chrome.storage.local.set({ kelewele_saved_items: filtered });
    return { success: true };
  } catch (error) {
    console.error('Failed to remove item:', error);
    return { success: false, error: error.message };
  }
}

// 1K - Get theme settings from storage
async function getThemeSettings() {
  try {
    const result = await chrome.storage.local.get([
      'kelewele_theme',
      'kelewele_primary_color',
      'kelewele_secondary_color',
      'kelewele_button_color'
    ]);
    return {
      theme: result.kelewele_theme || 'kelewele-orange',
      primary: result.kelewele_primary_color || '#FF6B35',
      secondary: result.kelewele_secondary_color || '#FF1493',
      buttons: result.kelewele_button_color || '#FFB6C1'
    };
  } catch (error) {
    console.error('Failed to get theme settings:', error);
    return {
      theme: 'kelewele-orange',
      primary: '#FF6B35',
      secondary: '#FF1493',
      buttons: '#FFFFFF'
    };
  }
}

// 1L - Set theme settings in storage
async function setThemeSettings(theme, primary, secondary, buttons) {
  try {
    await chrome.storage.local.set({
      kelewele_theme: theme,
      kelewele_primary_color: primary,
      kelewele_secondary_color: secondary,
      kelewele_button_color: buttons
    });
    return { success: true };
  } catch (error) {
    console.error('Failed to set theme settings:', error);
    return { success: false, error: error.message };
  }
}

// 1M - Get toggle states from storage
async function getToggles() {
  try {
    const result = await chrome.storage.local.get([
      'kelewele_ken_enabled',
      'kelewele_click_mode'
    ]);
    return {
      kenEnabled: result.kelewele_ken_enabled || false,
      clickMode: result.kelewele_click_mode || false
    };
  } catch (error) {
    console.error('Failed to get toggles:', error);
    return {
      kenEnabled: false,
      clickMode: false
    };
  }
}

// 1N - Set a single toggle value
async function setToggle(key, value) {
  try {
    await chrome.storage.local.set({ [key]: value });
    return { success: true };
  } catch (error) {
    console.error('Failed to set toggle:', error);
    return { success: false, error: error.message };
  }
}

// 1O - Export all data as JSON for backup
async function exportData() {
  try {
    const result = await chrome.storage.local.get([
      'kelewele_theme',
      'kelewele_primary_color',
      'kelewele_secondary_color',
      'kelewele_ken_enabled',
      'kelewele_click_mode',
      'kelewele_saved_items'
    ]);
    
    // 1P - Add metadata for version tracking
    const exportData = {
      version: '1.0.0',
      exportedAt: Date.now(),
      data: result
    };
    
    return { success: true, data: exportData };
  } catch (error) {
    console.error('Failed to export data:', error);
    return { success: false, error: error.message };
  }
}

// 1Q - Import data from JSON backup
// merges saved items by URL, keeps highest kenCount
async function importData(importedData) {
  try {
    // 1R - Validate shape of imported data
    if (!importedData.data || !importedData.version) {
      throw new Error('Invalid backup file format');
    }

    const { data } = importedData;
    
    // 1S - Get existing items to merge with
    const existingItems = await getSavedItems();
    const importedItems = data.kelewele_saved_items || [];
    
    // 1T - Merge items by URL, keep highest kenCount
    const merged = [...existingItems];
    importedItems.forEach(importItem => {
      const existingIndex = merged.findIndex(i => i.url === importItem.url);
      if (existingIndex >= 0) {
        // keep whichever has higher kenCount
        if (importItem.kenCount > merged[existingIndex].kenCount) {
          merged[existingIndex] = importItem;
        }
      } else {
        merged.push(importItem);
      }
    });

    // 1U - Write merged data to storage
    await chrome.storage.local.set({
      kelewele_saved_items: merged,
      kelewele_theme: data.kelewele_theme || 'kelewele-orange',
      kelewele_primary_color: data.kelewele_primary_color || '#FF6B35',
      kelewele_secondary_color: data.kelewele_secondary_color || '#FF1493',
      kelewele_ken_enabled: data.kelewele_ken_enabled || false,
      kelewele_click_mode: data.kelewele_click_mode || false
    });

    return { success: true, itemsImported: importedItems.length };
  } catch (error) {
    console.error('Failed to import data:', error);
    return { success: false, error: error.message };
  }
}

// 1V - Export all helper functions
export {
  getSavedItems,
  saveItem,
  removeItem,
  getThemeSettings,
  setThemeSettings,
  getToggles,
  setToggle,
  exportData,
  importData,
  MAX_SAVED_ITEMS
};