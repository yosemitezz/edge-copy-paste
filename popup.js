const site = document.querySelector("#site");
const state = document.querySelector("#state");
const toggle = document.querySelector("#toggle");
const note = document.querySelector("#note");
let tabId;
let pattern;
let scriptId;
let enabled;

async function showSetting() {
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] });
  enabled = scripts.length > 0 && await chrome.permissions.contains({ origins: [pattern] });
  state.textContent = enabled ? "此网站已开启" : "此网站尚未开启";
  toggle.textContent = enabled ? "关闭并刷新" : "开启并刷新";
  toggle.disabled = false;
}

async function initialize() {
  const id = new URLSearchParams(location.search).get("tab");
  const tab = id && await chrome.tabs.get(Number(id));
  if (!tab?.url || !/^https?:\/\//.test(tab.url)) {
    state.textContent = "请在需要复制粘贴的普通网页上打开扩展。";
    toggle.hidden = note.hidden = true;
    return;
  }
  const url = new URL(tab.url);
  tabId = tab.id;
  // Chromium host permissions cover all ports for this scheme and hostname.
  pattern = url.protocol + "//" + url.hostname + "/*";
  scriptId = "site-" + encodeURIComponent(pattern);
  site.textContent = url.protocol + "//" + url.hostname;
  await showSetting();
}

toggle.addEventListener("click", async () => {
  toggle.disabled = true;
  try {
    if (enabled) {
      await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
      await chrome.permissions.remove({ origins: [pattern] });
    } else {
      const granted = await chrome.permissions.request({ origins: [pattern] });
      if (!granted) {
        state.textContent = "未获得此网站的权限，可重新开启。";
        return;
      }
      // A user may have revoked the host permission from Edge's own menu.
      const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] });
      if (!existing.length) {
        await chrome.scripting.registerContentScripts([{
          id: scriptId, matches: [pattern], js: ["restore.js"], css: ["selection.css"],
          runAt: "document_start", allFrames: true, persistAcrossSessions: true
        }]);
      }
    }
    const updated = await chrome.tabs.get(tabId);
    const currentUrl = updated.url && new URL(updated.url);
    if (currentUrl && currentUrl.protocol + "//" + currentUrl.hostname === site.textContent) {
      await chrome.tabs.reload(tabId);
      await chrome.tabs.update(tabId, { active: true });
    }
    const current = await chrome.tabs.getCurrent();
    if (current) await chrome.tabs.remove(current.id);
  } catch (error) {
    await showSetting().catch(() => {});
    state.textContent = "操作未完成：" + error.message;
  } finally {
    toggle.disabled = false;
  }
});

initialize().catch(error => {
  state.textContent = "无法读取此网站的设置：" + error.message;
});
