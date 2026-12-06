// FormasiKuASN frontend: muat data ringkas, saring di browser, tampilkan kartu formasi.

const PAGE = 30;
const SL_KEY = 'formasikuasn:shortlist';
const SIAP_KEY = 'formasikuasn:siap';
const TEMA_KEY = 'formasikuasn:tema';
const SSCASN = 'https://sscasn.bkn.go.id/';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const nf = new Intl.NumberFormat('id-ID');
const readSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch { return new Set(); } };
const saveSet = (k, s) => localStorage.setItem(k, JSON.stringify([...s]));

const MULTI = ['pulau', 'provinsi', 'kabkota', 'instansi', 'jenis', 'bentuk'];
const SYARAT_FLAGS = ['nostr', 'notoefl', 'lokasipasti'];
const SELEKSI_FLAGS = ['nofisik', 'nopsiko', 'nowawancara', 'nobahasa', 'nopraktik'];

const state = {
  items: [],
  byId: new Map(),
  jurusan: [],
  jurusanCount: [],
  jurNorm: [],
  seleksi: {},
  logos: {},
  kabProv: new Map(),
  view: 'hasil',
  shown: PAGE,
  open: new Set(),
  shortlist: readSet(SL_KEY),
  siap: readSet(SIAP_KEY),   // nama syarat yang sudah ditandai siap, berlaku lintas formasi
  f: emptyFilters(),
  jurSet: null,
  results: [],
  menuProp: 'pulau',
  peekIds: new Set(),
  fs: emptySaved(),     // pencarian khusus di halaman Formasi disimpan
  jurSetSaved: null,
};

function emptySaved() { return { jurusan: '', q: '', instansi: new Set() }; }
// Kolom pencarian (jurusan, kata kunci, instansi) memakai state terpisah di halaman Formasi disimpan.
const sf = () => (state.view === 'shortlist' ? state.fs : state.f);

const HERO = {
  hasil: ['Cari formasi CASN 2026 yang cocok dengan preferensimu', 'Mulai dari jurusan di ijazahmu, lalu sesuaikan instansi, pulau, provinsi, kabupaten/kota, dan metode seleksi. Syarat dokumen langsung terlihat.', 'Ketik jurusan, mis. S-1 Teknologi Pendidikan'],
  shortlist: ['Formasi yang kamu simpan', 'Tersimpan di browser ini saja. Cari di antara formasi yang sudah kamu simpan, cek kembali syarat dokumennya, lalu unduh sebagai CSV bila perlu.', 'Cari jurusan di formasi tersimpan'],
};

function emptyFilters() {
  const f = { jurusan: '', q: '', gaji: 0, usia: 0, sort: 'kebutuhan' };
  for (const k of MULTI) f[k] = new Set();
  for (const k of [...SYARAT_FLAGS, ...SELEKSI_FLAGS]) f[k] = false;
  return f;
}

