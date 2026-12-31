const $ = s => document.querySelector(s);
const view = $('#view');
let tab, data, info, timer;

const PRESETS = [30, 60, 120, 180, 240, 300, 600, 900, 1800, 3600];
function labelSec(s) {
  if (s < 60) return s + ' ثانية';
  if (s < 3600) return (s / 60) + ' دقيقة';
  return (s / 3600) + ' ساعة';
}
const ACTION_NAMES = { reload: 'رفرشة', ping: 'نبضة', activity: 'محاكاة نشاط', combo: 'نبضة + نشاط', skip: 'تخطّي' };
function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'قبل ' + s + ' ثانية';
  return 'قبل ' + Math.round(s / 60) + ' دقيقة';
}

$('#openOptions').onclick = e => { e.preventDefault(); chrome.runtime.openOptionsPage(); };

async function ask(msg) {
  try { return await chrome.tabs.sendMessage(tab.id, msg); } catch { return null; }
}

async function updateSite(patch) {
  const d = await SK.load();
  const s = d.sites.find(x => x.id === info.site.id);
  if (!s) return;
  Object.assign(s, patch);
  await SK.save({ sites: d.sites });
}

function statusChip() {
  const map = {
    running: ['green', 'شغّال'], paused: ['gray', 'موقوف مؤقتاً'], off: ['gray', 'خارج الدوام المحدد'],
    logout: ['red', 'طلعك الموقع'], disabled: ['gray', 'معطّل لهذا الموقع']
  };
  const [c, t] = map[info.status] || ['gray', info.status];
  return `<span class="chip ${c}">${t}</span>`;
}

function render() {
  const url = tab && tab.url || '';
  const isWeb = /^https?:/i.test(url);
  if (!isWeb) {
    view.innerHTML = `<div class="card center muted">هذي الصفحة ما تدعمها الإضافة.<br>افتح الموقع اللي تريد تحافظ على جلسته.</div>`;
    return;
  }
  const host = new URL(url).hostname.replace(/^www\./, '');
  const configured = SK.findSite(data.sites, url);

  if (!info) {
    view.innerHTML = configured
      ? `<div class="card center stack"><div>الموقع مضاف، بس الصفحة انفتحت قبل تثبيت الإضافة أو تحديثها.</div>
         <button class="primary" id="reloadTab">حدّث الصفحة مرة وحدة حتى تشتغل</button></div>`
      : addCard(host);
    bind(host);
    return;
  }
  if (!info.matched) { view.innerHTML = addCard(host); bind(host); return; }

  const s = info.site;
  const left = info.nextAt && isFinite(info.nextAt) ? info.nextAt - Date.now() : 0;
  const options = (PRESETS.includes(s.intervalSec) ? PRESETS : [...PRESETS, s.intervalSec].sort((a, b) => a - b))
    .map(v => `<option value="${v}" ${v === s.intervalSec ? 'selected' : ''}>كل ${labelSec(v)}</option>`).join('');
  const modes = Object.entries(SK.MODES).map(([k, v]) => `<option value="${k}" ${k === s.mode ? 'selected' : ''}>${v}</option>`).join('');

  let notes = '';
  if (info.status === 'logout') notes += `<div class="note red">${info.note || 'يبدو أن الجلسة انتهت.'}</div>`;
  else if (info.note) notes += `<div class="note">${info.note}</div>`;
  if (info.formBusy && s.mode === 'reload' && s.protectForms) notes += `<div class="note">عندك كتابة غير محفوظة — الرفرشة راح تتحول لنبضة صامتة.</div>`;

  view.innerHTML = `
    <div class="card stack">
      <div class="row" style="justify-content:space-between">
        <strong style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(s.name || s.pattern)}</strong>
        <span style="flex:0 0 auto">${statusChip()}</span>
        <label class="switch" title="تشغيل/إيقاف لهذا الموقع"><input type="checkbox" id="enabled" ${s.enabled ? 'checked' : ''}><span></span></label>
      </div>
      <div class="big" id="countdown">${info.status === 'running' ? SK.fmtLeft(left) : '—'}</div>
      <div class="center muted">${info.status === 'running' ? 'المتبقي للإجراء الجاي' : ''}
        ${info.lastAction ? `<br>آخر إجراء: ${ACTION_NAMES[info.lastAction.type] || ''} ${info.lastAction.ok ? '✓' : '✗'} — ${ago(info.lastAction.at)}` : ''}</div>
      ${notes}
      <div class="row">
        <select id="mode">${modes}</select>
      </div>
      <div class="row">
        <select id="interval">${options}</select>
      </div>
      <div class="row">
        <button class="primary" id="fireNow">نفّذ الآن</button>
        ${info.status === 'logout' ? '<button id="resume">رجعت سجلت — كمّل</button>' : ''}
      </div>
    </div>`;
  bind(host);
}

