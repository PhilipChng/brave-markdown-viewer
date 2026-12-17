const reader = chrome.runtime.getURL('reader.html');

function openReader() {
  return chrome.tabs.create({ url: reader });
}

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id !== undefined && /^(https?|file):/.test(tab.url ?? '')) {
    try {
      const target = { tabId: tab.id };
      const [check] = await chrome.scripting.executeScript({
        target,
        func: () =>
          ['text/plain', 'text/markdown', 'text/x-markdown'].includes(document.contentType),
      });
      if (check?.result) {
        const [preview] = await chrome.scripting.executeScript({
          target,
          files: ['content.js', 'manual.js'],
        });
        if (preview?.result) return;
      }
    } catch {
      // Restricted tabs and files without URL access can still use the file picker.
    }
  }
  await openReader();
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message === 'open-reader') void openReader();
  if (message === 'file-settings') {
    void chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
  }
});
