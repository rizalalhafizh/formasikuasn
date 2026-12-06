import { readFileSync } from 'node:fs';

// Tebak provinsi dari teks lokasi_formasi (portal tidak punya kolom provinsi).
// Urutan penting: kata kunci yang lebih panjang/lebih spesifik dicek dulu.
// Tambahkan kata kunci di sini kalau ada unit yang belum ketemu provinsinya.

export const PROVINSI = {
  'Aceh': ['aceh', 'banda aceh', 'lhokseumawe', 'langsa', 'sabang', 'meulaboh', 'takengon'],
  'Sumatera Utara': ['sumatera utara', 'medan', 'binjai', 'pematangsiantar', 'pematang siantar', 'tebing tinggi', 'sibolga', 'padangsidimpuan', 'deli serdang', 'nias', 'toba', 'karo', 'asahan', 'labuhanbatu', 'tapanuli', 'gunungsitoli'],
  'Sumatera Barat': ['sumatera barat', 'padang', 'bukittinggi', 'payakumbuh', 'solok', 'pariaman', 'sawahlunto', 'agam', 'pesisir selatan', 'mentawai', 'dharmasraya', 'pasaman'],
  'Riau': ['pekanbaru', 'dumai', 'kampar', 'siak', 'bengkalis', 'indragiri', 'rokan', 'pelalawan', 'kuantan singingi', 'kepulauan meranti'],
  'Kepulauan Riau': ['kepulauan riau', 'batam', 'tanjungpinang', 'tanjung pinang', 'bintan', 'karimun', 'natuna', 'lingga', 'anambas'],
  'Jambi': ['jambi', 'kerinci', 'sungai penuh', 'muaro jambi', 'merangin', 'bungo', 'tebo', 'sarolangun', 'tanjung jabung', 'batanghari'],
  'Sumatera Selatan': ['sumatera selatan', 'palembang', 'lubuklinggau', 'prabumulih', 'pagar alam', 'ogan', 'muara enim', 'banyuasin', 'musi', 'lahat'],
  'Bangka Belitung': ['bangka belitung', 'pangkalpinang', 'pangkal pinang', 'bangka', 'belitung'],
  'Bengkulu': ['bengkulu', 'rejang lebong', 'mukomuko', 'kepahiang', 'seluma', 'kaur'],
  'Lampung': ['lampung', 'bandar lampung', 'metro', 'tulang bawang', 'pesawaran', 'pringsewu', 'tanggamus', 'way kanan', 'mesuji', 'way kambas', 'bukit barisan selatan'],
  'DKI Jakarta': ['dki jakarta', 'jakarta', 'kepulauan seribu'],
  'Banten': ['banten', 'serang', 'cilegon', 'tangerang', 'pandeglang', 'lebak', 'serpong', 'ujung kulon'],
  'Jawa Barat': ['jawa barat', 'bandung', 'bogor', 'bekasi', 'depok', 'cimahi', 'sukabumi', 'cirebon', 'tasikmalaya', 'banjar', 'cianjur', 'garut', 'ciamis', 'kuningan', 'indramayu', 'majalengka', 'sumedang', 'subang', 'purwakarta', 'karawang', 'pangandaran', 'cinagara', 'ciawi', 'lembang', 'jatinangor', 'citarum', 'ciliwung', 'cimanuk', 'citanduy', 'gunung ciremai', 'gunung gede', 'gunung halimun', 'sunan gunung djati'],
  'Jawa Tengah': ['jawa tengah', 'semarang', 'surakarta', 'solo', 'salatiga', 'magelang', 'pekalongan', 'tegal', 'banyumas', 'purwokerto', 'cilacap', 'kebumen', 'purworejo', 'wonosobo', 'banjarnegara', 'purbalingga', 'brebes', 'pemalang', 'batang', 'kendal', 'demak', 'kudus', 'jepara', 'pati', 'rembang', 'blora', 'grobogan', 'sragen', 'karanganyar', 'wonogiri', 'sukoharjo', 'klaten', 'boyolali', 'temanggung', 'karimunjawa', 'pemali jratun', 'gunung merbabu', 'serayu'],
  'DI Yogyakarta': ['yogyakarta', 'jogjakarta', 'sleman', 'bantul', 'gunungkidul', 'gunung kidul', 'kulon progo', 'opak progo', 'sunan kalijaga'],
  'Jawa Timur': ['jawa timur', 'surabaya', 'malang', 'batu', 'kediri', 'blitar', 'madiun', 'mojokerto', 'pasuruan', 'probolinggo', 'sidoarjo', 'gresik', 'lamongan', 'tuban', 'bojonegoro', 'ngawi', 'magetan', 'ponorogo', 'pacitan', 'trenggalek', 'tulungagung', 'nganjuk', 'jombang', 'lumajang', 'jember', 'bondowoso', 'situbondo', 'banyuwangi', 'bangkalan', 'sampang', 'pamekasan', 'sumenep', 'madura', 'bromo tengger semeru', 'meru betiri', 'baluran', 'alas purwo', 'brantas', 'sunan ampel'],
  'Bali': ['bali', 'denpasar', 'badung', 'gianyar', 'tabanan', 'buleleng', 'karangasem', 'klungkung', 'bangli', 'jembrana'],
  'Nusa Tenggara Barat': ['nusa tenggara barat', 'mataram', 'lombok', 'sumbawa', 'bima', 'dompu', 'gunung rinjani', 'dodokan moyosari'],
  'Nusa Tenggara Timur': ['nusa tenggara timur', 'kupang', 'ende', 'flores', 'sumba', 'manggarai', 'kelimutu', 'komodo', 'alor', 'rote', 'belu', 'timor tengah', 'labuan bajo'],
  'Kalimantan Barat': ['kalimantan barat', 'pontianak', 'singkawang', 'sambas', 'ketapang', 'sintang', 'kapuas hulu', 'sanggau', 'gunung palung', 'betung kerihun', 'danau sentarum'],
  'Kalimantan Tengah': ['kalimantan tengah', 'palangka raya', 'palangkaraya', 'kotawaringin', 'sampit', 'sebangau', 'tanjung puting', 'barito utara', 'barito selatan', 'barito timur', 'murung raya'],
  'Kalimantan Selatan': ['kalimantan selatan', 'banjarmasin', 'banjarbaru', 'martapura', 'tanah laut', 'tabalong', 'kotabaru', 'hulu sungai'],
  'Kalimantan Timur': ['kalimantan timur', 'samarinda', 'balikpapan', 'bontang', 'kutai', 'paser', 'penajam', 'berau', 'ibu kota nusantara'],
  'Kalimantan Utara': ['kalimantan utara', 'tarakan', 'nunukan', 'malinau', 'bulungan', 'tana tidung', 'kayan mentarang'],
  'Sulawesi Utara': ['sulawesi utara', 'manado', 'bitung', 'tomohon', 'kotamobagu', 'minahasa', 'bolaang mongondow', 'bogani nani wartabone', 'sangihe', 'talaud', 'bunaken'],
  'Gorontalo': ['gorontalo', 'pohuwato', 'boalemo', 'bone bolango'],
  'Sulawesi Tengah': ['sulawesi tengah', 'palu', 'poso', 'donggala', 'sigi', 'banggai', 'tolitoli', 'morowali', 'parigi', 'lore lindu', 'datokarama'],
  'Sulawesi Barat': ['sulawesi barat', 'mamuju', 'majene', 'polewali', 'mamasa', 'pasangkayu'],
  'Sulawesi Selatan': ['sulawesi selatan', 'makassar', 'parepare', 'palopo', 'gowa', 'maros', 'bone', 'bulukumba', 'sinjai', 'luwu', 'toraja', 'wajo', 'soppeng', 'pinrang', 'takalar', 'jeneponto', 'bantaeng', 'selayar', 'pangkep', 'barru', 'sidrap', 'enrekang', 'bantimurung', 'taka bonerate'],
  'Sulawesi Tenggara': ['sulawesi tenggara', 'kendari', 'baubau', 'bau-bau', 'kolaka', 'konawe', 'muna', 'buton', 'wakatobi', 'bombana', 'rawa aopa'],
  'Maluku': ['maluku', 'ambon', 'tual', 'seram', 'buru', 'kepulauan aru', 'tanimbar', 'manusela'],
  'Maluku Utara': ['maluku utara', 'ternate', 'tidore', 'halmahera', 'morotai', 'sula', 'aketajawe'],
  'Papua Barat Daya': ['papua barat daya', 'sorong', 'raja ampat', 'tambrauw', 'maybrat'],
  'Papua Barat': ['papua barat', 'manokwari', 'fakfak', 'kaimana', 'teluk bintuni', 'teluk wondama', 'teluk cenderawasih', 'teluk cendrawasih'],
  'Papua Selatan': ['papua selatan', 'merauke', 'boven digoel', 'mappi', 'asmat', 'wasur'],
  'Papua Tengah': ['papua tengah', 'nabire', 'mimika', 'timika', 'paniai', 'puncak jaya', 'dogiyai', 'deiyai', 'intan jaya'],
  'Papua Pegunungan': ['papua pegunungan', 'jayawijaya', 'wamena', 'lanny jaya', 'tolikara', 'yahukimo', 'pegunungan bintang', 'lorentz'],
  'Papua': ['papua', 'jayapura', 'biak', 'sarmi', 'keerom', 'kepulauan yapen', 'waropen', 'mamberamo'],
};

