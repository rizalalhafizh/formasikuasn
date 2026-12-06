// FormasiKuASN frontend: muat data ringkas, saring di browser, tampilkan tabel.

const PAGE = 40;
const SL_KEY = 'formasikuasn:shortlist';
const SIAP_KEY = 'formasikuasn:siap';
const SSCASN = 'https://sscasn.bkn.go.id/';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const nf = new Intl.NumberFormat('id-ID');
const readSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch { return new Set(); } };
const saveSet = (k, s) => localStorage.setItem(k, JSON.stringify([...s]));

const state = {
  items: [],
  byId: new Map(),
  jurusan: [],
  jurusanCount: [],
  jurNorm: [],
  view: 'hasil',
  shown: PAGE,
  open: new Set(),
  shortlist: readSet(SL_KEY),
  siap: readSet(SIAP_KEY),   // nama syarat yang sudah ditandai siap, berlaku lintas formasi
  f: emptyFilters(),
  jurSet: null,
  results: [],
  menuProp: 'provinsi',
};

function emptyFilters() {
  return { jurusan: '', q: '', provinsi: new Set(), instansi: new Set(), jenis: new Set(), gaji: 0, usia: 0, nostr: false, notoefl: false, lokasipasti: false, sort: 'kebutuhan' };
}

