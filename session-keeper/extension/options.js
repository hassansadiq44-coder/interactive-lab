const $ = s => document.querySelector(s);
const list = $('#sites');
const tpl = $('#tpl');
let sites = [];
let saveTimer;

function flashSaved() {
  const el = $('#saved');
  el.classList.add('show');
  clearTimeout(flashSaved.t);
  flashSaved.t = setTimeout(() => el.classList.remove('show'), 1200);
}

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    await SK.save({ sites });
    flashSaved();
  }, 350);
}

function splitInterval(sec) {
  if (sec % 3600 === 0) return [sec / 3600, 3600];
  if (sec % 60 === 0) return [sec / 60, 60];
  return [sec, 1];
}

function render() {
  list.innerHTML = '';
  if (!sites.length) {
    list.innerHTML = '<div class="card empty muted">ما في مواقع بعد. اكتب رابط الموقع فوق واضغط «أضف موقع»، أو افتح الموقع واضغط أيقونة الإضافة.</div>';
    return;
  }
  sites.forEach(site => list.appendChild(buildCard(site)));
}

function buildCard(site) {
  const node = tpl.content.firstElementChild.cloneNode(true);

  const modeSel = node.querySelector('[data-k="mode"]');
  Object.entries(SK.MODES).forEach(([k, v]) => modeSel.add(new Option(v, k)));

  node.querySelectorAll('[data-k]').forEach(el => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') el.checked = !!site[k];
    else el.value = site[k] ?? '';
    el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.type === 'number') v = Math.max(Number(el.min) || 0, Number(v) || 0);
      if (k === 'pattern') v = v.trim();
      site[k] = v;
      persist();
    });
  });

  // المدة
  const num = node.querySelector('[data-iv="num"]');
  const unit = node.querySelector('[data-iv="unit"]');
  const [n, u] = splitInterval(site.intervalSec);
  num.value = n; unit.value = String(u);
  const setIv = () => {
    site.intervalSec = Math.max(10, Math.round((Number(num.value) || 1) * Number(unit.value)));
    persist();
  };
  num.addEventListener('input', setIv);
  unit.addEventListener('change', setIv);

  // الجدول
  node.querySelectorAll('[data-s]').forEach(el => {
    const k = el.dataset.s;
    if (el.type === 'checkbox') el.checked = !!site.schedule[k];
    else el.value = site.schedule[k];
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
      site.schedule[k] = el.type === 'checkbox' ? el.checked : el.value;
      persist();
    });
  });
  const days = node.querySelector('[data-days]');
  // نبدأ من السبت حسب الأسبوع العراقي
  [6, 0, 1, 2, 3, 4, 5].forEach(d => {
    const lab = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = site.schedule.days.includes(d);
    cb.onchange = () => {
      const set = new Set(site.schedule.days);
      cb.checked ? set.add(d) : set.delete(d);
      site.schedule.days = [...set].sort();
      persist();
    };
    lab.append(cb, SK.DAY_NAMES[d]);
    days.appendChild(lab);
  });

  node.querySelector('[data-act="del"]').onclick = () => {
    if (!confirm('تحذف «' + (site.name || site.pattern) + '»؟')) return;
    sites = sites.filter(s => s !== site);
    persist();
    render();
  };

  return node;
}

function normalizePattern(raw) {
  raw = raw.trim();
  if (!raw || raw.includes('*')) return raw;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    const path = u.pathname.replace(/\/+$/, '');
    return u.hostname.replace(/^www\./, '') + (path && path !== '' ? path : '');
  } catch { return raw; }
}

$('#addBtn').onclick = () => {
  const p = normalizePattern($('#newPattern').value);
  if (!p) return $('#newPattern').focus();
  sites.push(SK.newSite(p));
  $('#newPattern').value = '';
  persist();
  render();
};
$('#newPattern').addEventListener('keydown', e => { if (e.key === 'Enter') $('#addBtn').click(); });

(async () => {
  sites = (await SK.load()).sites;
  render();
})();

// إذا انضاف موقع من النافذة الصغيرة والصفحة مفتوحة
chrome.storage.onChanged.addListener(async (ch, area) => {
  if (area !== 'local' || !ch.sites) return;
  if (JSON.stringify(ch.sites.newValue) === JSON.stringify(sites)) return;
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.site')) return;
  sites = (await SK.load()).sites;
  render();
});
