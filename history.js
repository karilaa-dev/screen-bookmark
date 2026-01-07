// DOM Elements
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const timeFilter = document.getElementById('timeFilter');
const tagFilter = document.getElementById('tagFilter');
const dateRangeContainer = document.getElementById('dateRangeContainer');
const dateFrom = document.getElementById('dateFrom');
const dateTo = document.getElementById('dateTo');
const applyDateRange = document.getElementById('applyDateRange');
const bookmarkGrid = document.getElementById('bookmarkGrid');
const emptyState = document.getElementById('emptyState');
const noResults = document.getElementById('noResults');
const stats = document.getElementById('stats');

// Screenshot modal elements
const screenshotModal = document.getElementById('screenshotModal');
const modalImage = document.getElementById('modalImage');
const modalTitle = document.getElementById('modalTitle');
const modalUrl = document.getElementById('modalUrl');
const modalDate = document.getElementById('modalDate');
const modalClose = document.getElementById('modalClose');
const modalViewDetails = document.getElementById('modalViewDetails');

// Details modal elements
const detailsModal = document.getElementById('detailsModal');
const detailsImage = document.getElementById('detailsImage');
const detailsTitle = document.getElementById('detailsTitle');
const detailsUrl = document.getElementById('detailsUrl');
const detailsDate = document.getElementById('detailsDate');
const detailsTags = document.getElementById('detailsTags');
const newTagInput = document.getElementById('newTagInput');
const addTagBtn = document.getElementById('addTagBtn');
const tagSuggestions = document.getElementById('tagSuggestions');
const existingTags = document.getElementById('existingTags');
const extractedText = document.getElementById('extractedText');
const viewFullscreen = document.getElementById('viewFullscreen');
const exportSingle = document.getElementById('exportSingle');
const deleteBookmark = document.getElementById('deleteBookmark');
const detailsClose = document.getElementById('detailsClose');

// Settings modal elements
const settingsModal = document.getElementById('settingsModal');
const settingsBtn = document.getElementById('settingsBtn');
const settingsClose = document.getElementById('settingsClose');
const darkThemeToggle = document.getElementById('darkThemeToggle');
const showPopupToggle = document.getElementById('showPopupToggle');

// Export modal elements
const exportModal = document.getElementById('exportModal');
const exportBtn = document.getElementById('exportBtn');
const exportClose = document.getElementById('exportClose');
const exportJSON = document.getElementById('exportJSON');
const exportHTML = document.getElementById('exportHTML');
const exportCSV = document.getElementById('exportCSV');
const exportCount = document.getElementById('exportCount');

let bookmarks = [];
let filteredBookmarks = [];
let currentBookmark = null;
let screenshotModalBookmark = null;
let allTags = [];
let customDateRange = { from: null, to: null };
let settings = {
  darkTheme: false,
  showPopup: true
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  loadBookmarks();
  setupEventListeners();
});

async function loadSettings() {
  const result = await chrome.storage.local.get('settings');
  if (result.settings) {
    settings = result.settings;
  }
  applySettings();
}

function applySettings() {
  // Apply dark theme
  if (settings.darkTheme) {
    document.body.classList.add('dark-theme');
    darkThemeToggle.checked = true;
  } else {
    document.body.classList.remove('dark-theme');
    darkThemeToggle.checked = false;
  }

  // Apply popup setting
  showPopupToggle.checked = settings.showPopup;
}

async function saveSettings() {
  await chrome.storage.local.set({ settings });
}

async function loadBookmarks() {
  const result = await chrome.storage.local.get('bookmarks');
  bookmarks = result.bookmarks || [];
  applyFilters();
}