// Normalisasi teks untuk pencocokan: huruf kecil, tanda baca jadi spasi, buang kata "dan".
export const normTeks = (s) => String(s || '').toLowerCase().replace(/-/g, ' ').replace(/[^a-z0-9| ]+/g, ' ').replace(/\bdan\b/g, ' ').replace(/ +/g, ' ').trim();

// 514 kabupaten/kota (Kepmendagri, via github.com/cahyadsn/wilayah, MIT License).
const WILAYAH = JSON.parse(readFileSync(new URL('./wilayah.json', import.meta.url), 'utf8')).kabkota;

function buildKeywords() {
  const kws = [];
  for (const [prov, list] of Object.entries(PROVINSI)) for (const k of list) kws.push([normTeks(k), prov]);
  for (const [base, kind, prov, ambigu] of WILAYAH) {
    const pref = kind === 'kota' ? ['kota'] : ['kabupaten', 'kab'];
    // Nama yang dipakai dua provinsi (mis. Banjar) hanya dicocokkan bila ada awalan Kab./Kota.
    if (!ambigu) {
      kws.push([base, prov]);
      if (base.includes(' ')) kws.push([base.replace(/ /g, ''), prov]); // "tanjungbalai"
    }
    for (const p of pref) kws.push([`${p} ${base}`, prov]);
  }
  const seen = new Map();
  for (const [k, prov] of kws) if (!seen.has(k)) seen.set(k, prov);
  return [...seen.entries()].sort((a, b) => b[0].length - a[0].length);
}

