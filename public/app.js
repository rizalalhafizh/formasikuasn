// FormasiKuASN frontend: muat data ringkas, saring di browser, tampilkan daftar.

const PAGE = 40;
const SL_KEY = 'formasikuasn:shortlist';
const SSCASN = 'https://sscasn.bkn.go.id/';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const nf = new Intl.NumberFormat('id-ID');

const state = {
  items: [],
  jurusan: [],        // kamus nama jurusan
  jurusanCount: [],   // jumlah formasi per jurusan
  jurNorm: [],
  view: 'hasil',
  shown: PAGE,
  open: new Set(),
  shortlist: new Set(JSON.parse(localStorage.getItem(SL_KEY) || '[]')),
  f: emptyFilters(),
  jurSet: null,       // indeks jurusan yang cocok dengan input
  results: [],
  expandedFacets: new Set(),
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
const KHUSUS = { 'PENYANDANG DISABILITAS': 'Disabilitas', 'PUTRA/PUTRI PAPUA': 'Putra/Putri Papua', 'LULUSAN TERBAIK': 'Lulusan terbaik' };
const GENERIC_UNIT = /^(sub)?bagian (tata usaha|umum)|^subbagian|^seksi wilayah|^urusan/i;

function smartCase(s) {
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Dan|Atau|Di|Ke|Dari|Yang)\b/g, (w) => w.toLowerCase());
}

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
      unit: meaningful.slice(-2).join(' · ') || instansi,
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

  const tgl = new Date(data.updated).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
  const total = state.items.reduce((s, x) => s + x.kebutuhan, 0);
  const ev = data.events?.length ? ` dari ${data.events.length > 1 ? `${data.events.length} seleksi` : esc(data.events[0])}` : '';
  $('#meta').innerHTML = `${nf.format(state.items.length)} formasi, ${nf.format(total)} kebutuhan${ev}. Data diambil ${esc(tgl)} WIB.`;
  $('#meta').title = (data.events || []).join(', ');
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
  if (f.gaji && (x.gajiMax || 0) < f.gaji) return false;
  if (f.usia && ((x.usiaMin ?? 0) > f.usia || f.usia > (x.usiaMax ?? 99))) return false;
  if (f.nostr && x.str) return false;
  if (f.notoefl && x.toefl) return false;
  if (f.lokasipasti && x.yakin !== 'ya') return false;
  return true;
}

const SORTS = {
  kebutuhan: (a, b) => b.kebutuhan - a.kebutuhan || (b.gajiMax || 0) - (a.gajiMax || 0),
  gaji: (a, b) => (b.gajiMax || 0) - (a.gajiMax || 0) || b.kebutuhan - a.kebutuhan,
  jabatan: (a, b) => a.jabatan.localeCompare(b.jabatan, 'id') || a.instansi.localeCompare(b.instansi, 'id'),
};

function apply({ keepPage = false } = {}) {
  const f = { ...state.f, qt: tokens(state.f.q) };
  state.jurSet = computeJurSet(state.f.jurusan);
  if (state.view === 'shortlist') {
    state.results = state.items.filter((x) => state.shortlist.has(x.id)).sort(SORTS[f.sort]);
  } else {
    state.results = state.items.filter((x) => passes(x, f)).sort(SORTS[f.sort]);
  }
  if (!keepPage) state.shown = PAGE;
  renderFacets(f);
  renderHead();
  renderList();
  syncUrl();
}

// ---------- facets ----------
const FACET_LIMIT = 6;
const PULAU_JAWA = ['DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Banten'];