function setupEventListeners() {
  // Search and filter
  searchInput.addEventListener('input', applyFilters);
  timeFilter.addEventListener('change', handleTimeFilterChange);
  tagFilter.addEventListener('change', applyFilters);
  clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    clearSearch.classList.remove('visible');
    applyFilters();
  });

  // Date range
  applyDateRange.addEventListener('click', () => {
    customDateRange.from = dateFrom.value ? new Date(dateFrom.value) : null;
    customDateRange.to = dateTo.value ? new Date(dateTo.value + 'T23:59:59') : null;
    applyFilters();
  });

  // Screenshot modal
  modalClose.addEventListener('click', closeScreenshotModal);
  screenshotModal.querySelector('.modal-backdrop').addEventListener('click', closeScreenshotModal);
  modalViewDetails.addEventListener('click', () => {
    if (screenshotModalBookmark) {
      const bookmark = screenshotModalBookmark;
      closeScreenshotModal();
      openDetailsModal(bookmark);
    }
  });

  // Details modal
  detailsClose.addEventListener('click', closeDetailsModal);
  detailsModal.querySelector('.modal-backdrop').addEventListener('click', closeDetailsModal);

  viewFullscreen.addEventListener('click', () => {
    if (currentBookmark) {
      const bookmark = currentBookmark;
      closeDetailsModal();
      openScreenshotModal(bookmark);
    }
  });

  detailsImage.addEventListener('click', () => {
    if (currentBookmark) {
      const bookmark = currentBookmark;
      closeDetailsModal();
      openScreenshotModal(bookmark);
    }
  });

  exportSingle.addEventListener('click', () => {
    if (currentBookmark) {
      exportSingleBookmark(currentBookmark);
    }
  });

  deleteBookmark.addEventListener('click', handleDelete);

  // Tag management
  addTagBtn.addEventListener('click', addTag);
  newTagInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTag();
  });
  newTagInput.addEventListener('input', showTagSuggestions);
  newTagInput.addEventListener('focus', showTagSuggestions);
  newTagInput.addEventListener('blur', () => {
    // Delay hiding to allow clicking suggestions
    setTimeout(() => tagSuggestions.classList.add('hidden'), 150);
  });

  // Settings modal
  settingsBtn.addEventListener('click', openSettingsModal);
  settingsClose.addEventListener('click', closeSettingsModal);
  settingsModal.querySelector('.modal-backdrop').addEventListener('click', closeSettingsModal);

  darkThemeToggle.addEventListener('change', () => {
    settings.darkTheme = darkThemeToggle.checked;
    applySettings();
    saveSettings();
  });

  showPopupToggle.addEventListener('change', () => {
    settings.showPopup = showPopupToggle.checked;
    saveSettings();
  });

  // Export modal
  exportBtn.addEventListener('click', openExportModal);
  exportClose.addEventListener('click', closeExportModal);
  exportModal.querySelector('.modal-backdrop').addEventListener('click', closeExportModal);

  exportJSON.addEventListener('click', () => exportBookmarks('json'));
  exportHTML.addEventListener('click', () => exportBookmarks('html'));
  exportCSV.addEventListener('click', () => exportBookmarks('csv'));

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeScreenshotModal();
      closeDetailsModal();
      closeSettingsModal();
      closeExportModal();
    }
  });
}

function handleTimeFilterChange() {
  const timeValue = timeFilter.value;
  if (timeValue === 'custom') {
    dateRangeContainer.classList.remove('hidden');
  } else {
    dateRangeContainer.classList.add('hidden');
    customDateRange = { from: null, to: null };
    applyFilters();
  }
}

function applyFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const timeValue = timeFilter.value;
  const tagValue = tagFilter.value;

  clearSearch.classList.toggle('visible', query.length > 0);

  // Update tag filter options
  updateTagFilter();

  // Apply time filter
  let timeFiltered = bookmarks;
  if (timeValue === 'custom') {
    // Custom date range
    timeFiltered = bookmarks.filter(b => {
      const date = new Date(b.timestamp);
      if (customDateRange.from && date < customDateRange.from) return false;
      if (customDateRange.to && date > customDateRange.to) return false;
      return true;
    });
  } else if (timeValue !== 'all') {
    const now = new Date();
    let cutoff;

    switch (timeValue) {
      case 'today':
        cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        cutoff = new Date(now - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        cutoff = new Date(now - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        cutoff = new Date(now - 365 * 24 * 60 * 60 * 1000);
        break;
    }

    timeFiltered = bookmarks.filter(b => new Date(b.timestamp) >= cutoff);
  }

  // Apply tag filter
  let tagFiltered = timeFiltered;
  if (tagValue !== 'all') {
    tagFiltered = timeFiltered.filter(b => b.tags && b.tags.includes(tagValue));
  }

  // Apply search filter
  if (query) {
    filteredBookmarks = tagFiltered.filter(bookmark => {
      const titleMatch = bookmark.title.toLowerCase().includes(query);
      const domainMatch = bookmark.domain.toLowerCase().includes(query);
      const urlMatch = bookmark.url.toLowerCase().includes(query);
      const textMatch = bookmark.extractedText?.toLowerCase().includes(query);
      const tagMatch = bookmark.tags?.some(tag => tag.toLowerCase().includes(query));
      return titleMatch || domainMatch || urlMatch || textMatch || tagMatch;
    });
  } else {
    filteredBookmarks = tagFiltered;
  }

  renderBookmarks(filteredBookmarks, query);
}

function updateTagFilter() {
  // Collect all unique tags
  const tagSet = new Set();
  bookmarks.forEach(b => {
    if (b.tags) {
      b.tags.forEach(tag => tagSet.add(tag));
    }
  });
  allTags = Array.from(tagSet).sort();

  // Preserve current selection
  const currentValue = tagFilter.value;

  // Update dropdown
  tagFilter.innerHTML = '<option value="all">All tags</option>';
  allTags.forEach(tag => {
    const option = document.createElement('option');
    option.value = tag;
    option.textContent = tag;
    tagFilter.appendChild(option);
  });

  // Restore selection if still valid
  if (allTags.includes(currentValue)) {
    tagFilter.value = currentValue;
  }
}

function renderBookmarks(items, searchQuery = '') {
  bookmarkGrid.innerHTML = '';

  // Update stats
  const totalCount = bookmarks.length;
  const shownCount = items.length;

  if (searchQuery || timeFilter.value !== 'all') {
    stats.textContent = `Showing ${shownCount} of ${totalCount} screenshots`;
  } else {
    stats.textContent = `${totalCount} screenshot${totalCount !== 1 ? 's' : ''} saved`;
  }

  // Show/hide empty states
  if (bookmarks.length === 0) {
    emptyState.classList.remove('hidden');
    noResults.classList.add('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  if (items.length === 0) {
    noResults.classList.remove('hidden');
    return;
  }

  noResults.classList.add('hidden');

  // Render bookmark cards
  items.forEach(bookmark => {
    const card = createBookmarkCard(bookmark, searchQuery);
    if (card) {
      bookmarkGrid.appendChild(card);
    }
  });
}

function createBookmarkCard(bookmark, searchQuery) {
  if (!bookmark || !bookmark.screenshot) return null;

  const card = document.createElement('div');
  card.className = 'bookmark-card';

  const title = highlightText(escapeHtml(bookmark.title || 'Untitled'), searchQuery);
  const domain = highlightText(escapeHtml(bookmark.domain || ''), searchQuery);
  const date = formatDate(bookmark.timestamp);

  // Create tags HTML
  const tags = bookmark.tags || [];
  const tagsHtml = tags.length > 0
    ? `<div class="bookmark-tags">${tags.slice(0, 3).map(t => `<span class="bookmark-tag">${escapeHtml(t)}</span>`).join('')}${tags.length > 3 ? `<span class="bookmark-tag">+${tags.length - 3}</span>` : ''}</div>`
    : '';

  card.innerHTML = `
    <img class="bookmark-image" src="${bookmark.screenshot}" alt="${escapeHtml(bookmark.title)}" loading="lazy">
    <div class="bookmark-info">
      <div class="bookmark-title">${title}</div>
      <div class="bookmark-domain">${domain}</div>
      <div class="bookmark-date">${date}</div>
      ${tagsHtml}
      <div class="bookmark-actions">
        <button class="btn-view" data-action="view">View Full</button>
        <button class="btn-text" data-action="details">Details</button>
      </div>
    </div>
  `;

  // Click handlers
  card.querySelector('.bookmark-image').addEventListener('click', () => {
    openScreenshotModal(bookmark);
  });

  card.querySelector('[data-action="view"]').addEventListener('click', (e) => {
    e.stopPropagation();
    openScreenshotModal(bookmark);
  });

  card.querySelector('[data-action="details"]').addEventListener('click', (e) => {
    e.stopPropagation();
    openDetailsModal(bookmark, searchQuery);
  });

  return card;
}

function openScreenshotModal(bookmark) {
  if (!bookmark) return;
  screenshotModalBookmark = bookmark;
  modalImage.src = bookmark.screenshot;
  modalTitle.textContent = bookmark.title;
  modalUrl.href = bookmark.url;
  modalUrl.textContent = bookmark.url;
  modalDate.textContent = formatDate(bookmark.timestamp);
  screenshotModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeScreenshotModal() {
  screenshotModal.classList.add('hidden');
  document.body.style.overflow = '';
  screenshotModalBookmark = null;
}

function openDetailsModal(bookmark, searchQuery = '') {
  if (!bookmark) return;
  currentBookmark = bookmark;
  detailsImage.src = bookmark.screenshot;
  detailsTitle.textContent = bookmark.title;
  detailsUrl.href = bookmark.url;
  detailsUrl.textContent = bookmark.url;
  detailsDate.textContent = formatDate(bookmark.timestamp);

  // Render tags
  renderDetailsTags();

  // Show extracted text with highlighting
  const text = bookmark.extractedText || 'No text extracted';
  extractedText.innerHTML = highlightText(escapeHtml(text), searchQuery);

  detailsModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function renderDetailsTags() {
  if (!currentBookmark) return;

  const tags = currentBookmark.tags || [];
  if (tags.length === 0) {
    detailsTags.innerHTML = '<span class="no-tags">No tags added</span>';
  } else {
    detailsTags.innerHTML = tags.map(tag =>
      `<span class="tag">${escapeHtml(tag)}<button class="tag-remove" data-tag="${escapeHtml(tag)}">&times;</button></span>`
    ).join('');

    // Add event listeners to remove buttons
    detailsTags.querySelectorAll('.tag-remove').forEach(btn => {
      btn.addEventListener('click', () => removeTag(btn.dataset.tag));
    });
  }

  // Render existing tags as clickable buttons
  renderExistingTags();
}

function renderExistingTags() {
  if (!currentBookmark) return;

  const currentTags = currentBookmark.tags || [];

  // Get tags not already on this bookmark
  const availableTags = allTags.filter(tag => !currentTags.includes(tag));

  if (availableTags.length === 0) {
    existingTags.innerHTML = '';
    return;
  }

  existingTags.innerHTML = availableTags.map(tag =>
    `<button class="existing-tag-btn" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
  ).join('');

  // Add click listeners
  existingTags.querySelectorAll('.existing-tag-btn').forEach(btn => {
    btn.addEventListener('click', () => addExistingTag(btn.dataset.tag));
  });
}

async function addExistingTag(tag) {
  if (!currentBookmark) return;

  // Initialize tags array if needed
  if (!currentBookmark.tags) {
    currentBookmark.tags = [];
  }

  // Check if tag already exists
  if (currentBookmark.tags.includes(tag)) return;

  // Add tag
  currentBookmark.tags.push(tag);

  // Update in bookmarks array
  const index = bookmarks.findIndex(b => b.id === currentBookmark.id);
  if (index !== -1) {
    bookmarks[index].tags = currentBookmark.tags;
  }

  // Save to storage
  await chrome.storage.local.set({ bookmarks });

  // Re-render
  renderDetailsTags();
  applyFilters();
}

function showTagSuggestions() {
  const query = newTagInput.value.toLowerCase().trim();

  if (!query) {
    tagSuggestions.classList.add('hidden');
    return;
  }

  const currentTags = currentBookmark?.tags || [];

  // Filter tags that match query and aren't already added
  const matches = allTags.filter(tag =>
    tag.toLowerCase().includes(query) && !currentTags.includes(tag)
  );

  if (matches.length === 0) {
    tagSuggestions.classList.add('hidden');
    return;
  }

  tagSuggestions.innerHTML = matches.slice(0, 5).map(tag =>
    `<div class="tag-suggestion" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</div>`
  ).join('');

  tagSuggestions.classList.remove('hidden');

  // Add click listeners
  tagSuggestions.querySelectorAll('.tag-suggestion').forEach(el => {
    el.addEventListener('click', () => {
      newTagInput.value = el.dataset.tag;
      tagSuggestions.classList.add('hidden');
      addTag();
    });
  });
}

async function addTag() {
  if (!currentBookmark) return;

  const tag = newTagInput.value.trim();
  if (!tag) return;

  // Initialize tags array if needed
  if (!currentBookmark.tags) {
    currentBookmark.tags = [];
  }

  // Check if tag already exists
  if (currentBookmark.tags.includes(tag)) {
    newTagInput.value = '';
    return;
  }

  // Add tag
  currentBookmark.tags.push(tag);

  // Update in bookmarks array
  const index = bookmarks.findIndex(b => b.id === currentBookmark.id);
  if (index !== -1) {
    bookmarks[index].tags = currentBookmark.tags;
  }

  // Save to storage
  await chrome.storage.local.set({ bookmarks });

  // Clear input, hide suggestions, and re-render
  newTagInput.value = '';
  tagSuggestions.classList.add('hidden');
  renderDetailsTags();
  applyFilters(); // Update tag filter and cards
}

async function removeTag(tagToRemove) {
  if (!currentBookmark || !currentBookmark.tags) return;

  // Remove tag
  currentBookmark.tags = currentBookmark.tags.filter(t => t !== tagToRemove);

  // Update in bookmarks array
  const index = bookmarks.findIndex(b => b.id === currentBookmark.id);
  if (index !== -1) {
    bookmarks[index].tags = currentBookmark.tags;
  }

  // Save to storage
  await chrome.storage.local.set({ bookmarks });

  // Re-render
  renderDetailsTags();
  applyFilters(); // Update tag filter and cards
}

function closeDetailsModal() {
  detailsModal.classList.add('hidden');
  document.body.style.overflow = '';
  currentBookmark = null;
}

function openSettingsModal() {
  settingsModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeSettingsModal() {
  settingsModal.classList.add('hidden');
  document.body.style.overflow = '';
}

function openExportModal() {
  exportCount.textContent = filteredBookmarks.length;
  exportModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeExportModal() {
  exportModal.classList.add('hidden');
  document.body.style.overflow = '';
}

async function handleDelete() {
  if (!currentBookmark) return;

  const confirmed = confirm('Are you sure you want to delete this screenshot?');
  if (!confirmed) return;

  // Remove from array
  bookmarks = bookmarks.filter(b => b.id !== currentBookmark.id);

  // Save to storage
  await chrome.storage.local.set({ bookmarks });

  // Close modal and re-render
  closeDetailsModal();
  applyFilters();
}

function exportSingleBookmark(bookmark) {
  const data = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    bookmarks: [bookmark]
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `screenshot-${bookmark.domain}-${Date.now()}.json`);
}

function exportBookmarks(format) {
  const dataToExport = filteredBookmarks;

  switch (format) {
    case 'json':
      exportAsJSON(dataToExport);
      break;
    case 'html':
      exportAsHTML(dataToExport);
      break;
    case 'csv':
      exportAsCSV(dataToExport);
      break;
  }

  closeExportModal();
}

function exportAsJSON(data) {
  const exportData = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    count: data.length,
    bookmarks: data
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `screen-bookmarks-${Date.now()}.json`);
}

function exportAsHTML(data) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Screen Bookmarks Export</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; padding: 20px; }
    h1 { margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
    .card { background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .card img { width: 100%; aspect-ratio: 16/10; object-fit: cover; }
    .card-info { padding: 16px; }
    .card-title { font-weight: 600; margin-bottom: 8px; }
    .card-url { color: #1a73e8; font-size: 14px; word-break: break-all; margin-bottom: 8px; display: block; }
    .card-date { font-size: 12px; color: #666; margin-bottom: 8px; }
    .card-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px; }
    .tag { display: inline-block; padding: 2px 8px; background: #e8f0fe; color: #1a73e8; border-radius: 10px; font-size: 11px; }
    .card-text { font-size: 13px; color: #444; max-height: 100px; overflow-y: auto; background: #f8f9fa; padding: 10px; border-radius: 6px; }
  </style>
</head>
<body>
  <h1>Screen Bookmarks Export (${data.length} items)</h1>
  <p style="margin-bottom: 20px; color: #666;">Exported on ${new Date().toLocaleString()}</p>
  <div class="grid">
    ${data.map(b => `
    <div class="card">
      <img src="${b.screenshot}" alt="${escapeHtml(b.title)}">
      <div class="card-info">
        <div class="card-title">${escapeHtml(b.title)}</div>
        <a class="card-url" href="${b.url}" target="_blank">${b.url}</a>
        <div class="card-date">${new Date(b.timestamp).toLocaleString()}</div>
        ${(b.tags && b.tags.length > 0) ? `<div class="card-tags">${b.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        <div class="card-text">${escapeHtml(b.extractedText?.substring(0, 500) || 'No text')}</div>
      </div>
    </div>`).join('')}
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  downloadBlob(blob, `screen-bookmarks-${Date.now()}.html`);
}

function exportAsCSV(data) {
  const headers = ['Title', 'URL', 'Domain', 'Date', 'Tags', 'Extracted Text (truncated)'];
  const rows = data.map(b => [
    `"${b.title.replace(/"/g, '""')}"`,
    `"${b.url}"`,
    `"${b.domain}"`,
    `"${new Date(b.timestamp).toLocaleString()}"`,
    `"${(b.tags || []).join(', ').replace(/"/g, '""')}"`,
    `"${(b.extractedText || '').substring(0, 500).replace(/"/g, '""').replace(/\n/g, ' ')}"`
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  downloadBlob(blob, `screen-bookmarks-${Date.now()}.csv`);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function highlightText(text, query) {
  if (!query) return text;

  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
  return text.replace(regex, '<span class="highlight">$1</span>');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatDate(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now - date;

  // Less than 24 hours ago
  if (diff < 24 * 60 * 60 * 1000) {
    const hours = Math.floor(diff / (60 * 60 * 1000));
    if (hours < 1) {
      const minutes = Math.floor(diff / (60 * 1000));
      if (minutes < 1) return 'Just now';
      return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    }
    return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  }

  // Less than 7 days ago
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    return `${days} day${days !== 1 ? 's' : ''} ago`;
  }

  // Otherwise show full date
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
