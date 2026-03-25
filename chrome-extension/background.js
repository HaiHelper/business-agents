// Background service worker — handles messages from content scripts and popup

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SAVE_SCRAPE') {
    chrome.storage.local.set({ pendingScrape: message.data }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === 'GET_PENDING') {
    chrome.storage.local.get(null, (items) => {
      sendResponse(items);
    });
    return true;
  }
});

// Badge: show count of pending items in storage
async function updateBadge() {
  const items = await chrome.storage.local.get(null);
  const pendingKeys = Object.keys(items).filter(k => k.startsWith('pending'));
  const count = pendingKeys.length;
  chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#7c6af7' });
}

chrome.storage.onChanged.addListener(updateBadge);
