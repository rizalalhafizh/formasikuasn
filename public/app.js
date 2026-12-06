// FormasiKuASN frontend: muat data ringkas, filter di browser, tampilkan tabel.

const PAGE = 50;
const SL_KEY = 'formasikuasn:shortlist';
const $ = (id) => document.getElementById(id);

const state = {
  data: null,
  items: [],       // baris yang sudah di-decode
  results: [],
  shown: PAGE,
  view: 'hasil',
  open: new Set(),
  shortlist: new Set(JSON.parse(localStorage.getItem(SL_KEY) || '[]')),
};

const rupiah = (n) => (n == null ? '–' : 'Rp' + n.toLocaleString('id-ID'));
const juta = (n) => (n == null ? '–' : (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Normalisasi jurusan: huruf besar, buang tanda baca, samakan "S1"/"S-1".
const norm = (s) => String(s || '').toUpperCase().replace(/\bKEDOKTERAN\b/g, 'DOKTER').replace(/\bS\s*-?\s*(\d)\b/g, 'S-$1').replace(/\bD\s*-?\s*(III|IV|I|II)\b/g, 'D-$1').replace(/[^A-Z0-9\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
const tokens = (s) => norm(s).split(' ').filter((t) => t.length > 1 || /\d/.test(t));

function titleCase(s) {
  return String(s).toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bDan\b/g, 'dan');
}

async function load() {
  const res = await fetch('data/formasi.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Gagal memuat data');
  const data = await res.json();
  const F = Object.fromEntries(data.fields.map((f, i) => [f, i]));
  const D = data.dict;
  state.data = data;
  state.items = data.rows.map((r) => {
    const jurusan = r[F.jurusan].map((i) => D.jurusan[i]);
    const lokasi = D.lokasi[r[F.lokasi]];
    const jabatan = titleCase(D.jabatan[r[F.jabatan]]);
    const instansi = D.instansi[r[F.instansi]];
    return {
      id: r[F.id],
      instansi,
      jenis: D.jenis_formasi[r[F.jenis_formasi]],
      jabatan,
      lokasi,
      unit: lokasi.split('|').map((s) => s.trim()).filter((s) => s && s !== instansi).slice(-2).join(' · ') || lokasi,
      provinsi: D.provinsi[r[F.provinsi]],
      yakin: ['tidak', 'ya', 'tebakan'][r[F.provinsi_yakin]],
      kebutuhan: r[F.kebutuhan],
      usiaMin: r[F.usia_min],
      usiaMax: r[F.usia_max],
      gajiMin: r[F.gaji_min],
      gajiMax: r[F.gaji_max],
      str: r[F.butuh_str],
      jurusan,
      jurusanNorm: jurusan.map(norm),
      syarat: r[F.syarat].map((i) => {
        const [m, ...rest] = D.syarat[i].split('|');
        return { wajib: m === '1', nama: rest.join('|') };
      }),
      jobdesc: D.jobdesc[r[F.jobdesc]],
      haystack: norm(`${jabatan} ${instansi} ${lokasi}`),
    };
  });
  fillSelect('f-instansi', uniq(state.items.map((x) => x.instansi)));
  fillSelect('f-provinsi', uniq(state.items.map((x) => x.provinsi)).sort((a, b) => (a === 'Belum diketahui') - (b === 'Belum diketahui') || a.localeCompare(b)));
  fillSelect('f-jenis', uniq(state.items.map((x) => x.jenis)));
  const tgl = new Date(data.updated).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  $('meta').textContent = `${state.items.length.toLocaleString('id-ID')} formasi · data diambil ${tgl}`;
}

const uniq = (arr) => [...new Set(arr)].sort((a, b) => a.localeCompare(b));
function fillSelect(id, values) {
  const el = $(id);
  for (const v of values) el.add(new Option(v, v));
}

// Saran jurusan untuk datalist (maks 30, cocok semua kata).
function suggestJurusan() {
  const q = tokens($('f-jurusan').value);
  const list = $('jurusan-list');
  list.innerHTML = '';
  if (!q.length) return;
  const out = [];
  for (const j of state.data.dict.jurusan) {
    const n = norm(j);
    if (q.every((t) => n.includes(t))) out.push(j);
    if (out.length >= 30) break;
  }
  list.innerHTML = out.map((j) => `<option value="${esc(j)}">`).join('');
}

function readFilters() {
  return {
    jurusan: $('f-jurusan').value.trim(),
    q: $('f-q').value.trim(),
    instansi: $('f-instansi').value,
    provinsi: $('f-provinsi').value,
    jenis: $('f-jenis').value,
    gaji: Number($('f-gaji').value) || 0,
    usia: Number($('f-usia').value) || 0,
    str: $('f-str').value,
    sort: $('f-sort').value,
  };
}

function writeFilters(f) {
  for (const [k, id] of Object.entries(FILTER_IDS)) if (f[k] != null) $(id).value = f[k];
}
const FILTER_IDS = { jurusan: 'f-jurusan', q: 'f-q', instansi: 'f-instansi', provinsi: 'f-provinsi', jenis: 'f-jenis', gaji: 'f-gaji', usia: 'f-usia', str: 'f-str', sort: 'f-sort' };

function syncUrl(f) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v && !(k === 'sort' && v === 'kebutuhan')) p.set(k, v);
  if (state.open.size === 1) p.set('buka', [...state.open][0]);
  history.replaceState(null, '', p.toString() ? `#${p}` : location.pathname);
}

function jurusanMatcher(input) {
  if (!input) return null;
  const exact = norm(input);
  const toks = tokens(input);
  // Kalau persis sama dengan salah satu nama jurusan, cocokkan persis; kalau tidak, semua kata harus ada.
  const isExact = state.data.dict.jurusan.some((j) => norm(j) === exact);
  return (x) => x.jurusanNorm.some((j) => (isExact ? j === exact : toks.every((t) => j.includes(t))));
}

function apply() {
  const f = readFilters();
  syncUrl(f);
  const matchJur = jurusanMatcher(f.jurusan);
  const qt = tokens(f.q);
  let list = state.view === 'shortlist' ? state.items.filter((x) => state.shortlist.has(x.id)) : state.items;
  list = list.filter((x) =>
    (!matchJur || matchJur(x)) &&
    (!qt.length || qt.every((t) => x.haystack.includes(t))) &&
    (!f.instansi || x.instansi === f.instansi) &&
    (!f.provinsi || x.provinsi === f.provinsi) &&
    (!f.jenis || x.jenis === f.jenis) &&
    (!f.gaji || (x.gajiMax || 0) >= f.gaji) &&
    (!f.usia || ((x.usiaMin ?? 0) <= f.usia && f.usia <= (x.usiaMax ?? 99))) &&
    (f.str === '' || String(x.str) === f.str));
  const by = {
    kebutuhan: (a, b) => b.kebutuhan - a.kebutuhan || a.jabatan.localeCompare(b.jabatan),
    gaji: (a, b) => (b.gajiMax || 0) - (a.gajiMax || 0),
    jabatan: (a, b) => a.jabatan.localeCompare(b.jabatan) || a.instansi.localeCompare(b.instansi),
  }[f.sort];
  state.results = [...list].sort(by);
  state.shown = PAGE;
  state.matchJur = matchJur;
  state.jurInput = f.jurusan;
  render();
}

function render() {
  const rows = state.results.slice(0, state.shown);
  const total = state.results.length;
  const kebutuhan = state.results.reduce((s, x) => s + x.kebutuhan, 0);
  $('summary').textContent = total
    ? `${total.toLocaleString('id-ID')} formasi, total ${kebutuhan.toLocaleString('id-ID')} kebutuhan.`
    : '';
  $('sl-count').textContent = state.shortlist.size;
  $('tbody').innerHTML = total ? rows.map(rowHtml).join('') : `<tr><td colspan="8" class="empty">${state.view === 'shortlist' ? 'Belum ada formasi di shortlist. Klik ☆ untuk menyimpan.' : 'Tidak ada formasi yang cocok. Coba longgarkan filter.'}</td></tr>`;
  $('btn-more').hidden = state.shown >= total;
}

function rowHtml(x) {
  const open = state.open.has(x.id);
  const on = state.shortlist.has(x.id);
  const usia = x.usiaMax ? `≤ ${x.usiaMax}` : '–';
  const gaji = x.gajiMin || x.gajiMax ? `${juta(x.gajiMin)} – ${juta(x.gajiMax)}` : '–';
  let html = `<tr class="row" data-id="${esc(x.id)}">
    <td><button class="star ${on ? 'on' : ''}" data-act="star" title="${on ? 'Hapus dari shortlist' : 'Simpan ke shortlist'}">${on ? '★' : '☆'}</button></td>
    <td><div class="jab">${esc(x.jabatan)}</div><div class="sub">${esc(x.instansi)}</div></td>
    <td><div>${esc(x.unit)}</div><span class="badge ${x.yakin}">${esc(x.provinsi)}${x.yakin === 'tebakan' ? ' (tebakan)' : ''}</span></td>
    <td class="sub">${esc(titleCase(x.jenis))}</td>
    <td class="num">${x.kebutuhan}</td>
    <td class="num">${gaji}</td>
    <td class="num">${usia}</td>
    <td><button class="toggle" data-act="toggle">${open ? 'Tutup' : 'Syarat ▾'}</button></td>
  </tr>`;
  if (open) html += detailHtml(x);
  return html;
}

function detailHtml(x) {
  const toks = tokens(state.jurInput || '');
  const hit = (j) => toks.length && toks.every((t) => norm(j).includes(t));
  const jurusan = [...x.jurusan].sort((a, b) => hit(b) - hit(a));
  const syarat = x.syarat.length
    ? `<ul class="syarat">${x.syarat.map((s) => `<li><span class="tag ${s.wajib ? 'wajib' : 'opsional'}">${s.wajib ? 'Wajib' : 'Opsional'}</span>${esc(s.nama)}</li>`).join('')}</ul>`
    : '<p class="sub">Tidak ada syarat khusus tercantum.</p>';
  return `<tr class="detail"><td></td><td colspan="7">
    <div class="detail-grid">
      <div>
        <h4>Persyaratan dokumen</h4>${syarat}
        ${x.str ? '<p><strong>Butuh STR</strong> (Surat Tanda Registrasi).</p>' : ''}
        <h4>Tugas jabatan</h4><p>${esc(x.jobdesc) || '–'}</p>
      </div>
      <div>
        <h4>Lokasi lengkap</h4><p>${esc(x.lokasi)}</p>
        <h4>Penghasilan (dari instansi)</h4><p>${rupiah(x.gajiMin)} – ${rupiah(x.gajiMax)} per bulan</p>
        <h4>Usia</h4><p>${x.usiaMin ?? '–'} – ${x.usiaMax ?? '–'} tahun</p>
        <h4>Jurusan yang diterima (${x.jurusan.length})</h4>
        <div class="chips">${jurusan.map((j) => `<span class="chip ${hit(j) ? 'hit' : ''}">${esc(j)}</span>`).join('')}</div>
        <p><a href="https://sscasn.bkn.go.id/" target="_blank" rel="noopener">Cek &amp; daftar di SSCASN resmi →</a></p>
      </div>
    </div>
  </td></tr>`;
}

function toCsv(list) {
  const head = ['Instansi', 'Jabatan', 'Jenis formasi', 'Lokasi', 'Provinsi', 'Kebutuhan', 'Penghasilan min', 'Penghasilan max', 'Usia min', 'Usia max', 'Butuh STR', 'Syarat wajib', 'Jurusan'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = list.map((x) => [x.instansi, x.jabatan, x.jenis, x.lokasi, x.provinsi + (x.yakin === 'tebakan' ? ' (tebakan)' : ''), x.kebutuhan, x.gajiMin, x.gajiMax, x.usiaMin, x.usiaMax, x.str ? 'Ya' : 'Tidak',
    x.syarat.filter((s) => s.wajib).map((s) => s.nama).join(' ; '), x.jurusan.join(' ; ')].map(cell).join(','));
  return '﻿' + [head.map(cell).join(','), ...lines].join('\r\n');
}

function exportCsv() {
  const blob = new Blob([toCsv(state.results)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `formasikuasn-${state.view}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function bind() {
  let t;
  const debounced = () => { clearTimeout(t); t = setTimeout(apply, 150); };
  for (const id of Object.values(FILTER_IDS)) {
    $(id).addEventListener(id.startsWith('f-') && $(id).tagName === 'SELECT' ? 'change' : 'input', debounced);
  }
  $('f-jurusan').addEventListener('input', suggestJurusan);
  $('btn-reset').addEventListener('click', () => {
    for (const id of Object.values(FILTER_IDS)) $(id).value = id === 'f-sort' ? 'kebutuhan' : '';
    apply();
  });
  $('btn-more').addEventListener('click', () => { state.shown += PAGE; render(); });
  $('btn-csv').addEventListener('click', exportCsv);
  for (const [id, view] of [['tab-hasil', 'hasil'], ['tab-shortlist', 'shortlist']]) {
    $(id).addEventListener('click', () => {
      state.view = view;
      $('tab-hasil').classList.toggle('active', view === 'hasil');
      $('tab-shortlist').classList.toggle('active', view === 'shortlist');
      apply();
    });
  }
  $('tbody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.closest('tr').dataset.id;
    if (btn.dataset.act === 'toggle') {
      state.open.has(id) ? state.open.delete(id) : state.open.add(id);
    } else {
      state.shortlist.has(id) ? state.shortlist.delete(id) : state.shortlist.add(id);
      localStorage.setItem(SL_KEY, JSON.stringify([...state.shortlist]));
      if (state.view === 'shortlist') return apply();
    }
    render();
  });
}

(async function init() {
  try {
    await load();
  } catch (err) {
    $('meta').textContent = 'Data belum tersedia. Jalankan "npm run fetch" dulu.';
    $('tbody').innerHTML = `<tr><td colspan="8" class="empty">${esc(err.message)}</td></tr>`;
    return;
  }
  const params = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  writeFilters(params);
  // Link langsung ke satu formasi: #buka=<id formasi>
  if (params.buka) state.open.add(params.buka);
  bind();
  apply();
})();
