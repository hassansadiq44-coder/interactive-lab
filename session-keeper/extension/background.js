// عامل الخلفية: شارة الأيقونة، المنبّه الاحتياطي، والإشعارات
importScripts('common.js');

const alarmName = tabId => 'tab:' + tabId;

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const tabId = sender.tab && sender.tab.id;

  if (msg.type === 'badge' && tabId != null) {
    chrome.action.setBadgeText({ tabId, text: msg.text || '' }).catch(() => {});
    if (msg.text) chrome.action.setBadgeBackgroundColor({ tabId, color: msg.color || '#188038' }).catch(() => {});
    return;
  }

  // منبّه احتياطي: كروم يبطّئ مؤقتات التبويبات المخفية، فالخلفية توقظ الصفحة بالوقت
  if (msg.type === 'schedule' && tabId != null) {
    chrome.alarms.create(alarmName(tabId), { when: Math.max(Date.now() + 1000, msg.at + 500) });
    return;
  }
  if (msg.type === 'unschedule' && tabId != null) {
    chrome.alarms.clear(alarmName(tabId));
    return;
  }

  if (msg.type === 'logout' && tabId != null) {
    chrome.notifications.create('logout:' + tabId + ':' + Date.now(), {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'انتهت الجلسة — ' + (msg.name || ''),
      message: (msg.reason || 'يبدو أن الموقع طلّعك') + '\nاضغط حتى تفتح التبويب.',
      priority: 2,
      requireInteraction: true
    });
    return;
  }

  if (msg.type === 'pauseAll') {
    chrome.storage.local.set({ pausedUntil: msg.until || 0 });
    reply({ ok: true });
    return;
  }
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name.startsWith('tab:')) {
    const tabId = Number(alarm.name.slice(4));
    chrome.tabs.sendMessage(tabId, { type: 'tick' }).catch(() => {});
  }
  if (alarm.name === 'resume') {
    chrome.storage.local.set({ pausedUntil: 0 });
  }
});

chrome.notifications.onClicked.addListener(id => {
  const m = id.match(/^logout:(\d+):/);
  if (!m) return;
  const tabId = Number(m[1]);
  chrome.tabs.get(tabId).then(tab => {
    chrome.tabs.update(tabId, { active: true });
    chrome.windows.update(tab.windowId, { focused: true });
  }).catch(() => {});
  chrome.notifications.clear(id);
});

chrome.tabs.onRemoved.addListener(tabId => chrome.alarms.clear(alarmName(tabId)));

// ---------- تحويل نافذة الـ popup لتبويب عادي ----------
// نفس اللي تسويه يدوياً: ناخذ رابط النافذة المنبثقة، نفتحه بتبويب عادي، ونسد النافذة
const handledPopups = new Set();

async function popupToTab(tab) {
  if (!tab || !/^https?:/i.test(tab.url || '') || handledPopups.has(tab.windowId)) return;
  handledPopups.add(tab.windowId); // نحجزها فوراً حتى ما تنفتح مرتين
  let win;
  try { win = await chrome.windows.get(tab.windowId); } catch { win = null; }
  if (!win || win.type !== 'popup') { handledPopups.delete(tab.windowId); return; }
  const { sites } = await SK.load();
  const site = SK.findSite(sites, tab.url);
  if (!site || !site.enabled || !site.popupToTab) { handledPopups.delete(tab.windowId); return; }
  return openAsTab(tab, win);
}

async function openAsTab(tab, win) {
  const url = tab.url;
  let target = null;
  try { target = await chrome.windows.getLastFocused({ windowTypes: ['normal'] }); } catch {}
  if (target && target.id !== win.id && target.type === 'normal') {
    await chrome.tabs.create({ windowId: target.id, url, active: true });
    chrome.windows.update(target.id, { focused: true }).catch(() => {});
  } else {
    await chrome.windows.create({ url, type: 'normal', focused: true });
  }
  chrome.windows.remove(win.id).catch(() => {});
  setTimeout(() => handledPopups.delete(win.id), 60000);
}

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.url || info.status === 'complete') popupToTab(tab);
});
chrome.tabs.onCreated.addListener(tab => { if (tab.url) popupToTab(tab); });

// إيقاف مؤقت لفترة: نضبط منبّه يرجّع التشغيل
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.pausedUntil) return;
  const until = changes.pausedUntil.newValue || 0;
  chrome.alarms.clear('resume');
  if (until > Date.now() && until < 8.64e15) chrome.alarms.create('resume', { when: until });
});

chrome.runtime.onInstalled.addListener(details => {
  if (details.reason === 'install') chrome.runtime.openOptionsPage();
});