function renderFacets(f) {
  for (const box of $$('.facet[data-facet]')) {
    const key = box.dataset.facet;
    const counts = new Map(uniqueValues(key).map((v) => [v, 0]));
    for (const x of state.items) if (passes(x, f, key)) counts.set(x[key], counts.get(x[key]) + 1);
    for (const v of f[key]) if (!counts.has(v)) counts.set(v, 0);
    let entries = [...counts.entries()].sort((a, b) =>
      (a[0] === 'Belum diketahui') - (b[0] === 'Belum diketahui') || b[1] - a[1] || a[0].localeCompare(b[0], 'id'));
    const search = $('.facet-search', box)?.value.trim().toLowerCase();
    if (search) entries = entries.filter(([v]) => v.toLowerCase().includes(search));
    const expanded = state.expandedFacets.has(key) || !!search;
    const visible = expanded ? entries : entries.filter(([v], i) => i < FACET_LIMIT || f[key].has(v));
    $('.facet-options', box).innerHTML = visible.map(([v, n]) => {
      const on = f[key].has(v);
      const label = key === 'jenis' ? (KHUSUS[v] || smartCase(v)) : v;
      return `<label class="check ${n || on ? '' : 'zero'}"><input type="checkbox" value="${esc(v)}" ${on ? 'checked' : ''} ${n || on ? '' : 'disabled'}><span>${esc(label)}</span><span class="n">${nf.format(n)}</span></label>`;
    }).join('') || '<p class="hint">Tidak ditemukan.</p>';
    const more = $('.facet-more', box);
    if (more) {
      more.hidden = !!search || entries.length <= FACET_LIMIT;
      more.textContent = expanded ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${entries.length})`;
    }
  }
}

const uniqCache = {};
function uniqueValues(key) {
  return (uniqCache[key] ||= [...new Set(state.items.map((x) => x[key]))]);
}

// ---------- header, chips ----------
function activeFilters() {
  const f = state.f;
  const out = [];
  for (const v of f.provinsi) out.push({ label: v, clear: () => f.provinsi.delete(v) });
  for (const v of f.instansi) out.push({ label: v, clear: () => f.instansi.delete(v) });
  for (const v of f.jenis) out.push({ label: KHUSUS[v] || smartCase(v), clear: () => f.jenis.delete(v) });
  if (f.gaji) out.push({ label: `Penghasilan min. Rp${juta(f.gaji)} jt`, clear: () => { f.gaji = 0; } });
  if (f.usia) out.push({ label: `Usia ${f.usia} tahun`, clear: () => { f.usia = 0; } });
  if (f.nostr) out.push({ label: 'Tanpa STR', clear: () => { f.nostr = false; } });
  if (f.notoefl) out.push({ label: 'Tanpa TOEFL/IELTS', clear: () => { f.notoefl = false; } });
  if (f.lokasipasti) out.push({ label: 'Lokasi jelas', clear: () => { f.lokasipasti = false; } });
  return out;
}

function renderHead() {
  const n = state.results.length;
  const keb = state.results.reduce((s, x) => s + x.kebutuhan, 0);
  const title = $('#count-title');
  if (state.view === 'shortlist') {
    title.innerHTML = `${nf.format(n)} formasi disimpan<small>Tersimpan di browser ini saja. Filter tidak berlaku di sini.</small>`;
  } else {
    const sub = state.f.jurusan
      ? `menerima <b>${esc(state.f.jurusan)}</b>, total ${nf.format(keb)} kebutuhan`
      : `total ${nf.format(keb)} kebutuhan. Ketik jurusanmu di atas untuk menyaring.`;
    title.innerHTML = `${nf.format(n)} formasi<small>${sub}</small>`;
  }
  const chips = activeFilters();
  const applied = $('#applied');
  applied.hidden = state.view === 'shortlist';
  applied.innerHTML = chips.map((c, i) => `<button type="button" class="chip" data-chip="${i}"><span class="sr">Hapus filter </span>${esc(c.label)}<svg aria-hidden="true"><use href="#i-x"/></svg></button>`).join('')
    + (chips.length > 1 ? '<button type="button" class="linkish" data-chip="all">Hapus semua filter</button>' : '');
  applied._chips = chips;
  const fc = $('#filter-count');
  fc.hidden = !chips.length;
  fc.textContent = chips.length;
  $('#sl-count').textContent = state.shortlist.size;
  $('#sheet-apply').textContent = `Lihat ${nf.format(n)} formasi`;
  $('#preset-jawa').textContent = PULAU_JAWA.every((p) => state.f.provinsi.has(p)) ? 'Batalkan Pulau Jawa' : 'Pilih semua Pulau Jawa';
  $('#tab-hasil').setAttribute('aria-selected', state.view === 'hasil');
  $('#tab-shortlist').setAttribute('aria-selected', state.view === 'shortlist');
}

// ---------- list ----------
function renderList() {
  const list = $('#list');
  const rows = state.results.slice(0, state.shown);
  if (!rows.length) {
    list.innerHTML = state.view === 'shortlist'
      ? '<li class="empty"><h3>Belum ada formasi yang disimpan</h3><p>Tekan ikon penanda di samping formasi untuk menyimpannya di sini, lalu bandingkan atau export ke CSV.</p></li>'
      : `<li class="empty"><h3>Tidak ada formasi yang cocok</h3><p>Beberapa hal yang bisa dicoba:</p><ul>
          <li>Tulis nama jurusan lebih pendek, misalnya "teknologi pendidikan" tanpa jenjang.</li>
          <li>Hapus sebagian filter di samping.</li>
          <li>Nama jurusan di ijazah bisa berbeda dengan di portal. Coba nama serumpun.</li></ul>
          <p style="margin-top:12px"><button type="button" class="btn btn-secondary" data-act="reset">Hapus semua filter</button></p></li>`;
  } else {
    const tpl = $('#tpl-item');
    const frag = document.createDocumentFragment();
    for (const x of rows) frag.append(itemNode(tpl, x));
    list.replaceChildren(frag);
  }
  const more = $('#btn-more');
  const left = state.results.length - state.shown;
  more.hidden = left <= 0;
  more.textContent = `Tampilkan ${nf.format(Math.min(PAGE, left))} formasi lagi (${nf.format(left)} tersisa)`;
}

function itemNode(tpl, x) {
  const li = tpl.content.firstElementChild.cloneNode(true);
  li.dataset.id = x.id;
  const open = state.open.has(x.id);
  const saved = state.shortlist.has(x.id);
  li.classList.toggle('saved', saved);
  const title = $('.item-title', li);
  title.textContent = x.jabatan;
  title.setAttribute('aria-expanded', open);
  title.setAttribute('aria-controls', `d-${x.id}`);
  $('.item-unit', li).innerHTML = `<b>${esc(x.instansi)}</b> · ${esc(x.unit)}`;
  const tags = [];
  if (KHUSUS[x.jenis]) tags.push(`<span class="pill khusus">${KHUSUS[x.jenis]}</span>`);
  if (x.str) tags.push('<span class="pill str">Butuh STR</span>');
  if (x.toefl) tags.push('<span class="pill toefl">Wajib TOEFL/IELTS</span>');
  if (x.usiaMax && x.usiaMax !== 35) tags.push(`<span class="pill">Usia maks ${x.usiaMax}</span>`);
  $('.item-tags', li).innerHTML = tags.join('');
  const q = x.yakin === 'ya' ? '' : x.yakin === 'tebakan' ? '<span class="q est">perkiraan: kantor pusat</span>' : '<span class="q">cek alamat di portal</span>';
  $('.item-loc', li).innerHTML = `<span class="prov">${esc(x.provinsi)}</span>${q}`;
  $('.item-kebutuhan', li).innerHTML = `<b>${nf.format(x.kebutuhan)}</b><span>kebutuhan</span>`;
  $('.item-gaji', li).innerHTML = x.gajiMax
    ? `<b>${juta(x.gajiMin) ?? '?'}–${juta(x.gajiMax)} jt</b><span>versi instansi</span>`
    : '<b>–</b>';
  const save = $('.save', li);
  save.setAttribute('aria-pressed', saved);
  save.title = saved ? 'Hapus dari simpanan' : 'Simpan formasi ini';
  $('use', save).setAttribute('href', saved ? '#i-bookmark-fill' : '#i-bookmark');
  $('.sr', save).textContent = saved ? 'Hapus dari simpanan' : 'Simpan';
  const detail = $('.item-detail', li);
  detail.id = `d-${x.id}`;
  if (open) { detail.hidden = false; detail.innerHTML = detailHtml(x); }
  return li;
}

function detailHtml(x) {
  const hit = (i) => !!state.jurSet?.has(i);
  const jur = [...x.jur].sort((a, b) => hit(b) - hit(a));
  const showAll = state.open.has(`${x.id}:jur`);
  const jurShown = showAll ? jur : jur.slice(0, 18);
  const syarat = x.syarat.length
    ? `<ol class="syarat">${x.syarat.map((s) => `<li class="${s.wajib ? 'wajib' : 'opsional'}"><span class="w">${s.wajib ? 'Wajib' : 'Opsional'}</span>${esc(s.nama)}</li>`).join('')}</ol>`
    : '<p class="jobdesc">Tidak ada syarat khusus yang dicantumkan di portal. Tetap cek pengumuman instansi.</p>';
  const unitFull = x.lokasiParts.filter((p) => p.toLowerCase() !== x.instansi.toLowerCase()).join(' › ');
  const lokasiNote = x.yakin === 'ya' ? '' : x.yakin === 'tebakan' ? ' (perkiraan)' : ' (belum diketahui)';
  return `
    <div>
      <section>
        <h3>Persyaratan dokumen (${x.syarat.length})</h3>
        ${syarat}
      </section>
      <section>
        <h3>Tugas jabatan</h3>
        <p class="jobdesc">${esc(x.jobdesc) || '–'}</p>
      </section>
    </div>
    <div>
      <section>
        <dl class="facts">
          <dt>Unit kerja</dt><dd>${esc(unitFull || x.instansi)}</dd>
          <dt>Provinsi</dt><dd>${esc(x.provinsi)}${lokasiNote}</dd>
          <dt>Jenis formasi</dt><dd>${esc(KHUSUS[x.jenis] || smartCase(x.jenis))}</dd>
          <dt>Usia</dt><dd>${x.usiaMin ?? '–'} sampai ${x.usiaMax ?? '–'} tahun</dd>
          <dt>Penghasilan</dt><dd>${rupiah(x.gajiMin)} – ${rupiah(x.gajiMax)}</dd>
          <dt>STR</dt><dd>${x.str ? 'Dibutuhkan' : 'Tidak dibutuhkan'}</dd>
        </dl>
      </section>
      <section>
        <h3>Jurusan yang diterima (${x.jur.length})</h3>
        <div class="jurusan">${jurShown.map((i) => `<span class="${hit(i) ? 'hit' : ''}">${esc(state.jurusan[i])}</span>`).join('')}</div>
        ${jur.length > jurShown.length ? `<button type="button" class="linkish jurusan-more" data-act="jur">Tampilkan ${jur.length - jurShown.length} jurusan lainnya</button>` : ''}
      </section>
      <div class="detail-actions">
        <a class="btn btn-primary" href="${SSCASN}" target="_blank" rel="noopener">Buka SSCASN resmi <svg aria-hidden="true"><use href="#i-external"/></svg></a>
        <button type="button" class="btn btn-secondary" data-act="copy">Salin tautan</button>
      </div>
    </div>`;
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
  const first = toks[0];
  opts.sort((a, b) => (state.jurNorm[b].startsWith(first) - state.jurNorm[a].startsWith(first)) || state.jurusanCount[b] - state.jurusanCount[a]);
  combo.options = opts.slice(0, 10);
  combo.active = -1;
  const re = new RegExp(`(${toks.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  list.innerHTML = combo.options.length
    ? combo.options.map((i, k) => `<li role="option" id="opt-${k}" data-i="${i}" aria-selected="false"><span>${esc(state.jurusan[i]).replace(re, '<mark>$1</mark>')}</span><span class="n">${nf.format(state.jurusanCount[i])} formasi</span></li>`).join('')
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
  $('#f-jurusan').value = state.jurusan[i];
  state.f.jurusan = state.jurusan[i];
  closeCombo();
  $('#jurusan-clear').hidden = false;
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
  const f = state.f;
  $('#f-jurusan').value = f.jurusan;
  $('#jurusan-clear').hidden = !f.jurusan;
  $('#f-q').value = f.q;
  $('#f-usia').value = f.usia || '';
  $('#f-sort').value = f.sort;
  $('#f-nostr').checked = f.nostr;
  $('#f-notoefl').checked = f.notoefl;
  $('#f-lokasipasti').checked = f.lokasipasti;
  for (const r of $$('#f-gaji input')) r.checked = Number(r.value || 0) === f.gaji;
}

// ---------- CSV ----------
function exportCsv() {
  const head = ['Instansi', 'Jabatan', 'Jenis formasi', 'Unit kerja', 'Provinsi', 'Kebutuhan', 'Penghasilan min', 'Penghasilan max', 'Usia min', 'Usia max', 'Butuh STR', 'Syarat wajib', 'Jurusan', 'ID formasi'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = state.results.map((x) => [x.instansi, x.jabatan, KHUSUS[x.jenis] || x.jenis, x.lokasi,
    x.provinsi + (x.yakin === 'tebakan' ? ' (perkiraan)' : ''), x.kebutuhan, x.gajiMin, x.gajiMax, x.usiaMin, x.usiaMax,
    x.str ? 'Ya' : 'Tidak', x.syarat.filter((s) => s.wajib).map((s) => s.nama).join(' ; '),
    x.jur.map((i) => state.jurusan[i]).join(' ; '), x.id].map(cell).join(','));
  const blob = new Blob(['﻿' + [head.map(cell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `formasikuasn-${state.view === 'shortlist' ? 'simpanan' : 'hasil'}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- events ----------
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

function openSheet(open) {
  $('#filters').classList.toggle('open', open);
  document.body.classList.toggle('sheet-open', open);
  if (open) $('#sheet-close').focus();
  else $('#btn-filter').focus();
}

function bind() {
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
    apply();
    $('#hasil').focus({ preventScroll: true });
    $('#hasil').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#f-q').addEventListener('input', debounce((e) => { state.f.q = e.target.value.trim(); apply(); }, 220));

  $('#filters').addEventListener('change', (e) => {
    const t = e.target;
    const facet = t.closest('.facet[data-facet]');
    if (facet && t.type === 'checkbox') {
      const set = state.f[facet.dataset.facet];
      t.checked ? set.add(t.value) : set.delete(t.value);
    } else if (t.name === 'gaji') state.f.gaji = Number(t.value) || 0;
    else if (['f-nostr', 'f-notoefl', 'f-lokasipasti'].includes(t.id)) state.f[t.id.slice(2)] = t.checked;
    else return;
    apply();
  });
  $('#f-usia').addEventListener('input', debounce((e) => { const v = Number(e.target.value); state.f.usia = v >= 15 && v <= 70 ? v : 0; apply(); }, 300));
  for (const s of $$('.facet-search')) s.addEventListener('input', () => renderFacets({ ...state.f, qt: tokens(state.f.q) }));
  $('#preset-jawa').addEventListener('click', () => {
    const all = PULAU_JAWA.every((p) => state.f.provinsi.has(p));
    for (const p of PULAU_JAWA) all ? state.f.provinsi.delete(p) : state.f.provinsi.add(p);
    apply();
  });
  $('#filters').addEventListener('click', (e) => {
    const more = e.target.closest('.facet-more');
    if (!more) return;
    const key = more.closest('.facet').dataset.facet;
    state.expandedFacets.has(key) ? state.expandedFacets.delete(key) : state.expandedFacets.add(key);
    renderFacets({ ...state.f, qt: tokens(state.f.q) });
  });
  const reset = () => {
    const { jurusan, q, sort } = state.f;
    state.f = { ...emptyFilters(), jurusan, q, sort };
    writeControls();
    apply();
  };
  $('#btn-reset').addEventListener('click', reset);

  $('#applied').addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    if (b.dataset.chip === 'all') return reset();
    $('#applied')._chips[Number(b.dataset.chip)].clear();
    writeControls();
    apply();
  });

  $('#f-sort').addEventListener('change', (e) => { state.f.sort = e.target.value; apply(); });
  $('#btn-csv').addEventListener('click', exportCsv);
  $('#btn-more').addEventListener('click', () => { state.shown += PAGE; renderList(); });
  $('#btn-filter').addEventListener('click', () => openSheet(true));
  $('#sheet-close').addEventListener('click', () => openSheet(false));
  $('#sheet-apply').addEventListener('click', () => openSheet(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#filters').classList.contains('open')) openSheet(false); });

  for (const [id, view] of [['#tab-hasil', 'hasil'], ['#tab-shortlist', 'shortlist']]) {
    $(id).addEventListener('click', () => { state.view = view; apply(); });
  }

  $('#list').addEventListener('click', async (e) => {
    const li = e.target.closest('.item');
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'reset') return reset();
    if (!li) return;
    const id = li.dataset.id;
    const x = state.items.find((it) => it.id === id);
    const isTitle = !!e.target.closest('.item-title');
    if (isTitle) {
      state.open.has(id) ? state.open.delete(id) : state.open.add(id);
    } else if (e.target.closest('.save')) {
      state.shortlist.has(id) ? state.shortlist.delete(id) : state.shortlist.add(id);
      localStorage.setItem(SL_KEY, JSON.stringify([...state.shortlist]));
      if (state.view === 'shortlist') return apply({ keepPage: true });
      $('#sl-count').textContent = state.shortlist.size;
    } else if (act === 'jur') {
      state.open.add(`${id}:jur`);
    } else if (act === 'copy') {
      const url = `${location.origin}${location.pathname}#buka=${encodeURIComponent(id)}&q=${encodeURIComponent(x.jabatan)}`;
      try { await navigator.clipboard.writeText(url); e.target.textContent = 'Tautan disalin'; } catch { prompt('Salin tautan ini:', url); }
      return;
    } else return;
    li.replaceWith(itemNode($('#tpl-item'), x));
    syncUrl();
    if (isTitle) $(`.item[data-id="${CSS.escape(id)}"] .item-title`).focus();
  });
}

(async function init() {
  try {
    await load();
  } catch (err) {
    $('#meta').textContent = 'Data formasi belum tersedia. Coba muat ulang halaman sebentar lagi.';
    return;
  }
  readUrl();
  writeControls();
  bind();
  apply();
})();