// Daftar [kata kunci, provinsi] diurutkan dari yang paling panjang.
const KEYWORDS = buildKeywords();

// Nama kabupaten/kota untuk tiap kata kunci. "kab bogor" -> "Kab. Bogor". Nama tanpa awalan
// yang dipakai kabupaten dan kota sekaligus (Bogor, Malang, Serang) diberi label gabungan.
const NAMA_KHUSUS = { 'toli toli': 'Toli-Toli', 'bau bau': 'Baubau', 'pangkajene kepulauan': 'Pangkajene dan Kepulauan', 'tidore kepulauan': 'Tidore Kepulauan' };
const judul = (base) => NAMA_KHUSUS[base] || base.replace(/(^| )([a-z])/g, (m, a, b) => a + b.toUpperCase());
const KABKOTA = (() => {
  const m = new Map();
  const jenis = new Map();
  for (const [base, kind, prov] of WILAYAH) {
    const k = `${base}|${prov}`;
    jenis.set(k, (jenis.get(k) || new Set()).add(kind));
  }
  for (const [base, kind, prov, ambigu] of WILAYAH) {
    const label = `${kind === 'kota' ? 'Kota' : 'Kab.'} ${judul(base)}`;
    for (const p of kind === 'kota' ? ['kota'] : ['kabupaten', 'kab']) m.set(`${p} ${base}`, label);
    if (ambigu) continue;
    const bare = jenis.get(`${base}|${prov}`).size > 1 ? `${judul(base)} (kab./kota)` : label;
    m.set(base, bare);
    if (base.includes(' ')) m.set(base.replace(/ /g, ''), bare);
  }
  // Nama tempat yang bukan nama kabupaten/kota tapi jelas letaknya.
  const alias = {
    solo: 'Kota Surakarta', purwokerto: 'Kab. Banyumas', sampit: 'Kab. Kotawaringin Timur', timika: 'Kab. Mimika',
    wamena: 'Kab. Jayawijaya', 'labuan bajo': 'Kab. Manggarai Barat', meulaboh: 'Kab. Aceh Barat', takengon: 'Kab. Aceh Tengah',
    serpong: 'Kota Tangerang Selatan', lembang: 'Kab. Bandung Barat', jatinangor: 'Kab. Sumedang', ciawi: 'Kab. Bogor',
    cinagara: 'Kab. Bogor', martapura: 'Kab. Banjar', 'pematang siantar': 'Kota Pematangsiantar', 'tanjung pinang': 'Kota Tanjungpinang',
    'pangkal pinang': 'Kota Pangkalpinang', palangkaraya: 'Kota Palangka Raya', jogjakarta: 'Kota Yogyakarta',
  };
  for (const [k, v] of Object.entries(alias)) if (!m.has(k)) m.set(k, v);
  return m;
})();

