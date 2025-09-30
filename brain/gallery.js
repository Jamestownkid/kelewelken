// 1A - Gallery page script for Kelewele extension
// displays all saved items with filtering and sorting
// based on VSCOdx search.html patterns but adapted for Kelewele storage

// 1B - Sort options enum
const SORT_OPTIONS = [
    'Date Desc',
    'Date Asc',
    'Title Desc',
    'Title Asc',
    'Ken Desc',
    'Ken Asc'
  ];
  
  // 1C - Global state
  let allItems = [];
  let filteredItems = [];
  let currentSort = 'Date Desc';
  let currentFilter = '';
  
  // 1D - DOM elements
  const galleryItemsContainer = document.getElementById('gallery-items');
  const itemCountEl = document.getElementById('item-count');
  const sortSelect = document.getElementById('sort-select');
  const filterInput = document.getElementById('filter-input');
  
  // 2A - Initialize gallery on load
  async function initGallery() {
    try {
      // 2B - Apply theme colors from storage
      const themeResult = await chrome.storage.local.get([
        'kelewele_primary_color',
        'kelewele_secondary_color'
      ]);
      
      const primary = themeResult.kelewele_primary_color || '#FF6B35';
      const secondary = themeResult.kelewele_secondary_color || '#FF1493';
      
      document.documentElement.style.setProperty('--kelewele-primary', primary);
      document.documentElement.style.setProperty('--kelewele-secondary', secondary);
  
      // 2C - Load saved items from storage
      await loadItems();
  
      // 2D - Set up event listeners
      sortSelect.addEventListener('change', handleSortChange);
      filterInput.addEventListener('input', handleFilterChange);
  
      // 2E - Initial render
      renderItems();
  
    } catch (error) {
      console.error('Failed to init gallery:', error);
      showError('Failed to load gallery');
    }
  }
  
  // 3A - Load items from storage
  async function loadItems() {
    try {
      const result = await chrome.storage.local.get(['kelewele_saved_items']);
      allItems = result.kelewele_saved_items || [];
      filteredItems = [...allItems];
    } catch (error) {
      console.error('Failed to load items:', error);
      allItems = [];
      filteredItems = [];
    }
  }
  
  // 4A - Handle sort dropdown change
  function handleSortChange(event) {
    currentSort = event.target.value;
    renderItems();
  }
  
  // 4B - Handle filter input change
  function handleFilterChange(event) {
    currentFilter = event.target.value.trim().toLowerCase();
    applyFilter();
    renderItems();
  }
  
  // 5A - Apply filter to items
  function applyFilter() {
    if (!currentFilter) {
      filteredItems = [...allItems];
      return;
    }
  
    // 5B - Split filter by commas for multi-term search
    const filterTerms = currentFilter
      .split(',')
      .map(term => term.trim().toLowerCase())
      .filter(Boolean);
  
    // 5C - Filter items that match any term in URL, title, or profile user
    filteredItems = allItems.filter(item => {
      const searchText = `${item.url || ''} ${item.title || ''} ${item.profileUser || ''}`.toLowerCase();
      return filterTerms.some(term => searchText.includes(term));
    });
  }
  
  // 6A - Sort items based on current sort option
  function sortItems(items) {
    const sorted = [...items];
  
    sorted.sort((a, b) => {
      let comparison = 0;
  
      switch (currentSort) {
        case 'Date Desc':
          // newest first
          comparison = (b.savedAt || 0) - (a.savedAt || 0);
          break;
  
        case 'Date Asc':
          // oldest first
          comparison = (a.savedAt || 0) - (b.savedAt || 0);
          break;
  
        case 'Title Desc':
          // Z to A
          comparison = (b.profileUser || '').localeCompare(
            a.profileUser || '',
            undefined,
            { sensitivity: 'base', numeric: true }
          );
          break;
  
        case 'Title Asc':
          // A to Z
          comparison = (a.profileUser || '').localeCompare(
            b.profileUser || '',
            undefined,
            { sensitivity: 'base', numeric: true }
          );
          break;
  
        case 'Ken Desc':
          // highest kenCount first
          comparison = (b.kenCount || 0) - (a.kenCount || 0);
          break;
  
        case 'Ken Asc':
          // lowest kenCount first
          comparison = (a.kenCount || 0) - (b.kenCount || 0);
          break;
  
        default:
          comparison = (b.savedAt || 0) - (a.savedAt || 0);
      }
  
      return comparison;
    });
  
    return sorted;
  }
  
  // 7A - Render all items to page
  function renderItems() {
    // 7B - Sort the filtered items
    const sortedItems = sortItems(filteredItems);
  
    // 7C - Update item count
    itemCountEl.textContent = `${sortedItems.length} item${sortedItems.length !== 1 ? 's' : ''} found.`;
  
    // 7D - Clear container
    galleryItemsContainer.innerHTML = '';
  
    // 7E - Show empty state if no items
    if (sortedItems.length === 0) {
      showEmptyState();
      return;
    }
  
    // 7F - Render each item
    sortedItems.forEach(item => {
      const itemEl = createItemElement(item);
      galleryItemsContainer.appendChild(itemEl);
    });
  }
  
  // 8A - Create DOM element for a single item
  function createItemElement(item) {
    // 8B - Create article container
    const article = document.createElement('article');
    article.className = 'gallery-item';
  
    // 8C - Create header with thumbnail and delete button
    const header = document.createElement('header');
    header.className = 'item-header';
  
    if (item.thumbnailUrl) {
      const img = document.createElement('img');
      img.src = item.thumbnailUrl;
      img.alt = item.profileUser || 'VSCO media';
      img.className = 'item-thumbnail';
      header.appendChild(img);
    }
  
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'item-delete';
    deleteBtn.textContent = 'x';
    deleteBtn.title = 'Delete';
    deleteBtn.addEventListener('click', () => handleDelete(item.url));
    header.appendChild(deleteBtn);
  
    article.appendChild(header);
  
    // 8D - Create content section
    const content = document.createElement('div');
    content.className = 'item-content';
  
    // 8E - Title with link
    const title = document.createElement('h6');
    title.className = 'item-title';
    const link = document.createElement('a');
    link.href = item.url || '#';
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = item.profileUser ? `${item.profileUser} | VSCO` : 'VSCO Profile';
    title.appendChild(link);
    content.appendChild(title);
  
    // 8F - Saved date
    const savedDate = document.createElement('p');
    savedDate.className = 'item-meta';
    const date = new Date(item.savedAt || Date.now());
    savedDate.textContent = `Saved on ${date.toLocaleDateString()}`;
    content.appendChild(savedDate);
  
    // 8G - Last saved (if duplicate saves)
    if (item.kenCount && item.kenCount > 1 && item.lastSaved) {
      const lastSaved = document.createElement('p');
      lastSaved.className = 'item-meta';
      const lastDate = new Date(item.lastSaved);
      lastSaved.textContent = `Last saved ${getRelativeTime(lastDate)}`;
      content.appendChild(lastSaved);
    }
  
    // 8H - Ken count badge
    const kenBadge = document.createElement('div');
    kenBadge.className = 'item-ken-count';
    
    const kenIcon = document.createElement('img');
    kenIcon.src = chrome.runtime.getURL('icons/ken2.png');
    kenIcon.alt = 'Ken';
    kenIcon.style.width = '20px';
    kenIcon.style.height = '20px';
    kenBadge.appendChild(kenIcon);
    
    const kenText = document.createElement('span');
    kenText.textContent = item.kenCount || 1;
    kenBadge.appendChild(kenText);
    
    content.appendChild(kenBadge);
  
    article.appendChild(content);
  
    return article;
  }
  
  // 9A - Handle delete button click
  async function handleDelete(url) {
    if (!confirm('Delete this saved item?')) {
      return;
    }
  
    try {
      // 9B - Remove item from storage
      const result = await chrome.storage.local.get(['kelewele_saved_items']);
      const items = result.kelewele_saved_items || [];
      const filtered = items.filter(item => item.url !== url);
      
      await chrome.storage.local.set({ kelewele_saved_items: filtered });
  
      // 9C - Reload and re-render
      await loadItems();
      applyFilter();
      renderItems();
  
    } catch (error) {
      console.error('Failed to delete item:', error);
      alert('Failed to delete item. Check console for details.');
    }
  }
  
  // 10A - Show empty state when no items
  function showEmptyState() {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'empty-state';
    
    const heading = document.createElement('h2');
    heading.textContent = currentFilter ? 'No items match your filter' : 'No saved items yet';
    emptyDiv.appendChild(heading);
    
    const text = document.createElement('p');
    text.textContent = currentFilter 
      ? 'Try adjusting your search terms'
      : 'Visit VSCO galleries and click tiles in Click Mode to save items';
    emptyDiv.appendChild(text);
    
    galleryItemsContainer.appendChild(emptyDiv);
  }
  
  // 10B - Show error state
  function showError(message) {
    galleryItemsContainer.innerHTML = `
      <div class="empty-state">
        <h2>Error</h2>
        <p>${message}</p>
      </div>
    `;
  }
  
  // 11A - Get relative time string
  function getRelativeTime(date) {
    const now = Date.now();
    const diff = now - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
  
    if (days > 30) {
      const months = Math.floor(days / 30);
      return `${months} month${months > 1 ? 's' : ''} ago`;
    } else if (days > 0) {
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (minutes > 0) {
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else {
      return 'just now';
    }
  }
  
  // 12A - Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGallery);
  } else {
    initGallery();
  }
  
  // 13A - Add backup images functionality
  async function backupAllImages() {
    if (allItems.length === 0) {
      alert('No items to backup');
      return;
    }
  
    if (!confirm(`Download ${allItems.length} images? This may take a while.`)) {
      return;
    }
  
    for (let i = 0; i < allItems.length; i++) {
      const item = allItems[i];
      if (item.thumbnailUrl) {
        try {
          const filename = `kelewele_${item.profileUser || 'image'}_${i + 1}.jpg`;
          await chrome.downloads.download({
            url: item.thumbnailUrl,
            filename: filename,
            saveAs: false
          });
          await new Promise(resolve => setTimeout(resolve, 200));
        } catch (error) {
          console.error('Download failed:', error);
        }
      }
    }
  
    alert(`Started downloading ${allItems.length} images`);
  }