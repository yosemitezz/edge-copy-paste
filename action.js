chrome.action.onClicked.addListener(tab => {
  const url = new URL(chrome.runtime.getURL("popup.html"));
  url.searchParams.set("tab", tab.id);
  chrome.tabs.create({ url: url.href, openerTabId: tab.id, windowId: tab.windowId });
});
