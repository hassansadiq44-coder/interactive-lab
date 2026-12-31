// يشتغل داخل كل صفحة، ويتفعّل فقط إذا الموقع موجود بقائمتك
(() => {
  if (window.__sessionKeeperLoaded) return;
  window.__sessionKeeperLoaded = true;

  const st = {
    data: { sites: [], pausedUntil: 0 },
    site: null,
    href: location.href,
    nextAt: 0,
    lastActivity: 0,
    dirty: false,
    status: 'none',
    note: '',
    lastAction: null,
    logout: false,
    ticks: 0,
    badge: null
  };

  // ---------- رصد نشاطك الحقيقي ----------
  const ACT_EVENTS = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'pointerdown'];
  ACT_EVENTS.forEach(ev => window.addEventListener(ev, e => {
    if (e.isTrusted) st.lastActivity = Date.now();
  }, { capture: true, passive: true }));

  // ---------- حماية النماذج ----------
  function isEditable(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return !['button', 'submit', 'reset', 'image', 'hidden', 'checkbox', 'radio', 'range', 'color', 'file'].includes(t);
    }
    return false;
  }
  document.addEventListener('input', e => {
    if (e.isTrusted && isEditable(e.target)) st.dirty = true;
  }, true);
  document.addEventListener('submit', () => { st.dirty = false; }, true);

  function formBusy() {
    if (st.dirty) return true;
    const a = document.activeElement;
    if (isEditable(a)) {
      const v = a.isContentEditable ? a.textContent : a.value;
      if (v && String(v).trim()) return true;
    }
    return false;
  }

  // ---------- أدوات ----------
  function send(msg) {
    try { return chrome.runtime.sendMessage(msg).catch(() => {}); } catch { /* الإضافة انعادت تحميلها */ }
  }

  function setBadge(text, color) {
    const key = text + '|' + color;
    if (st.badge === key) return;
    st.badge = key;
    send({ type: 'badge', text, color });
  }

  function schedule(ms) {
    if (!st.site) return;
    st.nextAt = Date.now() + ms;
    send({ type: 'schedule', at: st.nextAt });
  }

  function intervalMs() {
    return Math.max(10, Number(st.site.intervalSec) || 240) * 1000;
  }

  // ---------- الإجراءات الثلاثة ----------
  async function doPing() {
    const url = (st.site.pingUrl || '').trim() || location.href;
    try {
      const r = await fetch(url, { credentials: 'include', cache: 'no-store', redirect: 'follow' });
      const kw = SK.keywords(st.site.logoutUrlKeywords);
      const finalUrl = (r.url || '').toLowerCase();
      const redirectedToLogin = r.redirected && kw.some(k => finalUrl.includes(k)) && !kw.some(k => url.toLowerCase().includes(k));
      if (r.status === 401 || r.status === 403 || redirectedToLogin) {
        flagLogout('النبضة رجعت ' + (redirectedToLogin ? 'تحويل لصفحة الدخول' : 'رمز ' + r.status));
        return false;
      }
      return r.ok || (r.status >= 200 && r.status < 400);
    } catch (e) {
      return false;
    }
  }

  function doActivity() {
    const w = window.innerWidth || 800, h = window.innerHeight || 600;
    const x = Math.floor(w * (0.3 + Math.random() * 0.4));
    const y = Math.floor(h * (0.3 + Math.random() * 0.4));
    const opts = { bubbles: true, cancelable: true, clientX: x, clientY: y, screenX: x, screenY: y, view: window };
    const target = document.elementFromPoint(x, y) || document.body || document.documentElement;
    try {
      target.dispatchEvent(new PointerEvent('pointermove', opts));
      target.dispatchEvent(new MouseEvent('mousemove', opts));
      document.dispatchEvent(new MouseEvent('mousemove', opts));
      window.dispatchEvent(new Event('scroll'));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftLeft', bubbles: true }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', code: 'ShiftLeft', bubbles: true }));
    } catch { /* تجاهل */ }
    return true;
  }

  function record(type, ok, note) {
    st.lastAction = { type, ok, at: Date.now() };
    st.note = note || '';
  }

  async function fire(force) {
    const s = st.site;
    if (!s) return;
    const now = Date.now();
    const userActive = now - st.lastActivity < (Number(s.idleSec) || 60) * 1000;
    const mode = s.mode;

    if (mode === 'reload') {
      const blockedActive = !force && s.pauseWhileActive && userActive;
      const blockedForm = !force && s.protectForms && formBusy();
      if (blockedActive || blockedForm) {
        // بدل الرفرشة: نبضة صامتة تحافظ على الجلسة بدون ما تخرب شغلك
        const ok = await doPing();
        record('ping', ok, blockedForm ? 'ما رفرشت لأن عندك كتابة غير محفوظة — سويت نبضة بدلها' : 'ما رفرشت لأنك شغّال — سويت نبضة بدلها');
        schedule(intervalMs());
        return;
      }
      record('reload', true);
      try { sessionStorage.setItem('__sk_reloaded', String(now)); } catch {}
      location.reload();
      return;
    }

    if (mode === 'ping') {
      const ok = await doPing();
      record('ping', ok);
      schedule(intervalMs());
      return;
    }

    if (mode === 'activity') {
      if (!force && s.pauseWhileActive && userActive) {
        record('skip', true, 'تخطيت المحاكاة لأنك شغّال فعلاً');
      } else {
        record('activity', doActivity());
      }
      schedule(intervalMs());
      return;
    }

    // combo: نبضة دائماً + محاكاة إذا ما كنت شغّال
    const ok = await doPing();
    if (force || !(s.pauseWhileActive && userActive)) doActivity();
    record('combo', ok);
    schedule(intervalMs());
  }

  // ---------- كشف الطرد ----------
  function flagLogout(reason) {
    if (st.logout || !st.site || !st.site.notifyLogout) return;
    st.logout = true;
    st.note = reason;
    send({ type: 'logout', name: st.site.name || st.site.pattern, reason });
  }

  function checkLogout() {
    const s = st.site;
    if (!s || !s.notifyLogout || st.logout) return;
    const urlKw = SK.keywords(s.logoutUrlKeywords);
    const href = (location.pathname + location.search + location.hash).toLowerCase();
    const hitUrl = urlKw.find(k => href.includes(k));
    if (hitUrl) return flagLogout('الرابط صار فيه «' + hitUrl + '»');
    const txtKw = SK.keywords(s.logoutTextKeywords);
    if (!txtKw.length || !document.body) return;
    const text = (document.title + ' ' + (document.body.innerText || '').slice(0, 30000)).toLowerCase();
    const hitTxt = txtKw.find(k => text.includes(k));
    if (hitTxt) flagLogout('ظهرت عبارة «' + hitTxt + '»');
  }

  // ---------- الحلقة الرئيسية ----------
  function evaluate(resetTimer) {
    const prevId = st.site && st.site.id;
    const prevInterval = st.site && st.site.intervalSec;
    st.site = SK.findSite(st.data.sites, location.href);
    if (!st.site) {
      st.status = 'none';
      setBadge('', '#000000');
      send({ type: 'unschedule' });
      return;
    }
    if (resetTimer || st.site.id !== prevId || st.site.intervalSec !== prevInterval || !st.nextAt) {
      schedule(intervalMs());
    }
  }

  async function tick() {
    st.ticks++;
    if (location.href !== st.href) {
      st.href = location.href;
      st.logout = false;
      evaluate(true);
    }
    const s = st.site;
    if (!s) return;
    const now = Date.now();

    if (!s.enabled) { st.status = 'disabled'; return setBadge('', '#000000'); }
    if (st.data.pausedUntil > now) { st.status = 'paused'; return setBadge('II', '#8a8f98'); }
    if (!SK.inSchedule(s)) { st.status = 'off'; return setBadge('off', '#8a8f98'); }

    if (st.ticks % 15 === 0) checkLogout();
    if (st.logout) { st.status = 'logout'; return setBadge('!', '#d93025'); }

    st.status = 'running';
    if (now >= st.nextAt) {
      st.nextAt = Infinity; // يمنع التكرار أثناء التنفيذ
      await fire(false);
    }
    if (st.nextAt !== Infinity) setBadge(SK.badgeLeft(st.nextAt - Date.now()), '#188038');
  }

  // ---------- الرسائل ----------
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.type === 'tick') { tick(); return; }
    if (msg.type === 'status') {
      reply({
        matched: !!st.site,
        site: st.site,
        status: st.status,
        nextAt: st.nextAt,
        lastActivity: st.lastActivity,
        formBusy: formBusy(),
        lastAction: st.lastAction,
        note: st.note,
        pausedUntil: st.data.pausedUntil
      });
      return;
    }
    if (msg.type === 'fireNow') {
      fire(true).then(() => reply({ ok: true }));
      return true;
    }
    if (msg.type === 'resume') {
      st.logout = false; st.note = '';
      schedule(intervalMs());
      reply({ ok: true });
      return;
    }
  });

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local') return;
    st.data = await SK.load();
    evaluate(false);
    tick();
  });

  (async () => {
    st.data = await SK.load();
    evaluate(true);
    setInterval(tick, 1000);
    setTimeout(checkLogout, 3000);
    tick();
  })();
})();
