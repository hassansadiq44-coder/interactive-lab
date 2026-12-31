// أدوات مشتركة بين كل أجزاء الإضافة
const SK = (() => {
  const MODES = {
    combo: 'نبضة + نشاط (بدون رفرشة)',
    reload: 'رفرشة كاملة للصفحة',
    ping: 'نبضة خلفية فقط',
    activity: 'محاكاة نشاط فقط'
  };

  const DAY_NAMES = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  function newSite(pattern = '') {
    return {
      id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: pattern,
      pattern,
      enabled: true,
      mode: 'combo',
      intervalSec: 240,          // كل 4 دقائق
      pauseWhileActive: true,    // لا تنفّذ إذا كنت شغّال على الصفحة
      idleSec: 60,               // تعتبر "نشط" إذا تحركت خلال آخر دقيقة
      protectForms: true,        // لا رفرشة إذا كاتب شي غير محفوظ
      pingUrl: '',               // فارغ = نفس الصفحة
      popupToTab: true,          // افتح نافذة الـ popup بتبويب عادي تلقائياً
      notifyLogout: true,
      logoutUrlKeywords: 'login, signin, logout, تسجيل',
      logoutTextKeywords: 'انتهت الجلسة, session expired, session has expired, please log in',
      schedule: { enabled: false, days: [0, 1, 2, 3, 4], start: '08:00', end: '16:00' }
    };
  }

  const DEFAULTS = { sites: [], pausedUntil: 0 };

  async function load() {
    const data = await chrome.storage.local.get(DEFAULTS);
    data.sites = (data.sites || []).map(s => Object.assign(newSite(), s, {
      schedule: Object.assign(newSite().schedule, s.schedule || {})
    }));
    return data;
  }

  function save(patch) {
    return chrome.storage.local.set(patch);
  }

  function escapeRe(s) {
    return s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }

  // يدعم: example.com  |  example.com/path  |  *://*.example.com/app/*
  function matches(pattern, href) {
    pattern = (pattern || '').trim();
    if (!pattern) return false;
    let url;
    try { url = new URL(href); } catch { return false; }
    if (pattern.includes('*')) {
      const re = new RegExp('^' + pattern.split('*').map(escapeRe).join('.*') + '$', 'i');
      return re.test(href) || re.test(href.replace(/^https?:\/\//, ''));
    }
    const p = pattern.replace(/^https?:\/\//i, '').toLowerCase();
    if (p.includes('/')) {
      return (url.host + url.pathname + url.search).toLowerCase().startsWith(p);
    }
    const host = url.hostname.toLowerCase();
    const ph = p.split(':')[0];
    return host === ph || host.endsWith('.' + ph);
  }

  function findSite(sites, href) {
    return sites.find(s => matches(s.pattern, href)) || null;
  }

  function toMin(hhmm) {
    const [h, m] = (hhmm || '0:0').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function inSchedule(site, date = new Date()) {
    const sc = site.schedule;
    if (!sc || !sc.enabled) return true;
    const now = date.getHours() * 60 + date.getMinutes();
    const start = toMin(sc.start), end = toMin(sc.end);
    let day = date.getDay();
    if (start <= end) {
      return sc.days.includes(day) && now >= start && now < end;
    }
    // دوام ليلي يعبر منتصف الليل
    if (now >= start) return sc.days.includes(day);
    if (now < end) return sc.days.includes((day + 6) % 7);
    return false;
  }

  function keywords(str) {
    return (str || '').split(/[,،\n]/).map(k => k.trim().toLowerCase()).filter(Boolean);
  }

  function fmtLeft(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    if (s >= 3600) return Math.floor(s / 3600) + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function badgeLeft(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    if (s >= 3600) return Math.floor(s / 3600) + 'h';
    if (s >= 60) return Math.ceil(s / 60) + 'm';
    return String(s);
  }

  return { MODES, DAY_NAMES, newSite, load, save, matches, findSite, inSchedule, keywords, fmtLeft, badgeLeft };
})();