function addCard(host) {
  return `<div class="card center stack">
    <div class="muted">هذا الموقع مو مضاف لقائمة الحماية</div>
    <div class="host">${escapeHtml(host)}</div>
    <button class="primary" id="addSite">أضف هذا الموقع</button>
  </div>`;
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function bind(host) {
  const on = (id, ev, fn) => { const el = $('#' + id); if (el) el[ev] = fn; };
  on('addSite', 'onclick', async () => {
    const d = await SK.load();
    const s = SK.newSite(host);
    d.sites.push(s);
    await SK.save({ sites: d.sites });
    // الصفحة الحالية تلتقط الإعدادات مباشرة؛ إذا السكربت مو موجود نحدّثها
    setTimeout(refresh, 400);
    if (!info) chrome.tabs.reload(tab.id);
  });
  on('reloadTab', 'onclick', () => { chrome.tabs.reload(tab.id); window.close(); });
  on('enabled', 'onchange', e => updateSite({ enabled: e.target.checked }).then(() => setTimeout(refresh, 200)));
  on('mode', 'onchange', e => updateSite({ mode: e.target.value }).then(() => setTimeout(refresh, 200)));
  on('interval', 'onchange', e => updateSite({ intervalSec: Number(e.target.value) }).then(() => setTimeout(refresh, 200)));
  on('fireNow', 'onclick', async () => {
    if (info.site.mode === 'reload' && info.formBusy && !confirm('عندك كتابة غير محفوظة، الرفرشة راح تضيّعها. أكمل؟')) return;
    await ask({ type: 'fireNow' });
    setTimeout(refresh, 300);
  });
  on('resume', 'onclick', async () => { await ask({ type: 'resume' }); refresh(); });
}

function renderPause() {
  const p = data.pausedUntil;
  const paused = p > Date.now();
  $('#resumeAll').hidden = !paused;
  $('#pauseBtns').hidden = paused;
  $('#pauseState').textContent = !paused ? '' :
    p > 8e15 ? 'موقوف لحد ما ترجّعه' : 'يرجع الساعة ' + new Date(p).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });
}
document.querySelectorAll('#pauseBtns button').forEach(b => b.onclick = async () => {
  const m = Number(b.dataset.min);
  await SK.save({ pausedUntil: m < 0 ? 8.64e15 : Date.now() + m * 60000 });
  refresh();
});
$('#resumeAll').onclick = async () => { await SK.save({ pausedUntil: 0 }); refresh(); };

async function refresh() {
  data = await SK.load();
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  info = tab && /^https?:/i.test(tab.url || '') ? await ask({ type: 'status' }) : null;
  render();
  renderPause();
}

refresh();
timer = setInterval(() => {
  const el = $('#countdown');
  if (el && info && info.status === 'running' && isFinite(info.nextAt)) el.textContent = SK.fmtLeft(info.nextAt - Date.now());
}, 1000);
// تحديث الحالة كل 5 ثواني حتى تبين النتائج الجديدة
setInterval(async () => {
  if (document.activeElement && document.activeElement.tagName === 'SELECT') return;
  const fresh = await ask({ type: 'status' });
  if (fresh && info && (fresh.status !== info.status || fresh.nextAt !== info.nextAt || JSON.stringify(fresh.lastAction) !== JSON.stringify(info.lastAction))) {
    info = fresh; render();
  }
}, 5000);