// ---------- teks ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toUpperCase()
  .replace(/\bKEDOKTERAN\b/g, 'DOKTER')
  .replace(/\bS\s*-?\s*(\d)\b/g, 'S-$1')
  .replace(/\bD\s*-?\s*(IV|III|II|I|4|3|2|1)\b/g, (m, d) => 'D-' + ({ 4: 'IV', 3: 'III', 2: 'II', 1: 'I' }[d] || d))
  .replace(/[^A-Z0-9\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
const tokens = (s) => norm(s).split(' ').filter((t) => t.length > 1 || /\d/.test(t));
const juta = (n) => (n == null ? null : (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }));
const rupiah = (n) => (n == null ? '–' : 'Rp' + nf.format(n));
const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const KHUSUS = { 'PENYANDANG DISABILITAS': 'Disabilitas', 'PUTRA/PUTRI PAPUA': 'Putra/Putri Papua', 'LULUSAN TERBAIK': 'Lulusan terbaik' };
const GENERIC_UNIT = /^(sub)?bagian (tata usaha|umum)|^subbagian|^seksi wilayah|^urusan/i;
const PULAU_JAWA = ['DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Banten'];
const jenisLabel = (v) => KHUSUS[v] || smartCase(v);

function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/(?!^)\b(Dan|Atau|Di|Ke|Dari|Yang|Untuk)\b/g, (w) => w.toLowerCase());
}
// Teks portal sering ditulis kapital semua. Ubah bagian yang kapital semua saja,
// mis. "PENATA LAYANAN OPERASIONAL (Wali Asuh)" menjadi "Penata Layanan Operasional (Wali Asuh)".
function smartCase(s) {
  if (s === s.toUpperCase()) return titleCase(s);
  return s.replace(/^[^a-z(]{4,}(?=\s*\()/, (m) => (m === m.toUpperCase() ? titleCase(m) : m));
}
// Nama jurusan: "S-1 PENDIDIKAN TEKNOLOGI INFORMASI" menjadi "S-1 Pendidikan Teknologi Informasi".
const AKRONIM = new Set(['SMK', 'SMA', 'SMU', 'SMP', 'SLTA', 'SUPM', 'IPS', 'IPA', 'SDM', 'MIPA', 'PGSD', 'PAUD', 'SD', 'TK', 'PGMI', 'SSP', 'SDMA', 'MA', 'MAK', 'PPKN', 'PJOK', 'TIK', 'DKV', 'K3', 'IT']);
const KECIL = new Set(['DAN', 'ATAU', 'DI', 'KE', 'DARI', 'YANG', 'UNTUK', 'DENGAN']);
const jurCase = (s) => String(s).replace(/[A-Z0-9]+/g, (w, i, all) => {
  if (w.length === 1 || /\d/.test(w) || AKRONIM.has(w)) return w;
  if (all[i - 1] === '-' && /^[IVX]+$/.test(w)) return w;
  if (i > 0 && KECIL.has(w)) return w.toLowerCase();
  return w[0] + w.slice(1).toLowerCase();
});

// ---------- data ----------
async function load() {
  const res = await fetch('data/formasi.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Data belum tersedia.');
  const data = await res.json();
  const F = Object.fromEntries(data.fields.map((f, i) => [f, i]));
  const D = data.dict;
  state.jurusan = D.jurusan;
  state.jurNorm = D.jurusan.map(norm);
  state.jurusanCount = new Array(D.jurusan.length).fill(0);

  state.items = data.rows.map((r) => {
    const instansi = D.instansi[r[F.instansi]];
    const lokasi = D.lokasi[r[F.lokasi]];
    const parts = lokasi.split('|').map((s) => smartCase(s.trim())).filter(Boolean);
    const unitParts = (parts[0].toLowerCase() === instansi.toLowerCase() ? parts.slice(1) : parts);
    const meaningful = unitParts.filter((p, i) => i === 0 || !GENERIC_UNIT.test(p));
    const syarat = r[F.syarat].map((i) => {
      const s = D.syarat[i];
      return { wajib: s[0] === '1', nama: s.slice(2) };
    });
    const jur = r[F.jurusan];
    for (const j of jur) state.jurusanCount[j]++;
    const jabatan = smartCase(D.jabatan[r[F.jabatan]]);
    return {
      id: r[F.id],
      instansi,
      jenis: D.jenis_formasi[r[F.jenis_formasi]],
      jabatan,
      lokasi,
      lokasiParts: parts,
      unit: meaningful.slice(-2).join(' · '),
      provinsi: D.provinsi[r[F.provinsi]],
      yakin: ['tidak', 'ya', 'tebakan'][r[F.provinsi_yakin]],
      kebutuhan: r[F.kebutuhan],
      usiaMin: r[F.usia_min],
      usiaMax: r[F.usia_max],
      gajiMin: r[F.gaji_min],
      gajiMax: r[F.gaji_max],
      str: !!r[F.butuh_str],
      toefl: syarat.some((s) => s.wajib && /toefl|ielts|bahasa inggris/i.test(s.nama)),
      jur,
      syarat,
      jobdesc: D.jobdesc[r[F.jobdesc]],
      hay: norm(`${jabatan} ${instansi} ${lokasi}`),
    };
  });
  state.byId = new Map(state.items.map((x) => [x.id, x]));

  const tgl = new Date(data.updated).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
  const total = state.items.reduce((s, x) => s + x.kebutuhan, 0);
  const ev = data.events?.length > 1 ? ` dari ${data.events.length} seleksi` : '';
  $('#meta').innerHTML = `${nf.format(state.items.length)} formasi, ${nf.format(total)} kebutuhan${ev}.<br>Diperbarui ${esc(tgl)} WIB.`;
  $('#meta').title = (data.events || []).join(', ');
  $('#count-all').textContent = nf.format(state.items.length);
}

// ---------- filter ----------
function computeJurSet(input) {
  if (!input.trim()) return null;
  const exact = norm(input);
  const exactIdx = state.jurNorm.indexOf(exact);
  if (exactIdx >= 0) return new Set([exactIdx]);
  const toks = tokens(input);
  const set = new Set();
  state.jurNorm.forEach((j, i) => { if (toks.every((t) => j.includes(t))) set.add(i); });
  return set;
}

function passes(x, f, skip) {
  if (state.jurSet && !x.jur.some((j) => state.jurSet.has(j))) return false;
  if (f.qt.length && !f.qt.every((t) => x.hay.includes(t))) return false;
  if (skip !== 'provinsi' && f.provinsi.size && !f.provinsi.has(x.provinsi)) return false;
  if (skip !== 'instansi' && f.instansi.size && !f.instansi.has(x.instansi)) return false;
  if (skip !== 'jenis' && f.jenis.size && !f.jenis.has(x.jenis)) return false;
  if (skip !== 'gaji' && f.gaji && (x.gajiMax || 0) < f.gaji) return false;
  if (skip !== 'usia' && f.usia && ((x.usiaMin ?? 0) > f.usia || f.usia > (x.usiaMax ?? 99))) return false;
  if (skip !== 'syarat') {
    if (f.nostr && x.str) return false;
    if (f.notoefl && x.toefl) return false;
    if (f.lokasipasti && x.yakin !== 'ya') return false;
  }
  return true;
}

const SORTS = {
  kebutuhan: (a, b) => b.kebutuhan - a.kebutuhan || (b.gajiMax || 0) - (a.gajiMax || 0),
  gaji: (a, b) => (b.gajiMax || 0) - (a.gajiMax || 0) || b.kebutuhan - a.kebutuhan,
  jabatan: (a, b) => a.jabatan.localeCompare(b.jabatan, 'id') || a.instansi.localeCompare(b.instansi, 'id'),
};

const curF = () => ({ ...state.f, qt: tokens(state.f.q) });

function apply({ keepPage = false } = {}) {
  const f = curF();
  state.jurSet = computeJurSet(state.f.jurusan);
  state.results = state.view === 'shortlist'
    ? state.items.filter((x) => state.shortlist.has(x.id)).sort(SORTS[f.sort])
    : state.items.filter((x) => passes(x, f)).sort(SORTS[f.sort]);
  if (!keepPage) state.shown = PAGE;
  renderChrome();
  renderChips();
  renderList();
  if (!$('#filter-menu').hidden) renderMenuList();
  syncUrl();
}

// ---------- sidebar, ringkasan ----------
function presetOn(key) {
  const f = state.f;
  if (key === 'jawa') return f.provinsi.size === PULAU_JAWA.length && PULAU_JAWA.every((p) => f.provinsi.has(p));
  if (key === 'gaji8') return f.gaji === 8e6;
  return !!f[key];
}

function renderChrome() {
  const shortlist = state.view === 'shortlist';
  for (const b of $$('.side-item[data-view]')) {
    if (b.dataset.view === state.view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  for (const b of $$('.side-item[data-preset]')) b.setAttribute('aria-pressed', !shortlist && presetOn(b.dataset.preset));
  $('#count-saved').textContent = nf.format(state.shortlist.size);
  $('#crumb-view').textContent = shortlist ? 'Disimpan' : 'Semua formasi';

  const n = state.results.length;
  const keb = state.results.reduce((s, x) => s + x.kebutuhan, 0);
  $('#count-title').textContent = `${nf.format(n)} formasi`;
  let sub;
  if (shortlist) sub = 'Tersimpan di browser ini saja. Filter tidak berlaku di tampilan ini.';
  else if (state.f.jurusan) sub = `${nf.format(keb)} kebutuhan, menerima <b>${esc(jurCase(state.f.jurusan))}</b>`;
  else sub = `${nf.format(keb)} kebutuhan. Ketik jurusanmu untuk melihat formasi yang menerima ijazahmu.`;
  $('#count-sub').innerHTML = sub;
  $('#btn-filter').hidden = shortlist;
}

// ---------- chip filter ----------
function summarize(set, unit, labelFn = (v) => v) {
  const vals = [...set];
  if (unit === 'provinsi' && vals.length === PULAU_JAWA.length && PULAU_JAWA.every((p) => set.has(p))) return 'Pulau Jawa';
  if (vals.length <= 2) return vals.map(labelFn).join(', ');
  return `${vals.length} ${unit}`;
}

function activeFilters() {
  const f = state.f;
  const out = [];
  if (f.provinsi.size) out.push({ prop: 'provinsi', k: 'Provinsi', op: f.provinsi.size > 1 ? 'salah satu' : 'adalah', v: summarize(f.provinsi, 'provinsi'), clear: () => f.provinsi.clear() });
  if (f.instansi.size) out.push({ prop: 'instansi', k: 'Instansi', op: f.instansi.size > 1 ? 'salah satu' : 'adalah', v: summarize(f.instansi, 'instansi'), clear: () => f.instansi.clear() });
  if (f.jenis.size) out.push({ prop: 'jenis', k: 'Jenis formasi', op: f.jenis.size > 1 ? 'salah satu' : 'adalah', v: summarize(f.jenis, 'jenis', jenisLabel), clear: () => f.jenis.clear() });
  if (f.gaji) out.push({ prop: 'gaji', k: 'Penghasilan', op: 'minimal', v: `Rp${juta(f.gaji)} jt`, clear: () => { f.gaji = 0; } });
  if (f.usia) out.push({ prop: 'usia', k: 'Usia saya', v: `${f.usia} tahun`, clear: () => { f.usia = 0; } });
  if (f.nostr) out.push({ prop: 'syarat', k: 'Tanpa STR', clear: () => { f.nostr = false; } });
  if (f.notoefl) out.push({ prop: 'syarat', k: 'Tanpa TOEFL/IELTS', clear: () => { f.notoefl = false; } });
  if (f.lokasipasti) out.push({ prop: 'syarat', k: 'Lokasi pasti', clear: () => { f.lokasipasti = false; } });
  return out;
}

function renderChips() {
  const box = $('#applied');
  const chips = state.view === 'shortlist' ? [] : activeFilters();
  box._chips = chips;
  box.innerHTML = chips.map((c, i) => `<span class="chip">
      <button type="button" class="k" data-open="${c.prop}">${esc(c.k)}</button>
      ${c.op ? `<span class="op">${c.op}</span>` : ''}
      ${c.v ? `<button type="button" class="v" data-open="${c.prop}" title="${esc(c.v)}">${esc(c.v)}</button>` : ''}
      <button type="button" class="x" data-chip="${i}" aria-label="Hapus filter ${esc(c.k)}">${icon('i-x')}</button>
    </span>`).join('')
    + (chips.length > 1 ? '<button type="button" class="clear-all" data-chip="all">Hapus semua</button>' : '');
}

// ---------- menu filter ----------
const PROPS = [
  { key: 'provinsi', label: 'Provinsi', icon: 'i-map', type: 'multi' },
  { key: 'instansi', label: 'Instansi', icon: 'i-building', type: 'multi' },
  { key: 'jenis', label: 'Jenis formasi', icon: 'i-tag', type: 'multi' },
  { key: 'gaji', label: 'Penghasilan', icon: 'i-wallet', type: 'gaji' },
  { key: 'usia', label: 'Usia saya', icon: 'i-user', type: 'usia' },
  { key: 'syarat', label: 'Syarat', icon: 'i-doc', type: 'syarat' },
];
const GAJI_OPTS = [[0, 'Semua'], [5e6, 'Minimal Rp5 jt'], [8e6, 'Minimal Rp8 jt'], [10e6, 'Minimal Rp10 jt'], [15e6, 'Minimal Rp15 jt']];
const SYARAT_OPTS = [['nostr', 'Tanpa STR', 'Sembunyikan formasi yang mewajibkan STR (tenaga kesehatan).'], ['notoefl', 'Tanpa TOEFL/IELTS', 'Sembunyikan formasi yang mewajibkan sertifikat bahasa Inggris.'], ['lokasipasti', 'Lokasi pasti', 'Hanya formasi yang provinsinya terbaca jelas dari nama unit kerja.']];

function propCount(key) {
  const f = state.f;
  if (f[key] instanceof Set) return f[key].size;
  if (key === 'syarat') return f.nostr + f.notoefl + f.lokasipasti;
  return f[key] ? 1 : 0;
}

function openMenu(prop) {
  const menu = $('#filter-menu');
  if (prop) state.menuProp = prop;
  menu.hidden = false;
  $('#btn-filter').setAttribute('aria-expanded', 'true');
  menu.style.left = '';
  renderMenu();
  const r = menu.getBoundingClientRect();
  if (window.innerWidth > 860 && r.right > window.innerWidth - 12) menu.style.left = `${window.innerWidth - 12 - r.right}px`;
  ($('#fm-values input') || $('.fm-prop[aria-selected="true"]'))?.focus();
}

function closeMenu(focusBtn = true) {
  const menu = $('#filter-menu');
  if (menu.hidden) return;
  menu.hidden = true;
  $('#btn-filter').setAttribute('aria-expanded', 'false');
  if (focusBtn) $('#btn-filter').focus();
}

function renderMenu() {
  $('#fm-props').innerHTML = PROPS.map((p) => {
    const n = propCount(p.key);
    return `<button type="button" class="fm-prop" data-prop="${p.key}" aria-selected="${p.key === state.menuProp}">${icon(p.icon)}<span>${p.label}</span>${n ? `<span class="n">${n}</span>` : ''}</button>`;
  }).join('');
  const p = PROPS.find((x) => x.key === state.menuProp);
  let head = '';
  if (p.type === 'multi') {
    const extra = p.key === 'provinsi' ? '<button type="button" class="link" data-act="jawa">Pulau Jawa</button>' : '';
    head = `<div class="fm-head">${icon('i-search')}<input type="text" id="fm-search" placeholder="Cari ${p.label.toLowerCase()}" aria-label="Cari ${p.label.toLowerCase()}">${extra}<button type="button" class="link" data-act="clear-prop">Kosongkan</button></div>`;
  } else if (p.type === 'usia') {
    head = `<div class="fm-field"><label for="fm-usia"><b>Usia saya saat mendaftar</b></label><input id="fm-usia" type="number" inputmode="numeric" min="15" max="70" placeholder="mis. 27" value="${state.f.usia || ''}"><p>Formasi dengan batas usia yang tidak cocok akan disembunyikan. Sebagian besar formasi memakai batas 18 sampai 35 tahun.</p></div>`;
  }
  $('#fm-values').innerHTML = `${head}<div class="fm-list" id="fm-list"></div><div class="fm-foot"><button type="button" class="btn btn-primary" data-act="done"></button></div>`;
  renderMenuList();
}

function renderMenuList() {
  const p = PROPS.find((x) => x.key === state.menuProp);
  const list = $('#fm-list');
  const f = curF();
  for (const b of $$('.fm-prop')) {
    const n = propCount(b.dataset.prop);
    let badge = $('.n', b);
    if (!n) badge?.remove();
    else (badge || b.appendChild(Object.assign(document.createElement('span'), { className: 'n' }))).textContent = n;
  }
  const foot = $('[data-act="done"]', $('#fm-values'));
  if (foot) foot.textContent = `Lihat ${nf.format(state.results.length)} formasi`;
  const opt = (type, name, value, checked, label, n, hint = '') =>
    `<label class="opt ${n || checked ? '' : 'zero'}"><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span class="box">${icon('i-check')}</span><span class="lbl">${esc(label)}${hint ? `<br><span class="muted">${esc(hint)}</span>` : ''}</span>${n == null ? '' : `<span class="n">${nf.format(n)}</span>`}</label>`;

  if (p.type === 'multi') {
    const key = p.key;
    const counts = new Map();
    for (const x of state.items) if (passes(x, f, key)) counts.set(x[key], (counts.get(x[key]) || 0) + 1);
    for (const v of f[key]) if (!counts.has(v)) counts.set(v, 0);
    let entries = [...counts.entries()].sort((a, b) =>
      (a[0] === 'Belum diketahui') - (b[0] === 'Belum diketahui') || b[1] - a[1] || a[0].localeCompare(b[0], 'id'));
    const q = ($('#fm-search')?.value || '').trim().toLowerCase();
    if (q) entries = entries.filter(([v]) => v.toLowerCase().includes(q));
    const selected = entries.filter(([v]) => f[key].has(v));
    const rest = entries.filter(([v]) => !f[key].has(v));
    list.innerHTML = [...selected, ...rest].map(([v, n]) => opt('checkbox', key, v, f[key].has(v), key === 'jenis' ? jenisLabel(v) : v, n)).join('')
      || '<p class="fm-hint">Tidak ditemukan.</p>';
  } else if (p.type === 'gaji') {
    list.innerHTML = GAJI_OPTS.map(([v, label]) => {
      const n = state.items.reduce((s, x) => s + (passes(x, f, 'gaji') && (!v || (x.gajiMax || 0) >= v)), 0);
      return opt('radio', 'gaji', v, f.gaji === v, label, n);
    }).join('') + '<p class="fm-hint">Memakai batas atas rentang penghasilan versi instansi.</p>';
  } else if (p.type === 'syarat') {
    list.innerHTML = SYARAT_OPTS.map(([k, label, hint]) => {
      const g = { ...f, [k]: true };
      const n = state.items.reduce((s, x) => s + passes(x, g), 0);
      return opt('checkbox', k, '1', f[k], label, n, hint);
    }).join('');
  } else list.innerHTML = '';
}

// ---------- tabel ----------
function renderList() {
  const list = $('#list');
  const rows = state.results.slice(0, state.shown);
  if (!rows.length) {
    list.innerHTML = state.view === 'shortlist'
      ? `<div class="empty"><h2>Belum ada formasi yang disimpan</h2><p>Tekan ikon penanda di ujung baris untuk menyimpan formasi. Simpanan bisa dibandingkan di sini dan diunduh sebagai CSV.</p><button type="button" class="btn btn-ghost" data-act="view-hasil">Lihat semua formasi</button></div>`
      : `<div class="empty"><h2>Tidak ada formasi yang cocok</h2><p>Coba tulis jurusan lebih pendek, misalnya "teknologi pendidikan" tanpa jenjang, atau hapus sebagian filter. Nama jurusan di ijazah bisa berbeda dengan di portal.</p><button type="button" class="btn btn-ghost" data-act="reset">Hapus semua filter</button></div>`;
  } else {
    list.innerHTML = rows.map(rowHtml).join('');
  }
  const more = $('#btn-more');
  const left = state.results.length - state.shown;
  more.hidden = left <= 0;
  more.textContent = `Tampilkan ${nf.format(Math.min(PAGE, left))} lagi (${nf.format(left)} tersisa)`;
}

function siapCount(x) {
  return x.syarat.reduce((s, y) => s + state.siap.has(y.nama), 0);
}

function syaratBtn(x) {
  const n = x.syarat.length;
  if (!n) return '<span class="r-syarat-none muted">–</span>';
  const done = siapCount(x);
  const label = done ? `${done}/${n} siap` : `${n} syarat`;
  return `<button type="button" class="r-syarat ${done === n ? 'done' : ''}" data-act="syarat" tabindex="-1">${icon(done === n ? 'i-check' : 'i-doc')}${label}</button>`;
}

function rowHtml(x) {
  const open = state.open.has(x.id);
  const saved = state.shortlist.has(x.id);
  const tags = [];
  if (KHUSUS[x.jenis]) tags.push(`<span class="tag blue">${KHUSUS[x.jenis]}</span>`);
  if (x.str) tags.push('<span class="tag">STR</span>');
  if (x.toefl) tags.push('<span class="tag">TOEFL/IELTS</span>');
  if (x.usiaMax && x.usiaMax !== 35) tags.push(`<span class="tag">Maks ${x.usiaMax} th</span>`);
  const est = x.yakin === 'ya' ? '' : x.yakin === 'tebakan' ? '<span class="est">perkiraan, kantor pusat</span>' : '<span class="est">cek alamat di portal</span>';
  const sub = x.unit && x.unit.toLowerCase() !== x.instansi.toLowerCase() ? `${x.instansi} · ${x.unit}` : x.instansi;
  return `<div class="row ${open ? 'open' : ''}" role="row" data-id="${esc(x.id)}">
    <button type="button" class="r-main" role="cell" aria-expanded="${open}" aria-controls="d-${esc(x.id)}">
      ${icon('i-chev').replace('<svg', '<svg class="chev"')}
      <span class="r-text">
        <span class="r-line"><span class="r-title">${esc(x.jabatan)}</span>${tags.length ? `<span class="r-tags">${tags.join('')}</span>` : ''}</span>
        <span class="r-sub">${esc(sub)}</span>
      </span>
    </button>
    <div class="r-prov" role="cell"><span class="${x.yakin === 'tidak' ? 'muted' : ''}">${esc(x.provinsi)}</span>${est}</div>
    <div class="r-num" role="cell">${nf.format(x.kebutuhan)}</div>
    <div class="r-gaji" role="cell">${x.gajiMax ? `${juta(x.gajiMin) ?? '?'}–${juta(x.gajiMax)} jt` : '<span class="muted">–</span>'}</div>
    <div class="r-syarat-cell" role="cell">${syaratBtn(x)}</div>
    <div class="r-act" role="cell"><button type="button" class="icon-btn save" data-act="save" aria-pressed="${saved}" aria-label="${saved ? 'Hapus dari simpanan' : 'Simpan formasi'}" title="${saved ? 'Hapus dari simpanan' : 'Simpan formasi'}">${icon(saved ? 'i-bookmark-fill' : 'i-bookmark')}</button></div>
    ${open ? detailHtml(x) : ''}
  </div>`;
}

function detailHtml(x) {
  const hit = (i) => !!state.jurSet?.has(i);
  const jur = [...x.jur].sort((a, b) => hit(b) - hit(a));
  const showAll = state.open.has(`${x.id}:jur`);
  const jurShown = showAll ? jur : jur.slice(0, 24);
  const n = x.syarat.length;
  const done = siapCount(x);
  const syarat = n
    ? `<div class="progress" aria-hidden="true"><i style="--p:${Math.round((done / n) * 100)}%"></i></div>
       <div class="checklist">${x.syarat.map((s, i) => `<label class="opt"><input type="checkbox" data-syarat="${i}" ${state.siap.has(s.nama) ? 'checked' : ''}><span class="box">${icon('i-check')}</span><span class="lbl"><span class="req ${s.wajib ? '' : 'opsional'}">${s.wajib ? 'Wajib' : 'Opsional'}</span>${esc(s.nama)}</span></label>`).join('')}</div>
       <p class="muted d-note">Centang dokumen yang sudah siap. Tanda ini tersimpan di browser dan ikut tercentang di formasi lain yang meminta dokumen sama.</p>`
    : '<p class="jobdesc">Portal tidak mencantumkan syarat dokumen khusus. Tetap cek pengumuman resmi instansi.</p>';
  const unitFull = x.lokasiParts.filter((p) => p.toLowerCase() !== x.instansi.toLowerCase()).join(' › ');
  const lokasiNote = x.yakin === 'ya' ? '' : x.yakin === 'tebakan' ? ' <span class="muted">(perkiraan)</span>' : '';
  const saved = state.shortlist.has(x.id);
  return `<div class="detail" id="d-${esc(x.id)}" role="cell">
    <div>
      <section class="d-block">
        <h3 class="d-h">Persyaratan dokumen <span class="prog" data-prog>${n ? `${done} dari ${n} siap` : ''}</span></h3>
        ${syarat}
      </section>
      <section class="d-block">
        <h3 class="d-h">Tugas jabatan</h3>
        <p class="jobdesc">${esc(x.jobdesc) || '–'}</p>
      </section>
    </div>
    <div>
      <section class="d-block">
        <dl class="props">
          <dt>Instansi</dt><dd>${esc(x.instansi)}</dd>
          <dt>Unit kerja</dt><dd>${esc(unitFull || x.instansi)}</dd>
          <dt>Provinsi</dt><dd>${esc(x.provinsi)}${lokasiNote}</dd>
          <dt>Jenis formasi</dt><dd>${esc(jenisLabel(x.jenis))}</dd>
          <dt>Kebutuhan</dt><dd>${nf.format(x.kebutuhan)} orang</dd>
          <dt>Batas usia</dt><dd>${x.usiaMin ?? '–'} sampai ${x.usiaMax ?? '–'} tahun</dd>
          <dt>Penghasilan</dt><dd>${x.gajiMax ? `${rupiah(x.gajiMin)} sampai ${rupiah(x.gajiMax)}` : '–'}</dd>
          <dt>STR</dt><dd>${x.str ? 'Dibutuhkan' : 'Tidak dibutuhkan'}</dd>
        </dl>
      </section>
      <section class="d-block">
        <h3 class="d-h">Jurusan yang diterima <span class="prog">${nf.format(x.jur.length)}</span></h3>
        <div class="jur">${jurShown.map((i) => `<span class="tag ${hit(i) ? 'hit' : ''}">${esc(jurCase(state.jurusan[i]))}</span>`).join('')}</div>
        ${jur.length > jurShown.length ? `<button type="button" class="linkbtn" data-act="jur">Tampilkan ${jur.length - jurShown.length} jurusan lainnya</button>` : ''}
      </section>
    </div>
    <div class="d-actions">
      <a class="btn btn-primary" href="${SSCASN}" target="_blank" rel="noopener">Daftar di SSCASN ${icon('i-external')}</a>
      <button type="button" class="btn btn-ghost" data-act="copy">${icon('i-link')}Salin tautan</button>
      <button type="button" class="btn btn-ghost" data-act="save">${icon(saved ? 'i-bookmark-fill' : 'i-bookmark')}${saved ? 'Tersimpan' : 'Simpan'}</button>
    </div>
  </div>`;
}

function rerenderRow(id, focusSel) {
  const old = $(`.row[data-id="${CSS.escape(id)}"]`);
  if (!old) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = rowHtml(state.byId.get(id));
  const row = tmp.firstElementChild;
  old.replaceWith(row);
  if (focusSel) $(focusSel, row)?.focus({ preventScroll: true });
}

// ---------- combobox jurusan ----------
const combo = { active: -1, options: [] };

function renderCombo() {
  const input = $('#f-jurusan');
  const list = $('#jurusan-list');
  const toks = tokens(input.value);
  $('#jurusan-clear').hidden = !input.value;
  if (!toks.length || document.activeElement !== input) return closeCombo();
  const opts = [];
  state.jurNorm.forEach((j, i) => { if (toks.every((t) => j.includes(t))) opts.push(i); });
  const exact = norm(input.value);
  if (opts.length === 1 && state.jurNorm[opts[0]] === exact) return closeCombo();
  // Urutan: frasa utuh, lalu kata kunci berurutan, lalu nama yang diawali kata pertama, lalu yang paling banyak formasinya.
  const ordered = new RegExp(toks.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*'));
  const lead = new RegExp(`^(?:[SD]-\\S+ )?${toks[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
  const score = (i) => { const j = state.jurNorm[i]; return (j.includes(exact) ? 4 : 0) + (ordered.test(j) ? 2 : 0) + (lead.test(j) ? 1 : 0); };
  opts.sort((a, b) => score(b) - score(a) || state.jurusanCount[b] - state.jurusanCount[a]);
  combo.options = opts.slice(0, 10);
  combo.active = -1;
  const re = new RegExp(`(${toks.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  list.innerHTML = combo.options.length
    ? combo.options.map((i, k) => `<li role="option" id="opt-${k}" data-i="${i}" aria-selected="false"><span>${esc(jurCase(state.jurusan[i])).replace(re, '<mark>$1</mark>')}</span><span class="n">${nf.format(state.jurusanCount[i])} formasi</span></li>`).join('')
    : '<li class="empty-opt" role="option" aria-disabled="true">Tidak ada jurusan dengan nama itu. Coba kata yang lebih pendek.</li>';
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}

function closeCombo() {
  $('#jurusan-list').hidden = true;
  $('#f-jurusan').setAttribute('aria-expanded', 'false');
  $('#f-jurusan').removeAttribute('aria-activedescendant');
}

function pickJurusan(i) {
  $('#f-jurusan').value = jurCase(state.jurusan[i]);
  state.f.jurusan = jurCase(state.jurusan[i]);
  closeCombo();
  $('#jurusan-clear').hidden = false;
  state.view = 'hasil';
  apply();
}

function moveCombo(d) {
  if ($('#jurusan-list').hidden || !combo.options.length) return;
  combo.active = (combo.active + d + combo.options.length) % combo.options.length;
  $$('#jurusan-list li').forEach((li, k) => li.setAttribute('aria-selected', k === combo.active));
  $(`#opt-${combo.active}`)?.scrollIntoView({ block: 'nearest' });
  $('#f-jurusan').setAttribute('aria-activedescendant', `opt-${combo.active}`);
}

// ---------- URL ----------
const SEP = '~';
function syncUrl() {
  const f = state.f;
  const p = new URLSearchParams();
  if (f.jurusan) p.set('jurusan', f.jurusan);
  if (f.q) p.set('q', f.q);
  for (const k of ['provinsi', 'instansi', 'jenis']) if (f[k].size) p.set(k, [...f[k]].join(SEP));
  if (f.gaji) p.set('gaji', f.gaji);
  if (f.usia) p.set('usia', f.usia);
  for (const k of ['nostr', 'notoefl', 'lokasipasti']) if (f[k]) p.set(k, '1');
  if (f.sort !== 'kebutuhan') p.set('urut', f.sort);
  const opened = [...state.open].filter((id) => !id.includes(':'));
  if (opened.length === 1) p.set('buka', opened[0]);
  if (state.view === 'shortlist') p.set('lihat', 'simpanan');
  const s = p.toString();
  history.replaceState(null, '', s ? `#${s}` : location.pathname + location.search);
}

function readUrl() {
  const p = new URLSearchParams(location.hash.slice(1));
  const f = emptyFilters();
  f.jurusan = p.get('jurusan') || '';
  f.q = p.get('q') || '';
  for (const k of ['provinsi', 'instansi', 'jenis']) if (p.get(k)) f[k] = new Set(p.get(k).split(SEP));
  f.gaji = Number(p.get('gaji')) || 0;
  f.usia = Number(p.get('usia')) || 0;
  for (const k of ['nostr', 'notoefl', 'lokasipasti']) f[k] = p.get(k) === '1';
  if (SORTS[p.get('urut')]) f.sort = p.get('urut');
  state.f = f;
  if (p.get('buka')) state.open.add(p.get('buka'));
  if (p.get('lihat') === 'simpanan') state.view = 'shortlist';
}

function writeControls() {
  $('#f-jurusan').value = jurCase(state.f.jurusan);
  $('#jurusan-clear').hidden = !state.f.jurusan;
  $('#f-q').value = state.f.q;
  $('#f-sort').value = state.f.sort;
}

// ---------- CSV, toast ----------
function exportCsv() {
  if (!state.results.length) return toast('Tidak ada formasi untuk diunduh.');
  const head = ['Instansi', 'Jabatan', 'Jenis formasi', 'Unit kerja', 'Provinsi', 'Kebutuhan', 'Penghasilan min', 'Penghasilan max', 'Usia min', 'Usia max', 'Butuh STR', 'Syarat wajib', 'Jurusan', 'ID formasi'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = state.results.map((x) => [x.instansi, x.jabatan, jenisLabel(x.jenis), x.lokasi,
    x.provinsi + (x.yakin === 'tebakan' ? ' (perkiraan)' : ''), x.kebutuhan, x.gajiMin, x.gajiMax, x.usiaMin, x.usiaMax,
    x.str ? 'Ya' : 'Tidak', x.syarat.filter((s) => s.wajib).map((s) => s.nama).join(' ; '),
    x.jur.map((i) => jurCase(state.jurusan[i])).join(' ; '), x.id].map(cell).join(','));
  const blob = new Blob(['﻿' + [head.map(cell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `formasikuasn-${state.view === 'shortlist' ? 'simpanan' : 'hasil'}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${nf.format(state.results.length)} formasi diunduh sebagai CSV.`);
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

// ---------- events ----------
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

function setNav(open) {
  $('#sidebar').classList.toggle('open', open);
  $('#scrim').hidden = !open;
}

function reset() {
  const { jurusan, q, sort } = state.f;
  state.f = { ...emptyFilters(), jurusan, q, sort };
  apply();
}

function toggleSave(id) {
  state.shortlist.has(id) ? state.shortlist.delete(id) : state.shortlist.add(id);
  saveSet(SL_KEY, state.shortlist);
  toast(state.shortlist.has(id) ? 'Formasi disimpan.' : 'Formasi dihapus dari simpanan.');
  if (state.view === 'shortlist') return apply({ keepPage: true });
  $('#count-saved').textContent = nf.format(state.shortlist.size);
  rerenderRow(id, '.save');
}

function bind() {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $('#kbd-hint').textContent = mac ? '⌘K' : 'Ctrl K';

  // pencarian
  const jur = $('#f-jurusan');
  const applyJur = debounce(() => { state.f.jurusan = jur.value.trim(); apply(); }, 220);
  jur.addEventListener('input', () => { renderCombo(); applyJur(); });
  jur.addEventListener('focus', renderCombo);
  jur.addEventListener('blur', () => setTimeout(closeCombo, 120));
  jur.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if ($('#jurusan-list').hidden) renderCombo(); moveCombo(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveCombo(-1); }
    else if (e.key === 'Enter' && combo.active >= 0 && !$('#jurusan-list').hidden) { e.preventDefault(); pickJurusan(combo.options[combo.active]); }
    else if (e.key === 'Escape') closeCombo();
  });
  $('#jurusan-list').addEventListener('mousedown', (e) => {
    const li = e.target.closest('li[data-i]');
    if (li) { e.preventDefault(); pickJurusan(Number(li.dataset.i)); }
  });
  $('#jurusan-clear').addEventListener('click', () => { jur.value = ''; state.f.jurusan = ''; $('#jurusan-clear').hidden = true; jur.focus(); apply(); });
  $('#search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    closeCombo();
    state.f.jurusan = jur.value.trim();
    state.f.q = $('#f-q').value.trim();
    state.view = 'hasil';
    apply();
  });
  $('#f-q').addEventListener('input', debounce((e) => { state.f.q = e.target.value.trim(); apply(); }, 220));

  const focusSearch = () => { setNav(false); jur.focus(); jur.select(); };
  $('#open-search').addEventListener('click', focusSearch);
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); focusSearch(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); focusSearch(); }
    else if (e.key === 'Escape') {
      if (!$('#filter-menu').hidden) closeMenu();
      else if ($('#sidebar').classList.contains('open')) setNav(false);
    }
  });

  // sidebar
  $('#sidebar').addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]');
    const p = e.target.closest('[data-preset]');
    if (v) { state.view = v.dataset.view; state.open.clear(); setNav(false); apply(); window.scrollTo({ top: 0 }); }
    else if (p) {
      const key = p.dataset.preset;
      const on = state.view === 'hasil' && presetOn(key);
      const f = state.f;
      if (key === 'jawa') { if (on) f.provinsi.clear(); else f.provinsi = new Set(PULAU_JAWA); }
      else if (key === 'gaji8') f.gaji = on ? 0 : 8e6;
      else f[key] = !on;
      state.view = 'hasil';
      setNav(false);
      apply();
    }
  });
  $('#open-nav').addEventListener('click', () => setNav(true));
  $('#scrim').addEventListener('click', () => setNav(false));

  // chip
  $('#applied').addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) return openMenu(o.dataset.open);
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    if (b.dataset.chip === 'all') return reset();
    $('#applied')._chips[Number(b.dataset.chip)].clear();
    apply();
  });

  // menu filter
  $('#btn-filter').addEventListener('click', (e) => { e.stopPropagation(); $('#filter-menu').hidden ? openMenu() : closeMenu(); });
  document.addEventListener('mousedown', (e) => {
    if (!$('#filter-menu').hidden && !e.target.closest('#filter-menu, #btn-filter, #applied')) closeMenu(false);
  });
  const menu = $('#filter-menu');
  menu.addEventListener('click', (e) => {
    const prop = e.target.closest('[data-prop]');
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (prop) { state.menuProp = prop.dataset.prop; renderMenu(); ($('#fm-search') || $('#fm-usia'))?.focus(); }
    else if (act === 'jawa') { state.f.provinsi = new Set(PULAU_JAWA); apply(); }
    else if (act === 'clear-prop') { state.f[state.menuProp].clear(); apply(); }
    else if (act === 'done') closeMenu();
  });
  menu.addEventListener('input', (e) => {
    if (e.target.id === 'fm-search') renderMenuList();
  });
  menu.addEventListener('input', debounce((e) => {
    if (e.target.id !== 'fm-usia') return;
    const v = Number(e.target.value);
    state.f.usia = v >= 15 && v <= 70 ? v : 0;
    apply();
  }, 300));
  menu.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.name) return;
    const f = state.f;
    if (f[t.name] instanceof Set) t.checked ? f[t.name].add(t.value) : f[t.name].delete(t.value);
    else if (t.name === 'gaji') f.gaji = Number(t.value) || 0;
    else if (t.name in f) f[t.name] = t.checked;
    else return;
    apply();
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'fm-usia') { e.preventDefault(); closeMenu(); }
  });

  // toolbar
  $('#f-sort').addEventListener('change', (e) => { state.f.sort = e.target.value; apply(); });
  $('#btn-csv').addEventListener('click', exportCsv);
  $('#btn-more').addEventListener('click', () => { state.shown += PAGE; renderList(); });

  // tabel
  const list = $('#list');
  list.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'reset') return reset();
    if (act === 'view-hasil') { state.view = 'hasil'; return apply(); }
    const row = e.target.closest('.row');
    if (!row) return;
    const id = row.dataset.id;
    const x = state.byId.get(id);
    if (act === 'save') return toggleSave(id);
    if (act === 'copy') {
      const url = `${location.origin}${location.pathname}#buka=${encodeURIComponent(id)}&q=${encodeURIComponent(x.jabatan)}`;
      try { await navigator.clipboard.writeText(url); toast('Tautan formasi disalin.'); } catch { prompt('Salin tautan ini:', url); }
      return;
    }
    if (act === 'jur') { state.open.add(`${id}:jur`); return rerenderRow(id); }
    if (e.target.closest('.detail')) return;
    if (e.target.closest('a')) return;
    const wasOpen = state.open.has(id);
    wasOpen ? state.open.delete(id) : state.open.add(id);
    rerenderRow(id, '.r-main');
    syncUrl();
  });
  list.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.matches('[data-syarat]')) return;
    const row = t.closest('.row');
    const x = state.byId.get(row.dataset.id);
    const nama = x.syarat[Number(t.dataset.syarat)].nama;
    t.checked ? state.siap.add(nama) : state.siap.delete(nama);
    saveSet(SIAP_KEY, state.siap);
    const n = x.syarat.length;
    const done = siapCount(x);
    $('[data-prog]', row).textContent = `${done} dari ${n} siap`;
    $('.progress i', row).style.setProperty('--p', `${Math.round((done / n) * 100)}%`);
    $('.r-syarat-cell', row).innerHTML = syaratBtn(x);
    // baris lain yang terbuka dengan syarat sama ikut diperbarui
    for (const other of $$('.row.open')) {
      if (other === row) continue;
      const y = state.byId.get(other.dataset.id);
      if (y.syarat.some((s) => s.nama === nama)) rerenderRow(y.id);
    }
    for (const other of $$('.row:not(.open)')) {
      const y = state.byId.get(other.dataset.id);
      if (y.syarat.some((s) => s.nama === nama)) $('.r-syarat-cell', other).innerHTML = syaratBtn(y);
    }
  });
}

(async function init() {
  $('#list').innerHTML = '<div class="skeleton"></div>'.repeat(8);
  try {
    await load();
  } catch (err) {
    $('#meta').textContent = 'Data belum tersedia.';
    $('#list').innerHTML = '<div class="empty"><h2>Data formasi belum bisa dimuat</h2><p>Coba muat ulang halaman ini sebentar lagi.</p></div>';
    return;
  }
  readUrl();
  writeControls();
  bind();
  apply();
  const opened = [...state.open][0];
  if (opened) $(`.row[data-id="${CSS.escape(opened)}"]`)?.scrollIntoView({ block: 'center' });
})();
