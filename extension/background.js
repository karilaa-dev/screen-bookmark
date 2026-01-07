// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
  try {
    // Capture visible tab as screenshot
    const screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'png'
    });

    // Inject content script to extract text
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageContent
    });

    const pageContent = results[0]?.result || { text: '', title: '' };

    // Create bookmark entry
    const bookmark = {
      id: Date.now().toString(),
      url: tab.url,
      title: tab.title || pageContent.title || 'Untitled',
      screenshot: screenshotDataUrl,
      extractedText: pageContent.text,
      timestamp: new Date().toISOString(),
      domain: new URL(tab.url).hostname,
      tags: []
    };

    // Save to storage
    const { bookmarks = [] } = await chrome.storage.local.get('bookmarks');
    bookmarks.unshift(bookmark);
    await chrome.storage.local.set({ bookmarks });

    // Check if popup should be shown
    const { settings = { showPopup: true } } = await chrome.storage.local.get('settings');

    if (settings.showPopup) {
      // Show popup notification
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: showSaveNotification,
        args: [bookmark.title]
      });
    }

    // Show badge
    chrome.action.setBadgeText({ text: '✓', tabId: tab.id });
    chrome.action.setBadgeBackgroundColor({ color: '#4CAF50', tabId: tab.id });

    setTimeout(() => {
      chrome.action.setBadgeText({ text: '', tabId: tab.id });
    }, 2000);

  } catch (error) {
    console.error('Error saving screenshot:', error);

    // Get user-friendly error message
    let errorMessage = 'An unknown error occurred';
    if (error.message) {
      if (error.message.includes('Cannot access a chrome://')) {
        errorMessage = 'Cannot capture Chrome internal pages (chrome://)';
      } else if (error.message.includes('Cannot access a chrome-extension://')) {
        errorMessage = 'Cannot capture extension pages';
      } else if (error.message.includes('No tab with id')) {
        errorMessage = 'Tab was closed before capture completed';
      } else if (error.message.includes('Cannot access contents of url')) {
        errorMessage = 'Cannot access this page (restricted URL)';
      } else if (error.message.includes('QUOTA_BYTES')) {
        errorMessage = 'Storage is full. Please delete some old screenshots';
      } else {
        errorMessage = error.message;
      }
    }

    // Show Chrome notification (works even on restricted pages)
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Screenshot Failed',
      message: errorMessage,
      priority: 2
    });

    chrome.action.setBadgeText({ text: '!', tabId: tab.id });
    chrome.action.setBadgeBackgroundColor({ color: '#f44336', tabId: tab.id });

    setTimeout(() => {
      chrome.action.setBadgeText({ text: '', tabId: tab.id });
    }, 2000);
  }
});

// Function to show save notification (injected into page)
function showSaveNotification(title) {
  // Remove existing notification if any
  const existing = document.getElementById('screen-bookmark-notification');
  if (existing) existing.remove();

  // Create notification element
  const notification = document.createElement('div');
  notification.id = 'screen-bookmark-notification';
  notification.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      background: #1a1a1a;
      color: white;
      padding: 16px 20px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      max-width: 350px;
      animation: slideIn 0.3s ease-out;
      display: flex;
      align-items: flex-start;
      gap: 12px;
    ">
      <div style="
        width: 32px;
        height: 32px;
        background: #4CAF50;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div style="flex: 1; min-width: 0;">
        <div style="font-weight: 600; margin-bottom: 4px;">Screenshot Saved</div>
        <div style="color: #b0b0b0; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${title}</div>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" style="
        background: none;
        border: none;
        color: #808080;
        cursor: pointer;
        padding: 4px;
        font-size: 18px;
        line-height: 1;
        flex-shrink: 0;
      ">&times;</button>
    </div>
    <style>
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    </style>
  `;

  document.body.appendChild(notification);

  // Auto-remove after 3 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.firstElementChild.style.animation = 'slideOut 0.3s ease-in forwards';
      setTimeout(() => notification.remove(), 300);
    }
  }, 3000);
}

// Function to be injected into the page
function extractPageContent() {
  // Get page title
  const title = document.title;

  // Extract visible text content
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;

        // Skip hidden elements and scripts
        const style = window.getComputedStyle(parent);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return NodeFilter.FILTER_REJECT;
        }

        const tagName = parent.tagName.toLowerCase();
        if (['script', 'style', 'noscript', 'iframe'].includes(tagName)) {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const textParts = [];
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent.trim();
    if (text) {
      textParts.push(text);
    }
  }

  // Limit text length to avoid storage issues
  const fullText = textParts.join(' ').replace(/\s+/g, ' ').trim();
  const maxLength = 50000;
  const text = fullText.length > maxLength
    ? fullText.substring(0, maxLength) + '...'
    : fullText;

  return { title, text };
}

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'openHistory',
    title: 'View Screenshot History',
    contexts: ['action']
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'openHistory') {
    chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
  }
});

// Handle messages from history page
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openHistory') {
    chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
  }
  return true;
});