// Unit yang biasanya berkantor di kantor pusat (Jakarta) kalau tidak ada nama daerah.
const KANTOR_PUSAT = /\b(sekretariat jenderal|direktorat jenderal|direktorat|biro|inspektorat|pusat|deputi|sekretariat utama|kantor pusat)\b/;

const isWordAt = (text, i, kw) => !/[a-z0-9]/.test(text[i - 1] || '') && !/[a-z0-9]/.test(text[i + kw.length] || '');
const hasWord = (text, kw) => {
  for (let i = text.indexOf(kw); i >= 0; i = text.indexOf(kw, i + 1)) if (isWordAt(text, i, kw)) return true;
  return false;
};

// Provinsi yang disebut di satu bagian teks. Kata kunci yang berada di dalam kata kunci lain
// yang lebih panjang ("maluku" di dalam "maluku utara") diabaikan. Sebutan berawalan
// Kab./Provinsi lebih kuat dari Kota, dan Kota lebih kuat dari nama tanpa awalan, karena nama
// desa atau puskesmas sering sama dengan nama daerah lain ("Puskesmas Kota Batu Kab. Bogor").
const tingkat = (kw) => (/^(kab|kabupaten|provinsi) /.test(kw) ? 0 : /^kota /.test(kw) ? 1 : 2);
function provinsiDisebut(text) {
  const hits = [];
  for (const [kw, prov] of KEYWORDS) {
    for (let i = text.indexOf(kw); i >= 0; i = text.indexOf(kw, i + 1)) {
      if (!isWordAt(text, i, kw)) continue;
      const end = i + kw.length;
      if (!hits.some((h) => h.start <= i && end <= h.end)) hits.push({ start: i, end, prov, t: tingkat(kw), kab: KABKOTA.get(kw) || '' });
    }
  }
  if (!hits.length) return null;
  const top = Math.min(...hits.map((h) => h.t));
  const best = hits.filter((h) => h.t === top).sort((a, b) => (b.end - b.start) - (a.end - a.start));
  const lain = best.find((h) => h.prov !== best[0].prov);
  // Dua provinsi dengan sebutan sama kuat ("Wilayah Maluku dan Papua"): jangan ditebak.
  // Kalau salah satunya jauh lebih panjang ("Polda Papua Barat Daya" vs "Karo"), pakai yang panjang.
  if (lain && (best[0].end - best[0].start) - (lain.end - lain.start) < 4) return 'ambigu';
  const prov = best[0].prov;
  // Kabupaten/kota: sebutan paling kuat di provinsi yang sama ("BPS Provinsi Jawa Barat" tidak punya).
  const kab = hits.filter((h) => h.prov === prov && h.kab).sort((a, b) => a.t - b.t || (b.end - b.start) - (a.end - a.start))[0];
  return { prov, kab: kab?.kab || '' };
}

/**
 * @param {string} lokasi teks lokasi_formasi, mis. "Instansi | Unit | Subunit"
 * @returns {{provinsi: string, yakin: 'ya'|'tebakan'|'tidak', kabkota: string}}
 */
export function tebakProvinsi(lokasi) {
  const parts = normTeks(lokasi).split('|').map((s) => s.trim());
  const tidakTahu = { provinsi: 'Belum diketahui', yakin: 'tidak', kabkota: '' };
  // Formasi regional mencakup beberapa provinsi sekaligus; jangan ditebak.
  if (parts.some((p) => /\bregional\b/.test(p))) return tidakTahu;
  // Bagian pertama biasanya nama instansi; cek dari unit paling spesifik ke umum.
  for (const part of parts.slice(1).reverse().concat(parts[0])) {
    // "Polres Metro Depok Polda Metro Jaya": "Metro" di sini bukan Kota Metro (Lampung).
    const teks = part === 'polda metro jaya' ? part : part.replace(/ ?polda metro jaya/g, '').replace(/\bpolres metro\b/g, 'polres');
    const found = provinsiDisebut(teks);
    if (found === 'ambigu') return tidakTahu;
    if (found) return { provinsi: found.prov, yakin: 'ya', kabkota: found.kab };
  }
  const text = parts.join(' | ');
  if (/regional|wilayah\s+[ivxlc]+\b/.test(text)) return tidakTahu;
  if (KANTOR_PUSAT.test(text)) return { provinsi: 'DKI Jakarta', yakin: 'tebakan', kabkota: '' };
  return tidakTahu;
}