// ---------- kamus tampilan ----------
const PULAU = [
  ['Sumatera', '#10b981', ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan', 'Bangka Belitung', 'Bengkulu', 'Lampung']],
  ['Jawa', '#ef4444', ['DKI Jakarta', 'Banten', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur']],
  ['Bali dan Nusa Tenggara', '#ec4899', ['Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur']],
  ['Kalimantan', '#f59e0b', ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara']],
  ['Sulawesi', '#3b82f6', ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara']],
  ['Maluku', '#14b8a6', ['Maluku', 'Maluku Utara']],
  ['Papua', '#8b5cf6', ['Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan']],
];
const PULAU_OF = Object.fromEntries(PULAU.flatMap(([p, , list]) => list.map((v) => [v, p])));
const PULAU_COLOR = Object.fromEntries(PULAU.map(([p, c]) => [p, c]));
const TIDAK_TAHU = 'Belum diketahui';

// Kode dan warna (hue) per instansi untuk avatar dan chip.
const INSTANSI = {
  'Kementerian Kesehatan': ['KES', 168], 'Kementerian Kehutanan': ['HUT', 125], 'Kementerian Agama': ['AG', 42],
  'Kementerian Sosial': ['SOS', 14], 'Kementerian Pendidikan Dasar dan Menengah': ['DIK', 222], 'Kementerian Pertanian': ['TAN', 88],
  'Kepolisian Negara': ['POL', 28], 'Kementerian Kelautan dan Perikanan': ['KKP', 198], 'Badan Gizi Nasional': ['BGN', 332],
  'Kementerian Koperasi': ['KOP', 262], 'Kementerian Imigrasi dan Pemasyarakatan': ['IMI', 236], 'Badan Intelijen Negara': ['BIN', 2],
  'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional': ['BKK', 300],
  'Kementerian Keuangan': ['KEU', 48], 'Badan Pusat Statistik': ['BPS', 188], 'Kementerian Hukum': ['KUM', 276],
  'Badan Pemeriksa Keuangan': ['BPK', 350], 'Kejaksaan Republik Indonesia': ['JAK', 104], 'Badan Pengawasan Keuangan dan Pembangunan': ['BPKP', 210],
  'Kementerian Luar Negeri': ['LU', 205], 'Mahkamah Agung RI': ['MA', 32], 'Kementerian Hak Asasi Manusia': ['HAM', 316],
  'Badan Siber dan Sandi Negara': ['BSSN', 250],
};
const instKode = (i) => INSTANSI[i]?.[0] || i.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('').slice(0, 3);
const instHue = (i) => INSTANSI[i]?.[1] ?? 210;
const instSingkat = (i) => state.seleksi[i]?.singkat || i;

const KAT = {
  cat: ['CAT', 'i-monitor'], praktik: ['Praktik', 'i-board'], wawancara: ['Wawancara', 'i-chat'], psikotes: ['Psikotes', 'i-brain'],
  akademik: ['Akademik', 'i-pen'], fisik: ['Fisik', 'i-activity'], bahasa: ['Bahasa', 'i-globe'], kesehatan: ['Kesehatan', 'i-heart'],
  dokumen: ['Portofolio', 'i-award'], lain: ['Lainnya', 'i-dots'],
};
const KAT_ORDER = Object.keys(KAT);

// Bentuk SKB. SKD selalu memakai CAT BKN; yang berbeda antarinstansi adalah SKB.
const BENTUK = [
  ['Full CAT', 'SKB full CAT', 'Seluruh SKB berupa tes CAT di komputer.'],
  ['CAT dan non-CAT', 'SKB CAT dan non-CAT', 'CAT ditambah tes lain, misalnya wawancara, praktik kerja, psikotes, atau tes fisik.'],
  ['Non-CAT', 'SKB non-CAT', 'Seluruh SKB tanpa CAT, misalnya psikotes, tes kesehatan, dan kesegaran jasmani.'],
  ['Belum diumumkan', 'Rincian belum diumumkan', 'Instansi belum merinci bentuk SKB.'],
];
function bentukDari(a, kats) {
  if (!a) return 'Belum diumumkan';
  if (kats.length === 1 && kats[0] === 'cat') return 'Full CAT';
  return a.tes.some((t) => t[2] === 'cat') ? 'CAT dan non-CAT' : 'Non-CAT';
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

// ---------- metode seleksi ----------
function aturanUntuk(instansi, jabatan, jenjang) {
  const s = state.seleksi[instansi];
  if (!s?.aturan?.length) return null;
  return s.aturan.find((a) => (!a.jabatan || new RegExp(a.jabatan, 'i').test(jabatan)) && (!a.jenjang || new RegExp(a.jenjang).test(jenjang))) || null;
}
function katDari(a) {
  if (!a) return [];
  const set = new Set([...a.tes, ...(a.gugur || []), ...(a.tambahan || [])].map((t) => t[t.length - 1]));
  return KAT_ORDER.filter((k) => set.has(k));
}

// ---------- data ----------
async function load() {
  const [res, logoRes] = await Promise.all([
    fetch('data/formasi.json', { cache: 'no-cache' }),
    fetch('logo/index.json', { cache: 'no-cache' }).catch(() => null),
  ]);
  if (!res.ok) throw new Error('Data belum tersedia.');
  const data = await res.json();
  if (logoRes?.ok) state.logos = await logoRes.json().catch(() => ({}));
  state.seleksi = data.seleksi || {};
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
    const provinsi = D.provinsi[r[F.provinsi]];
    const kabkota = F.kabkota != null ? D.kabkota[r[F.kabkota]] : '';
    if (kabkota) state.kabProv.set(kabkota, provinsi);
    const aturan = aturanUntuk(instansi, D.jabatan[r[F.jabatan]], D.jenjang[r[F.jenjang]] || '');
    const kats = katDari(aturan);
    return {
      id: r[F.id],
      instansi,
      jenis: D.jenis_formasi[r[F.jenis_formasi]],
      jabatan,
      lokasi,
      lokasiParts: parts,
      unit: meaningful.slice(-2).join(' · '),
      provinsi,
      pulau: PULAU_OF[provinsi] || TIDAK_TAHU,
      kabkota,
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
      aturan,
      kats,
      bentuk: bentukDari(aturan, kats),
      fullcat: !!aturan && kats.length === 1 && kats[0] === 'cat',
      hay: norm(`${jabatan} ${instansi} ${lokasi} ${kabkota}`),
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
  for (const k of MULTI) if (skip !== k && f[k].size && !f[k].has(x[k])) return false;
  if (skip !== 'gaji' && f.gaji && (x.gajiMax || 0) < f.gaji) return false;
  if (skip !== 'usia' && f.usia && ((x.usiaMin ?? 0) > f.usia || f.usia > (x.usiaMax ?? 99))) return false;
  if (skip !== 'syarat') {
    if (f.nostr && x.str) return false;
    if (f.notoefl && x.toefl) return false;
    if (f.lokasipasti && x.yakin !== 'ya') return false;
  }
  if (skip !== 'seleksi') {
    // Formasi yang metodenya belum diketahui tidak ikut ditampilkan pada filter "tanpa ...".
    for (const [k, , , kat] of SELEKSI_OPTS) if (f[k] && (!x.aturan || x.kats.includes(kat))) return false;
  }
  return true;
}

const SORTS = {
  kebutuhan: (a, b) => b.kebutuhan - a.kebutuhan || (b.gajiMax || 0) - (a.gajiMax || 0),
  gaji: (a, b) => (b.gajiMax || 0) - (a.gajiMax || 0) || b.kebutuhan - a.kebutuhan,
  jabatan: (a, b) => a.jabatan.localeCompare(b.jabatan, 'id') || a.instansi.localeCompare(b.instansi, 'id'),
};

const curF = () => ({ ...state.f, qt: tokens(state.f.q) });

function passesSaved(x, qt, skip) {
  const fs = state.fs;
  if (state.jurSetSaved && !x.jur.some((j) => state.jurSetSaved.has(j))) return false;
  if (qt.length && !qt.every((t) => x.hay.includes(t))) return false;
  if (skip !== 'instansi' && fs.instansi.size && !fs.instansi.has(x.instansi)) return false;
  return true;
}

function apply({ keepPage = false } = {}) {
  const f = curF();
  state.jurSet = computeJurSet(state.f.jurusan);
  state.jurSetSaved = computeJurSet(state.fs.jurusan);
  const sq = tokens(state.fs.q);
  state.results = state.view === 'shortlist'
    ? state.items.filter((x) => state.shortlist.has(x.id) && passesSaved(x, sq)).sort(SORTS[f.sort])
    : state.items.filter((x) => passes(x, f)).sort(SORTS[f.sort]);
  if (!keepPage) state.shown = PAGE;
  renderChrome(f);
  renderChips();
  renderInstBtn();
  if (!$('#inst-menu').hidden) renderInstList();
  renderList();
  if (!$('#filter-menu').hidden) renderMenuList();
  syncUrl();
}

// ---------- sidebar, ringkasan ----------
function presetOn(key) {
  if (key === 'gaji8') return state.f.gaji === 8e6;
  if (key === 'fullcat') return state.f.bentuk.size === 1 && state.f.bentuk.has('Full CAT');
  return !!state.f[key];
}

function renderChrome(f) {
  const shortlist = state.view === 'shortlist';
  for (const b of $$('#sidebar [data-view]')) {
    if (b.dataset.view === state.view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  for (const b of $$('.side-item[data-preset]')) b.setAttribute('aria-pressed', !shortlist && presetOn(b.dataset.preset));
  // pulau di sidebar, dengan jumlah formasi sesuai filter lain
  const counts = new Map();
  for (const x of state.items) if (passes(x, f, 'pulau')) counts.set(x.pulau, (counts.get(x.pulau) || 0) + 1);
  $('#side-pulau').innerHTML = PULAU.map(([p, c]) => `<button type="button" class="side-item" data-pulau="${p}" aria-pressed="${!shortlist && state.f.pulau.has(p)}"><span class="dot" style="--c:${c}"></span><span>${p}</span><span class="side-count">${nf.format(counts.get(p) || 0)}</span></button>`).join('');
  $('#count-saved').textContent = nf.format(state.shortlist.size);
  $('#crumb-view').textContent = shortlist ? 'Formasi disimpan' : 'Semua formasi';
  $('#summary-title').textContent = shortlist ? 'Ringkasan formasi yang kamu simpan' : 'Ringkasan hasil pencarian';
  const [title, subHero] = HERO[state.view];
  $('#hero-title').textContent = title;
  $('#hero-sub').textContent = subHero;
  const kosong = shortlist && !state.shortlist.size;
  $('#search-form').hidden = kosong;
  $('.summary').hidden = kosong;

  const rs = state.results;
  const keb = rs.reduce((s, x) => s + x.kebutuhan, 0);
  const inst = new Set(rs.map((x) => x.instansi)).size;
  const maxGaji = rs.reduce((m, x) => Math.max(m, x.gajiMax || 0), 0);
  const tile = (g, ic, v, l) => `<div class="stat-tile"><span class="ic ${g}">${icon(ic)}</span><div><span class="v">${v}</span><span class="l">${l}</span></div></div>`;
  $('#stats').innerHTML = tile('g-formasi', 'i-list', nf.format(rs.length), shortlist ? 'Formasi disimpan' : 'Formasi cocok')
    + tile('g-orang', 'i-users', nf.format(keb), 'Total kebutuhan')
    + tile('g-instansi', 'i-building', nf.format(inst), 'Instansi')
    + tile('g-uang', 'i-wallet', maxGaji ? `Rp${juta(maxGaji)} jt` : '–', 'Penghasilan tertinggi');

  const shown = Math.min(state.shown, rs.length);
  let sub;
  if (shortlist) {
    sub = `Menampilkan ${nf.format(shown)} dari ${nf.format(state.shortlist.size)} formasi yang kamu simpan`;
    if (state.fs.jurusan) sub += ` yang menerima <b>${esc(jurCase(state.fs.jurusan))}</b>`;
  }
  else if (state.f.jurusan) sub = `Menampilkan ${nf.format(shown)} dari ${nf.format(rs.length)} formasi yang menerima <b>${esc(jurCase(state.f.jurusan))}</b>`;
  else sub = `Menampilkan ${nf.format(shown)} dari ${nf.format(rs.length)} formasi. Ketik jurusanmu untuk melihat yang menerima ijazahmu.`;
  $('#count-sub').innerHTML = sub;
  $('#btn-filter').hidden = shortlist;
  $('#filter-hint').hidden = shortlist || activeFilters().length > 0;
}

// ---------- chip filter ----------
function summarize(set, unit, labelFn = (v) => v) {
  const vals = [...set];
  if (vals.length <= 2) return vals.map(labelFn).join(', ');
  return `${vals.length} ${unit}`;
}

function activeFilters() {
  const f = state.f;
  const out = [];
  const multi = (prop, k, unit, ic, labelFn) => {
    if (f[prop].size) out.push({ prop, k, ic, op: f[prop].size > 1 ? 'salah satu' : 'adalah', v: summarize(f[prop], unit, labelFn), clear: () => f[prop].clear() });
  };
  multi('pulau', 'Pulau', 'pulau', 'i-island');
  multi('provinsi', 'Provinsi', 'provinsi', 'i-map');
  multi('kabkota', 'Kab/kota', 'kab/kota', 'i-map');
  multi('instansi', 'Instansi', 'instansi', 'i-building', instSingkat);
  multi('jenis', 'Jenis formasi', 'jenis', 'i-tag', jenisLabel);
  if (f.bentuk.size) out.push({ prop: 'seleksi', k: 'Bentuk SKB', ic: 'i-monitor', op: f.bentuk.size > 1 ? 'salah satu' : 'adalah', v: summarize(f.bentuk, 'bentuk'), clear: () => f.bentuk.clear() });
  if (f.gaji) out.push({ prop: 'gaji', k: 'Penghasilan', ic: 'i-wallet', op: 'minimal', v: `Rp${juta(f.gaji)} jt`, clear: () => { f.gaji = 0; } });
  if (f.usia) out.push({ prop: 'usia', k: 'Usia saya', ic: 'i-user', v: `${f.usia} tahun`, clear: () => { f.usia = 0; } });
  for (const [k, label] of SYARAT_OPTS) if (f[k]) out.push({ prop: 'syarat', k: label, ic: 'i-doc', clear: () => { f[k] = false; } });
  for (const [k, label] of SELEKSI_OPTS) if (f[k]) out.push({ prop: 'seleksi', k: label, ic: 'i-clipboard', clear: () => { f[k] = false; } });
  return out;
}

function renderChips() {
  const box = $('#applied');
  const chips = state.view === 'shortlist' ? [] : activeFilters();
  box._chips = chips;
  const badge = $('#filter-n');
  badge.hidden = !chips.length;
  badge.textContent = chips.length;
  box.innerHTML = chips.map((c, i) => `<span class="chip">
      <button type="button" class="k" data-open="${c.prop}">${icon(c.ic)}${esc(c.k)}</button>
      ${c.op ? `<span class="op">${c.op}</span>` : ''}
      ${c.v ? `<button type="button" class="v" data-open="${c.prop}" title="${esc(c.v)}">${esc(c.v)}</button>` : ''}
      <button type="button" class="x" data-chip="${i}" aria-label="Hapus filter ${esc(c.k)}">${icon('i-x')}</button>
    </span>`).join('')
    + (chips.length > 1 ? '<button type="button" class="clear-all" data-chip="all">Hapus semua</button>' : '');
}

// ---------- menu filter ----------
const PROPS = [
  { key: 'pulau', label: 'Pulau', icon: 'i-island', type: 'multi' },
  { key: 'provinsi', label: 'Provinsi', icon: 'i-map', type: 'multi' },
  { key: 'kabkota', label: 'Kabupaten/kota', icon: 'i-map', type: 'multi' },
  { key: 'instansi', label: 'Instansi', icon: 'i-building', type: 'multi' },
  { key: 'seleksi', label: 'Metode seleksi', icon: 'i-clipboard', type: 'seleksi' },
  { key: 'syarat', label: 'Syarat', icon: 'i-doc', type: 'flags' },
  { key: 'gaji', label: 'Penghasilan', icon: 'i-wallet', type: 'gaji' },
  { key: 'usia', label: 'Usia saya', icon: 'i-user', type: 'usia' },
  { key: 'jenis', label: 'Jenis formasi', icon: 'i-tag', type: 'multi' },
];
const GAJI_OPTS = [[0, 'Semua'], [5e6, 'Minimal Rp5 jt'], [8e6, 'Minimal Rp8 jt'], [10e6, 'Minimal Rp10 jt'], [15e6, 'Minimal Rp15 jt']];
const SYARAT_OPTS = [['nostr', 'Tanpa STR', 'Sembunyikan formasi yang mewajibkan STR (tenaga kesehatan).'], ['notoefl', 'Tanpa TOEFL/IELTS', 'Sembunyikan formasi yang mewajibkan sertifikat bahasa Inggris.'], ['lokasipasti', 'Lokasi pasti', 'Hanya formasi yang provinsinya terbaca jelas dari nama unit kerja.']];
const SELEKSI_OPTS = [
  ['nofisik', 'Tanpa tes fisik', 'Tidak ada tes kesamaptaan atau kesegaran jasmani.', 'fisik'],
  ['nopsiko', 'Tanpa psikotes', 'Tidak ada psikotes atau tes kepribadian terpisah.', 'psikotes'],
  ['nowawancara', 'Tanpa wawancara', 'Tidak ada tahap wawancara.', 'wawancara'],
  ['nobahasa', 'Tanpa tes bahasa asing', 'Tidak ada tes bahasa Inggris atau bahasa asing lain.', 'bahasa'],
  ['nopraktik', 'Tanpa praktik kerja', 'Tidak ada tes praktik, misalnya praktik mengajar.', 'praktik'],
];
const FLAG_OPTS = { syarat: SYARAT_OPTS, seleksi: SELEKSI_OPTS };

function propCount(key) {
  const f = state.f;
  if (key === 'seleksi') return f.bentuk.size + SELEKSI_OPTS.reduce((s, [k]) => s + f[k], 0);
  if (f[key] instanceof Set) return f[key].size;
  if (FLAG_OPTS[key]) return FLAG_OPTS[key].reduce((s, [k]) => s + f[k], 0);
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
  ($('#fm-search') || $('#fm-usia') || $('.fm-prop[aria-selected="true"]'))?.focus();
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
    head = `<div class="fm-head">${icon('i-search')}<input type="text" id="fm-search" placeholder="Cari ${p.label.toLowerCase()}" aria-label="Cari ${p.label.toLowerCase()}"><button type="button" class="link" data-act="clear-prop">Kosongkan</button></div>`;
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
    const badge = $('.n', b);
    if (!n) badge?.remove();
    else (badge || b.appendChild(Object.assign(document.createElement('span'), { className: 'n' }))).textContent = n;
  }
  const foot = $('[data-act="done"]', $('#fm-values'));
  if (foot) foot.textContent = `Lihat ${nf.format(state.results.length)} formasi`;
  const opt = (type, name, value, checked, label, n, hint = '', pre = '') =>
    `<label class="opt ${n || checked ? '' : 'zero'}"><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span class="box">${icon('i-check')}</span>${pre}<span class="lbl">${esc(label)}${hint ? `<br><span class="muted">${esc(hint)}</span>` : ''}</span>${n == null ? '' : `<span class="n">${nf.format(n)}</span>`}</label>`;

  if (p.type === 'multi') {
    const key = p.key;
    const counts = new Map();
    for (const x of state.items) if (passes(x, f, key)) counts.set(x[key], (counts.get(x[key]) || 0) + 1);
    if (key === 'kabkota') counts.delete('');
    for (const v of f[key]) if (!counts.has(v)) counts.set(v, 0);
    let entries = [...counts.entries()];
    if (key === 'pulau') {
      const order = [...PULAU.map(([n]) => n), TIDAK_TAHU];
      entries.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
    } else {
      entries.sort((a, b) => (a[0] === TIDAK_TAHU) - (b[0] === TIDAK_TAHU) || b[1] - a[1] || a[0].localeCompare(b[0], 'id'));
    }
    const label = (v) => (key === 'jenis' ? jenisLabel(v) : key === 'instansi' ? `${instSingkat(v)}${instSingkat(v) !== v ? ` · ${v}` : ''}` : v);
    const q = ($('#fm-search')?.value || '').trim().toLowerCase();
    if (q) entries = entries.filter(([v]) => label(v).toLowerCase().includes(q));
    const pre = (v) => (key === 'pulau' ? `<span class="dot" style="--c:${PULAU_COLOR[v] || '#9ca3af'}"></span>` : '');
    if (key === 'kabkota') {
      // kelompokkan per provinsi supaya mudah dipindai
      const groups = new Map();
      for (const e of entries) {
        const prov = state.kabProv.get(e[0]) || TIDAK_TAHU;
        if (!groups.has(prov)) groups.set(prov, []);
        groups.get(prov).push(e);
      }
      const total = (prov) => groups.get(prov).reduce((s, e) => s + e[1], 0);
      const provOrder = [...groups.keys()].sort((a, b) => total(b) - total(a));
      list.innerHTML = '<p class="fm-hint">Kab/kota hanya terbaca bila disebut di nama unit kerja. Formasi di kantor provinsi atau pusat tidak punya kab/kota.</p>'
        + (provOrder.map((prov) => `<p class="fm-group">${esc(prov)}</p>` + groups.get(prov).map(([v, n]) => opt('checkbox', key, v, f[key].has(v), v, n)).join('')).join('')
        || '<p class="fm-hint">Tidak ditemukan.</p>');
    } else {
      list.innerHTML = entries.map(([v, n]) => opt('checkbox', key, v, f[key].has(v), label(v), n, '', pre(v))).join('') || '<p class="fm-hint">Tidak ditemukan.</p>';
    }
  } else if (p.type === 'gaji') {
    list.innerHTML = GAJI_OPTS.map(([v, label]) => {
      const n = state.items.reduce((s, x) => s + (passes(x, f, 'gaji') && (!v || (x.gajiMax || 0) >= v)), 0);
      return opt('radio', 'gaji', v, f.gaji === v, label, n);
    }).join('') + '<p class="fm-hint">Memakai batas atas rentang penghasilan versi instansi.</p>';
  } else if (p.type === 'seleksi') {
    const counts = new Map();
    for (const x of state.items) if (passes(x, f, 'bentuk')) counts.set(x.bentuk, (counts.get(x.bentuk) || 0) + 1);
    const flagN = (k) => { const g = { ...f, [k]: true }; return state.items.reduce((s, x) => s + passes(x, g), 0); };
    list.innerHTML = '<p class="fm-hint">SKD semua formasi memakai CAT BKN. Yang berbeda antarinstansi adalah bentuk SKB.</p>'
      + '<p class="fm-group">Bentuk SKB</p>'
      + BENTUK.map(([v, label, hint]) => opt('checkbox', 'bentuk', v, f.bentuk.has(v), label, counts.get(v) || 0, hint)).join('')
      + '<p class="fm-group">Tanpa tahap tertentu</p>'
      + SELEKSI_OPTS.map(([k, label, hint]) => opt('checkbox', k, '1', f[k], label, flagN(k), hint)).join('')
      + '<p class="fm-hint">Filter "tanpa" tidak menyertakan formasi yang rincian SKB-nya belum diumumkan.</p>';
  } else if (p.type === 'flags') {
    list.innerHTML = FLAG_OPTS[p.key].map(([k, label, hint]) => {
      const g = { ...f, [k]: true };
      const n = state.items.reduce((s, x) => s + passes(x, g), 0);
      return opt('checkbox', k, '1', f[k], label, n, hint);
    }).join('');
  } else list.innerHTML = '';
}

// ---------- kartu ----------
function renderList() {
  const list = $('#list');
  state.peekIds = new Set();
  const rows = state.results.slice(0, state.shown);
  if (!rows.length) {
    list.innerHTML = state.view === 'shortlist'
      ? (state.shortlist.size
        ? `<div class="empty"><h2>Tidak ada formasi tersimpan yang cocok</h2><p>Pencarian di halaman ini hanya mencari di antara formasi yang sudah kamu simpan. Coba kata kunci lain atau hapus pencarian.</p><button type="button" class="btn btn-ghost" data-act="reset-saved">Hapus pencarian</button></div>`
        : `<div class="empty"><h2>Belum ada formasi yang disimpan</h2><p>Tekan tombol "Simpan" di kanan atas kartu formasi. Formasi yang kamu simpan akan muncul di sini untuk dibandingkan dan bisa diunduh sebagai CSV.</p><button type="button" class="btn btn-primary" data-act="view-hasil">Cari formasi</button></div>`)
      : `<div class="empty"><h2>Tidak ada formasi yang cocok</h2><p>Coba tulis jurusan lebih pendek, misalnya "teknologi pendidikan" tanpa jenjang, atau hapus sebagian filter. Nama jurusan di ijazah bisa berbeda dengan di portal.</p><button type="button" class="btn btn-ghost" data-act="reset">Hapus semua filter</button></div>`;
  } else {
    list.innerHTML = rows.map(cardHtml).join('');
  }
  const more = $('#btn-more');
  const left = state.results.length - state.shown;
  more.hidden = left <= 0;
  more.textContent = `Tampilkan ${nf.format(Math.min(PAGE, left))} lagi (${nf.format(left)} tersisa)`;
}

const siapCount = (x) => x.syarat.reduce((s, y) => s + state.siap.has(y.nama), 0);

function avatarHtml(instansi) {
  const logo = state.logos[instansi];
  const kode = esc(instKode(instansi));
  if (!logo) return `<span class="avatar" style="--h:${instHue(instansi)}" aria-hidden="true"><span>${kode}</span></span>`;
  return `<span class="avatar has-logo" style="--h:${instHue(instansi)}" aria-hidden="true"><img src="logo/${esc(logo.file)}" alt="" loading="lazy" onerror="this.parentNode.classList.remove('has-logo');this.remove()"><span>${kode}</span></span>`;
}

function katChips(x, max = 3) {
  if (!x.aturan) return '<span class="sub est">Rincian belum diumumkan</span>';
  if (x.fullcat) return `<span class="kats"><span class="kat" style="--kc:var(--k-cat)">${icon('i-monitor')}Full CAT</span></span>`;
  const shown = x.kats.slice(0, max);
  const rest = x.kats.length - shown.length;
  return `<span class="kats">${shown.map((k) => `<span class="kat" style="--kc:var(--k-${k})">${icon(KAT[k][1])}${KAT[k][0]}</span>`).join('')}${rest > 0 ? `<span class="kat more" title="${x.kats.slice(max).map((k) => KAT[k][0]).join(', ')}">+${rest}</span>` : ''}</span>`;
}

function syaratStat(x) {
  const n = x.syarat.length;
  const done = siapCount(x);
  const sub = x.toefl ? 'Wajib TOEFL/IELTS' : x.str ? 'Wajib STR' : n ? 'Lihat daftar' : 'Tidak dicantumkan';
  return `<span class="lbl">Syarat dokumen</span><b>${n ? `${nf.format(n)} dokumen` : '–'}</b><span class="sub ${done && done === n ? 'syarat-done' : ''}">${done ? `${done} dari ${n} siap` : sub}</span>`;
}

function cardHtml(x) {
  const open = state.open.has(x.id);
  const saved = state.shortlist.has(x.id);
  const tags = [];
  if (KHUSUS[x.jenis]) tags.push(`<span class="tag blue">${KHUSUS[x.jenis]}</span>`);
  if (x.str) tags.push('<span class="tag warn">STR</span>');
  if (x.toefl) tags.push('<span class="tag warn">TOEFL/IELTS</span>');
  if (x.usiaMax && x.usiaMax !== 35) tags.push(`<span class="tag">Maks ${x.usiaMax} th</span>`);
  const unit = x.unit && x.unit.toLowerCase() !== x.instansi.toLowerCase() ? x.unit : x.instansi;
  const lokSub = x.kabkota
    ? esc(x.kabkota)
    : x.yakin === 'tebakan' ? 'perkiraan, kantor pusat' : x.yakin === 'tidak' ? 'cek alamat di portal' : 'kab/kota tidak disebut';
  const pulau = x.pulau !== TIDAK_TAHU ? `<span class="pulau"><i style="--c:${PULAU_COLOR[x.pulau]}"></i>${x.pulau}</span>` : '';
  const scale = 25e6;
  const gajiBar = x.gajiMax ? `<span class="range" aria-hidden="true"><i style="left:${Math.min(100, ((x.gajiMin || 0) / scale) * 100)}%;width:${Math.max(4, Math.min(100, ((x.gajiMax - (x.gajiMin || 0)) / scale) * 100))}%"></i></span>` : '';
  return `<article class="card ${open ? 'open' : ''} ${state.peekIds.has(x.id) ? 'peek' : ''}" role="listitem" data-id="${esc(x.id)}">
    <div class="c-head">
      ${avatarHtml(x.instansi)}
      <div class="c-title">
        <button type="button" class="c-jab" aria-expanded="${open}" aria-controls="d-${esc(x.id)}">${esc(x.jabatan)}</button>${tags.length ? `<span class="c-tags">${tags.join('')}</span>` : ''}
        <div class="c-org"><span class="ichip" style="--h:${instHue(x.instansi)}" title="${esc(x.instansi)}">${esc(instSingkat(x.instansi))}</span><span class="unit">${esc(unit)}</span></div>
      </div>
      <span class="c-chev" aria-hidden="true">${icon('i-chev-down')}</span>
      <button type="button" class="save" data-act="save" aria-pressed="${saved}" title="${saved ? 'Klik untuk menghapus dari daftar simpanan' : 'Simpan formasi ini untuk dibandingkan nanti di menu Formasi disimpan'}">${icon(saved ? 'i-bookmark-fill' : 'i-bookmark')}<span class="t">${saved ? 'Tersimpan' : 'Simpan'}</span></button>
    </div>
    <div class="c-reveal"><div class="c-reveal-in">
    <div class="c-stats">
      <div class="stat s-lok"><span class="ic g-lokasi">${icon('i-map')}</span><div class="body"><span class="lbl">Lokasi</span><b class="${x.yakin === 'tidak' ? 'muted' : ''}">${esc(x.provinsi)}</b><span class="sub ${x.kabkota ? '' : 'est'}">${lokSub}${pulau ? ` · ${pulau}` : ''}</span></div></div>
      <div class="stat s-keb"><span class="ic g-orang">${icon('i-users')}</span><div class="body"><span class="lbl">Kebutuhan</span><b>${nf.format(x.kebutuhan)} orang</b><span class="sub">${esc(jenisLabel(x.jenis))}</span></div></div>
      <div class="stat s-gaji"><span class="ic g-uang">${icon('i-wallet')}</span><div class="body"><span class="lbl">Penghasilan/bln</span><b>${x.gajiMax ? `Rp${juta(x.gajiMin) ?? '?'}–${juta(x.gajiMax)} jt` : '<span class="muted">Tidak dicantumkan</span>'}</b>${gajiBar}</div></div>
      <div class="stat s-sel"><span class="ic g-seleksi">${icon('i-clipboard')}</span><div class="body"><span class="lbl">Metode seleksi</span>${katChips(x)}</div></div>
      <div class="stat s-syarat"><span class="ic g-syarat">${icon('i-doc')}</span><div class="body">${syaratStat(x)}</div></div>
    </div>
    <p class="c-hint">${icon(open ? 'i-x' : 'i-pointer')}${open ? '<span>Klik di sini untuk menutup detail</span>' : '<span><span class="t-mouse">Klik</span><span class="t-touch">Ketuk</span> untuk melihat syarat lengkap, metode seleksi, dan detail formasi</span>'}</p>
    </div></div>
    ${open ? detailHtml(x) : ''}
  </article>`;
}

function seleksiHtml(x) {
  const s = state.seleksi[x.instansi];
  const a = x.aturan;
  const src = s?.sumber || {};
  const status = src.status === 'resmi' ? '<span class="tag blue">Dari dokumen resmi</span>' : src.status === 'ringkasan' ? '<span class="tag">Ringkasan, cek dokumen resmi</span>' : '';
  const sumber = src.nomor || src.url
    ? `<p class="sel-src">${status} Sumber: pengumuman ${esc(instSingkat(x.instansi))}${src.nomor ? ` nomor ${esc(src.nomor)}` : ''}${src.url ? ` · <a href="${esc(src.url)}" target="_blank" rel="noopener">buka dokumen</a>` : ''}</p>` : '';
  if (!a) {
    return `<p class="jobdesc">Rincian SKB untuk instansi ini belum diumumkan atau belum kami temukan. SKD tetap memakai CAT BKN.${s?.catatan ? ` ${esc(s.catatan)}` : ''}</p>${sumber}`;
  }
  const total = a.tes.reduce((t, [, w]) => t + w, 0) || 100;
  const bar = a.tes.map(([nama, w, k]) => `<i style="--kc:var(--k-${k});width:${(w / total) * 100}%" title="${esc(nama)}: ${w}%"></i>`).join('');
  const legend = a.tes.map(([nama, w, k]) => `<li><span class="sw" style="--kc:var(--k-${k})"></span>${esc(nama)}<span class="pct">${w}%</span></li>`).join('');
  const chip = ([nama, k]) => `<span class="kat" style="--kc:var(--k-${k})">${icon(KAT[k][1])}${esc(nama)}</span>`;
  return `<p class="sel-rule">SKD memakai CAT BKN. Bentuk SKB: <b>${esc(x.bentuk)}</b>. Komposisi nilai SKB:</p>
    <div class="sel-bar" role="img" aria-label="Komposisi nilai SKB">${bar}</div>
    <ul class="sel-legend">${legend}</ul>
    ${a.gugur?.length ? `<div class="sel-sub">Menggugurkan bila tidak lulus: ${a.gugur.map(chip).join('')}</div>` : ''}
    ${a.tambahan?.length ? `<div class="sel-sub">Tes tambahan tanpa bobot: ${a.tambahan.map(chip).join('')}</div>` : ''}
    <p class="sel-src">Kelompok jabatan: ${esc(a.untuk)}${s?.catatan ? `. ${esc(s.catatan)}` : ''}</p>
    ${sumber}`;
}

function detailHtml(x) {
  const js = state.view === 'shortlist' ? state.jurSetSaved : state.jurSet;
  const hit = (i) => !!js?.has(i);
  const jur = [...x.jur].sort((a, b) => hit(b) - hit(a));
  const showAll = state.open.has(`${x.id}:jur`);
  const jurShown = showAll ? jur : jur.slice(0, 24);
  const n = x.syarat.length;
  const done = siapCount(x);
  const syarat = n
    ? `<div class="progress" aria-hidden="true"><i style="--p:${Math.round((done / n) * 100)}%"></i></div>
       <div class="checklist">${x.syarat.map((s, i) => `<label class="opt"><input type="checkbox" data-syarat="${i}" ${state.siap.has(s.nama) ? 'checked' : ''}><span class="box">${icon('i-check')}</span><span class="lbl"><span class="req ${s.wajib ? '' : 'opsional'}">${s.wajib ? 'Wajib' : 'Opsional'}</span>${esc(s.nama)}</span></label>`).join('')}</div>
       <p class="d-note">Centang dokumen yang sudah siap. Tanda ini tersimpan di browser dan ikut tercentang di formasi lain yang meminta dokumen sama.</p>`
    : '<p class="jobdesc">Portal tidak mencantumkan syarat dokumen khusus. Tetap cek pengumuman resmi instansi.</p>';
  const unitFull = x.lokasiParts.filter((p) => p.toLowerCase() !== x.instansi.toLowerCase()).join(' › ');
  const lokasiNote = x.yakin === 'ya' ? '' : x.yakin === 'tebakan' ? ' <span class="muted">(perkiraan)</span>' : '';
  const saved = state.shortlist.has(x.id);
  return `<div class="detail" id="d-${esc(x.id)}">
    <div>
      <section class="d-block">
        <h3 class="d-h"><span class="ic sm g-syarat">${icon('i-doc')}</span>Persyaratan dokumen <span class="prog" data-prog>${n ? `${done} dari ${n} siap` : ''}</span></h3>
        ${syarat}
      </section>
      <section class="d-block">
        <h3 class="d-h"><span class="ic sm g-formasi">${icon('i-list')}</span>Tugas jabatan</h3>
        <p class="jobdesc">${esc(x.jobdesc) || '–'}</p>
      </section>
    </div>
    <div>
      <section class="d-block">
        <h3 class="d-h"><span class="ic sm g-seleksi">${icon('i-clipboard')}</span>Metode seleksi</h3>
        ${seleksiHtml(x)}
      </section>
      <section class="d-block">
        <h3 class="d-h"><span class="ic sm g-instansi">${icon('i-building')}</span>Detail formasi</h3>
        <dl class="props">
          <dt>Instansi</dt><dd>${esc(x.instansi)}</dd>
          <dt>Unit kerja</dt><dd>${esc(unitFull || x.instansi)}</dd>
          <dt>Lokasi</dt><dd>${x.kabkota ? `${esc(x.kabkota)}, ` : ''}${esc(x.provinsi)}${lokasiNote}${x.pulau !== TIDAK_TAHU ? ` <span class="muted">(${x.pulau})</span>` : ''}</dd>
          <dt>Jenis formasi</dt><dd>${esc(jenisLabel(x.jenis))}</dd>
          <dt>Batas usia</dt><dd>${x.usiaMin ?? '–'} sampai ${x.usiaMax ?? '–'} tahun</dd>
          <dt>Penghasilan</dt><dd>${x.gajiMax ? `${rupiah(x.gajiMin)} sampai ${rupiah(x.gajiMax)}` : '–'}</dd>
          <dt>STR</dt><dd>${x.str ? 'Dibutuhkan' : 'Tidak dibutuhkan'}</dd>
        </dl>
      </section>
      <section class="d-block">
        <h3 class="d-h"><span class="ic sm g-orang">${icon('i-award')}</span>Jurusan yang diterima <span class="prog">${nf.format(x.jur.length)}</span></h3>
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

function rerenderCard(id, focusSel) {
  const old = $(`.card[data-id="${CSS.escape(id)}"]`);
  if (!old) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = cardHtml(state.byId.get(id));
  const card = tmp.firstElementChild;
  old.replaceWith(card);
  if (focusSel) $(focusSel, card)?.focus({ preventScroll: true });
}

// ---------- combobox jurusan ----------
const combo = { active: -1, options: [] };
const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Di halaman Formasi disimpan, saran jurusan hanya dari formasi yang disimpan.
function jurCounts() {
  if (state.view !== 'shortlist') return state.jurusanCount;
  const c = new Array(state.jurusan.length).fill(0);
  for (const id of state.shortlist) for (const j of state.byId.get(id)?.jur || []) c[j]++;
  return c;
}

function renderCombo() {
  const input = $('#f-jurusan');
  const list = $('#jurusan-list');
  const toks = tokens(input.value);
  $('#jurusan-clear').hidden = !input.value;
  if (!toks.length || document.activeElement !== input) return closeCombo();
  const counts = jurCounts();
  const opts = [];
  state.jurNorm.forEach((j, i) => { if (counts[i] && toks.every((t) => j.includes(t))) opts.push(i); });
  const exact = norm(input.value);
  if (opts.length === 1 && state.jurNorm[opts[0]] === exact) return closeCombo();
  // Urutan: frasa utuh, lalu kata kunci berurutan, lalu nama yang diawali kata pertama, lalu yang paling banyak formasinya.
  const ordered = new RegExp(toks.map(reEsc).join('.*'));
  const lead = new RegExp(`^(?:[SD]-\\S+ )?${reEsc(toks[0])}`);
  const score = (i) => { const j = state.jurNorm[i]; return (j.includes(exact) ? 4 : 0) + (ordered.test(j) ? 2 : 0) + (lead.test(j) ? 1 : 0); };
  opts.sort((a, b) => score(b) - score(a) || counts[b] - counts[a]);
  combo.options = opts.slice(0, 10);
  combo.active = -1;
  const re = new RegExp(`(${toks.map(reEsc).join('|')})`, 'gi');
  list.innerHTML = combo.options.length
    ? combo.options.map((i, k) => `<li role="option" id="opt-${k}" data-i="${i}" aria-selected="false"><span>${esc(jurCase(state.jurusan[i])).replace(re, '<mark>$1</mark>')}</span><span class="n">${nf.format(counts[i])} formasi</span></li>`).join('')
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
  sf().jurusan = jurCase(state.jurusan[i]);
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

// ---------- hover kartu (perangkat dengan mouse) ----------
// Info kartu turun saat kursor diarahkan dan mendorong kartu di bawahnya. Bila kartu yang menutup
// berada di atas kartu baru, scroll dikoreksi supaya kartu di bawah kursor tidak ikut bergeser.
const peekMQ = window.matchMedia('(hover: hover) and (min-width: 861px)');
const peek = { timer: 0, pending: undefined, lastScroll: 0, pressing: false };
const cardEl = (id) => (id ? $(`.card[data-id="${CSS.escape(id)}"]`) : null);

function setPeek(id) {
  const next = cardEl(id);
  const others = [...state.peekIds].filter((x) => x !== id).map(cardEl).filter(Boolean);
  if (!next) {
    for (const c of others) c.classList.remove('peek');
    state.peekIds = new Set();
    return;
  }
  const keep = new Set([id]);
  const above = others.filter((c) => c.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING);
  for (const c of others) if (!above.includes(c)) c.classList.remove('peek');
  if (above.length) {
    // Tutup kartu di atasnya tanpa animasi, lalu geser scroll sebesar tinggi yang hilang.
    // Bila halaman sudah di paling atas sehingga scroll tidak bisa dikoreksi, kartu itu dibiarkan terbuka.
    const before = next.getBoundingClientRect().top;
    for (const c of above) { c.classList.add('snap'); c.classList.remove('peek'); }
    const delta = before - next.getBoundingClientRect().top;
    if (delta > 0.5 && window.scrollY + 0.5 < delta) {
      for (const c of above) { c.classList.add('peek'); keep.add(c.dataset.id); }
    } else if (delta > 0.5) {
      window.scrollBy(0, -delta);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => above.forEach((c) => c.classList.remove('snap'))));
  }
  state.peekIds = keep;
  next.classList.add('peek');
}

function schedulePeek(id, ms) {
  const settled = id ? state.peekIds.has(id) && state.peekIds.size === 1 : !state.peekIds.size;
  if (settled) { clearTimeout(peek.timer); peek.pending = undefined; return; }
  if (id === peek.pending) return;
  peek.pending = id;
  clearTimeout(peek.timer);
  peek.timer = setTimeout(() => { peek.pending = undefined; setPeek(id); }, ms);
}

// ---------- pilihan instansi di kolom pencarian ----------
function miniAvatar(instansi) {
  const logo = state.logos[instansi];
  const kode = esc(instKode(instansi));
  if (!logo) return `<span class="mini" style="--h:${instHue(instansi)}"><span>${kode}</span></span>`;
  return `<span class="mini has-logo" style="--h:${instHue(instansi)}"><img src="logo/${esc(logo.file)}" alt="" loading="lazy" onerror="this.parentNode.classList.remove('has-logo');this.remove()"><span>${kode}</span></span>`;
}

function renderInstBtn() {
  const sel = [...sf().instansi];
  let inner;
  if (sel.length === 1) inner = `${miniAvatar(sel[0])}<span class="lbl">${esc(instSingkat(sel[0]))}</span>`;
  else inner = `<span class="mini all">${icon('i-building')}</span><span class="lbl">${sel.length ? `${sel.length} instansi` : 'Semua instansi'}</span>`;
  $('#inst-btn').innerHTML = `${inner}${icon('i-chev-down')}`;
  $('#inst-btn').title = sel.length ? sel.join(', ') : 'Pilih kementerian atau lembaga';
}

function renderInstList() {
  const f = curF();
  const chosen = sf().instansi;
  const counts = new Map();
  if (state.view === 'shortlist') {
    const sq = tokens(state.fs.q);
    for (const id of state.shortlist) { const x = state.byId.get(id); if (x && passesSaved(x, sq, 'instansi')) counts.set(x.instansi, (counts.get(x.instansi) || 0) + 1); }
  } else {
    for (const x of state.items) if (passes(x, f, 'instansi')) counts.set(x.instansi, (counts.get(x.instansi) || 0) + 1);
  }
  for (const v of chosen) if (!counts.has(v)) counts.set(v, 0);
  const q = ($('#inst-search').value || '').trim().toLowerCase();
  const rows = [...counts.entries()]
    .filter(([v]) => !q || `${instSingkat(v)} ${v}`.toLowerCase().includes(q))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id'));
  $('#inst-list').innerHTML = rows.map(([v, n]) => `<label class="opt ${n || chosen.has(v) ? '' : 'zero'}"><input type="checkbox" name="instansi" value="${esc(v)}" ${chosen.has(v) ? 'checked' : ''}><span class="box">${icon('i-check')}</span>${miniAvatar(v)}<span class="lbl"><b>${esc(instSingkat(v))}</b>${instSingkat(v) !== v ? `<small>${esc(v)}</small>` : ''}</span><span class="n">${nf.format(n)}</span></label>`).join('')
    || '<p class="fm-hint">Instansi tidak ditemukan.</p>';
}

function openInst() {
  closeMenu(false);
  $('#inst-menu').hidden = false;
  $('#inst-btn').setAttribute('aria-expanded', 'true');
  $('#inst-search').value = '';
  renderInstList();
  $('#inst-search').focus();
}
function closeInst(focusBtn = true) {
  if ($('#inst-menu').hidden) return;
  $('#inst-menu').hidden = true;
  $('#inst-btn').setAttribute('aria-expanded', 'false');
  if (focusBtn) $('#inst-btn').focus();
}

// ---------- URL ----------
const SEP = '~';
const FLAGS = [...SYARAT_FLAGS, ...SELEKSI_FLAGS];
function syncUrl() {
  const f = state.f;
  const p = new URLSearchParams();
  if (f.jurusan) p.set('jurusan', f.jurusan);
  if (f.q) p.set('q', f.q);
  for (const k of MULTI) if (f[k].size) p.set(k, [...f[k]].join(SEP));
  if (f.gaji) p.set('gaji', f.gaji);
  if (f.usia) p.set('usia', f.usia);
  for (const k of FLAGS) if (f[k]) p.set(k, '1');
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
  for (const k of MULTI) if (p.get(k)) f[k] = new Set(p.get(k).split(SEP));
  f.gaji = Number(p.get('gaji')) || 0;
  f.usia = Number(p.get('usia')) || 0;
  for (const k of FLAGS) f[k] = p.get(k) === '1';
  if (p.get('fullcat') === '1') f.bentuk.add('Full CAT');
  if (SORTS[p.get('urut')]) f.sort = p.get('urut');
  state.f = f;
  if (p.get('buka')) state.open.add(p.get('buka'));
  if (p.get('lihat') === 'simpanan') state.view = 'shortlist';
}

function writeControls() {
  const s = sf();
  $('#f-jurusan').value = jurCase(s.jurusan);
  $('#f-jurusan').placeholder = HERO[state.view][2];
  $('#jurusan-clear').hidden = !s.jurusan;
  $('#f-q').value = s.q;
  $('#f-sort').value = state.f.sort;
}

// ---------- CSV, toast, tema ----------
function exportCsv() {
  if (!state.results.length) return toast('Tidak ada formasi untuk diunduh.');
  const head = ['Instansi', 'Jabatan', 'Jenis formasi', 'Unit kerja', 'Pulau', 'Provinsi', 'Kabupaten/kota', 'Kebutuhan', 'Penghasilan min', 'Penghasilan max', 'Usia min', 'Usia max', 'Butuh STR', 'Bentuk SKB', 'Komposisi SKB', 'Syarat wajib', 'Jurusan', 'ID formasi'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = state.results.map((x) => [x.instansi, x.jabatan, jenisLabel(x.jenis), x.lokasi, x.pulau,
    x.provinsi + (x.yakin === 'tebakan' ? ' (perkiraan)' : ''), x.kabkota, x.kebutuhan, x.gajiMin, x.gajiMax, x.usiaMin, x.usiaMax,
    x.str ? 'Ya' : 'Tidak', x.bentuk, x.aturan ? x.aturan.tes.map(([n, w]) => `${n} ${w}%`).join(' ; ') : 'Belum diumumkan',
    x.syarat.filter((s) => s.wajib).map((s) => s.nama).join(' ; '),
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

function setTema(t) {
  if (t) document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  try { if (t) localStorage.setItem(TEMA_KEY, t); else localStorage.removeItem(TEMA_KEY); } catch { /* abaikan */ }
  for (const b of $$('.theme button')) b.setAttribute('aria-pressed', b.dataset.tema === (t || ''));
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
  rerenderCard(id, '.save');
}

function bind() {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $('#kbd-hint').textContent = mac ? '⌘K' : 'Ctrl K';
  setTema(document.documentElement.dataset.theme || '');
  $('.theme').addEventListener('click', (e) => { const b = e.target.closest('[data-tema]'); if (b) setTema(b.dataset.tema); });

  // pencarian
  const jur = $('#f-jurusan');
  const applyJur = debounce(() => { sf().jurusan = jur.value.trim(); apply(); }, 220);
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
  $('#jurusan-clear').addEventListener('click', () => { jur.value = ''; sf().jurusan = ''; $('#jurusan-clear').hidden = true; jur.focus(); apply(); });
  $('#search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    closeCombo();
    sf().jurusan = jur.value.trim();
    sf().q = $('#f-q').value.trim();
    apply();
  });
  $('#f-q').addEventListener('input', debounce((e) => { sf().q = e.target.value.trim(); apply(); }, 220));

  const focusSearch = () => { setNav(false); jur.focus(); jur.select(); };
  $('#open-search').addEventListener('click', focusSearch);
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); focusSearch(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); focusSearch(); }
    else if (e.key === 'Escape') {
      if (!$('#inst-menu').hidden) closeInst();
      else if (!$('#filter-menu').hidden) closeMenu();
      else if ($('#sidebar').classList.contains('open')) setNav(false);
    }
  });

  // sidebar
  $('#sidebar').addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]');
    const p = e.target.closest('[data-preset]');
    const pl = e.target.closest('[data-pulau]');
    const f = state.f;
    if (v) { state.view = v.dataset.view; state.open.clear(); closeInst(false); setNav(false); writeControls(); apply(); window.scrollTo({ top: 0 }); return; }
    if (pl) {
      const name = pl.dataset.pulau;
      if (state.view === 'hasil' && f.pulau.has(name)) f.pulau.delete(name); else f.pulau.add(name);
    } else if (p) {
      const key = p.dataset.preset;
      const on = state.view === 'hasil' && presetOn(key);
      if (key === 'gaji8') f.gaji = on ? 0 : 8e6;
      else if (key === 'fullcat') { f.bentuk.clear(); if (!on) f.bentuk.add('Full CAT'); }
      else f[key] = !on;
    } else return;
    if (state.view !== 'hasil') { state.view = 'hasil'; writeControls(); }
    setNav(false);
    apply();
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
  $('#btn-filter').addEventListener('click', (e) => { e.stopPropagation(); if ($('#filter-menu').hidden) openMenu(); else closeMenu(); });
  document.addEventListener('mousedown', (e) => {
    if (!$('#filter-menu').hidden && !e.target.closest('#filter-menu, #btn-filter, #applied')) closeMenu(false);
  });
  const menu = $('#filter-menu');
  menu.addEventListener('click', (e) => {
    const prop = e.target.closest('[data-prop]');
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (prop) { state.menuProp = prop.dataset.prop; renderMenu(); ($('#fm-search') || $('#fm-usia'))?.focus(); }
    else if (act === 'clear-prop') { state.f[state.menuProp].clear(); apply(); }
    else if (act === 'done') closeMenu();
  });
  menu.addEventListener('input', (e) => { if (e.target.id === 'fm-search') renderMenuList(); });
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
    if (f[t.name] instanceof Set) { if (t.checked) f[t.name].add(t.value); else f[t.name].delete(t.value); }
    else if (t.name === 'gaji') f.gaji = Number(t.value) || 0;
    else if (FLAGS.includes(t.name)) f[t.name] = t.checked;
    else return;
    apply();
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'fm-usia') { e.preventDefault(); closeMenu(); }
  });

  // keterangan portal informasi
  const about = $('#about-pop');
  const setAbout = (open) => { about.hidden = !open; $('#about-btn').setAttribute('aria-expanded', open); };
  $('#about-btn').addEventListener('click', () => setAbout(about.hidden));
  document.addEventListener('mousedown', (e) => { if (!about.hidden && !e.target.closest('.about-anchor')) setAbout(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !about.hidden) setAbout(false); });

  // pilihan instansi
  $('#inst-btn').addEventListener('click', () => { if ($('#inst-menu').hidden) openInst(); else closeInst(); });
  $('#inst-search').addEventListener('input', renderInstList);
  $('#inst-search').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); closeInst(); } });
  $('#inst-menu').addEventListener('change', (e) => {
    const t = e.target;
    if (t.name !== 'instansi') return;
    if (t.checked) sf().instansi.add(t.value); else sf().instansi.delete(t.value);
    apply();
  });
  $('#inst-menu').addEventListener('click', (e) => {
    const act = e.target.closest('[data-inst]')?.dataset.inst;
    if (act === 'clear') { sf().instansi.clear(); apply(); }
    else if (act === 'done') closeInst();
  });
  document.addEventListener('mousedown', (e) => {
    if (!$('#inst-menu').hidden && !e.target.closest('.inst-anchor')) closeInst(false);
  });

  // daftar
  $('#f-sort').addEventListener('change', (e) => { state.f.sort = e.target.value; apply(); });
  $('#btn-csv').addEventListener('click', exportCsv);
  $('#btn-more').addEventListener('click', () => { state.shown += PAGE; renderList(); renderChrome(curF()); });

  const list = $('#list');
  window.addEventListener('scroll', () => { peek.lastScroll = performance.now(); }, { passive: true });
  list.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !peekMQ.matches || peek.pressing) return;
    // abaikan gerakan semu saat halaman sedang di-scroll supaya kartu tidak membuka sendiri
    if (performance.now() - peek.lastScroll < 150) return;
    const id = e.target.closest('.card')?.dataset.id || null;
    schedulePeek(id, id ? 90 : 220);
  });
  list.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') schedulePeek(null, 220); });
  // Saat tombol mouse ditekan, jangan ubah susunan kartu supaya klik tidak meleset.
  list.addEventListener('pointerdown', () => { peek.pressing = true; clearTimeout(peek.timer); peek.pending = undefined; });
  window.addEventListener('pointerup', () => { peek.pressing = false; });
  // Fokus dari keyboard (Tab) ikut membuka info kartu.
  list.addEventListener('focusin', (e) => {
    const card = e.target.closest('.card');
    if (!card || !peekMQ.matches || !e.target.matches(':focus-visible')) return;
    clearTimeout(peek.timer); peek.pending = undefined; setPeek(card.dataset.id);
  });
  list.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'reset') return reset();
    if (act === 'view-hasil') { state.view = 'hasil'; writeControls(); window.scrollTo({ top: 0 }); return apply(); }
    if (act === 'reset-saved') { state.fs = emptySaved(); writeControls(); return apply(); }
    const card = e.target.closest('.card');
    if (!card) return;
    const id = card.dataset.id;
    const x = state.byId.get(id);
    if (act === 'save') return toggleSave(id);
    if (act === 'copy') {
      const url = `${location.origin}${location.pathname}#buka=${encodeURIComponent(id)}&q=${encodeURIComponent(x.jabatan)}`;
      try { await navigator.clipboard.writeText(url); toast('Tautan formasi disalin.'); } catch { prompt('Salin tautan ini:', url); }
      return;
    }
    if (act === 'jur') { state.open.add(`${id}:jur`); return rerenderCard(id); }
    if (e.target.closest('.detail, a')) return;
    if (!e.target.closest('.c-head, .c-reveal')) return;
    if (state.open.has(id)) state.open.delete(id); else state.open.add(id);
    rerenderCard(id, e.detail === 0 ? '.c-jab' : null);
    syncUrl();
  });
  list.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.matches('[data-syarat]')) return;
    const card = t.closest('.card');
    const x = state.byId.get(card.dataset.id);
    const nama = x.syarat[Number(t.dataset.syarat)].nama;
    if (t.checked) state.siap.add(nama); else state.siap.delete(nama);
    saveSet(SIAP_KEY, state.siap);
    const n = x.syarat.length;
    const done = siapCount(x);
    $('[data-prog]', card).textContent = `${done} dari ${n} siap`;
    $('.progress i', card).style.setProperty('--p', `${Math.round((done / n) * 100)}%`);
    $('.s-syarat .body', card).innerHTML = syaratStat(x);
    // kartu lain dengan syarat sama ikut diperbarui
    for (const other of $$('.card')) {
      if (other === card) continue;
      const y = state.byId.get(other.dataset.id);
      if (!y.syarat.some((s) => s.nama === nama)) continue;
      if (other.classList.contains('open')) rerenderCard(y.id);
      else $('.s-syarat .body', other).innerHTML = syaratStat(y);
    }
  });
}

(async function init() {
  $('#list').innerHTML = '<div class="skeleton"></div>'.repeat(5);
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
  if (opened) $(`.card[data-id="${CSS.escape(opened)}"]`)?.scrollIntoView({ block: 'center' });
})();
