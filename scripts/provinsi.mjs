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
  'Lampung': ['lampung', 'bandar lampung', 'metro', 'tulang bawang', 'pesawaran', 'pringsewu', 'tanggamus', 'way kanan', 'mesuji'],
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
  'Papua Barat': ['papua barat', 'manokwari', 'fakfak', 'kaimana', 'teluk bintuni', 'teluk wondama', 'teluk cenderawasih'],
  'Papua Selatan': ['papua selatan', 'merauke', 'boven digoel', 'mappi', 'asmat', 'wasur'],
  'Papua Tengah': ['papua tengah', 'nabire', 'mimika', 'timika', 'paniai', 'puncak jaya', 'dogiyai', 'deiyai', 'intan jaya'],
  'Papua Pegunungan': ['papua pegunungan', 'jayawijaya', 'wamena', 'lanny jaya', 'tolikara', 'yahukimo', 'pegunungan bintang', 'lorentz'],
  'Papua': ['papua', 'jayapura', 'biak', 'sarmi', 'keerom', 'kepulauan yapen', 'waropen', 'mamberamo'],
};

// Daftar [kata kunci, provinsi] diurutkan dari yang paling panjang.
const KEYWORDS = Object.entries(PROVINSI)
  .flatMap(([prov, kws]) => kws.map((k) => [k, prov]))
  .sort((a, b) => b[0].length - a[0].length);

// Unit yang biasanya berkantor di kantor pusat (Jakarta) kalau tidak ada nama daerah.
const KANTOR_PUSAT = /\b(sekretariat jenderal|direktorat jenderal|direktorat|biro|inspektorat|badan|pusat|deputi|sekretariat utama|kantor pusat)\b/i;

function hasWord(text, kw) {
  const re = new RegExp(`(^|[^a-z])${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`);
  return re.test(text);
}

/**
 * @param {string} lokasi teks lokasi_formasi, mis. "Instansi | Unit | Subunit"
 * @returns {{provinsi: string, yakin: 'ya'|'tebakan'|'tidak'}}
 */
export function tebakProvinsi(lokasi) {
  const parts = String(lokasi || '').toLowerCase().split('|').map((s) => s.trim());
  // Formasi regional mencakup beberapa provinsi sekaligus; jangan ditebak.
  if (parts.some((p) => /\bregional\b/.test(p))) return { provinsi: 'Belum diketahui', yakin: 'tidak' };
  // Bagian pertama biasanya nama instansi; cek dari unit paling spesifik ke umum.
  for (const part of parts.slice(1).reverse().concat(parts[0])) {
    if (/wilayah\s+[ivxlc]+\b/.test(part) && !KEYWORDS.some(([k]) => hasWord(part, k))) continue;
    for (const [kw, prov] of KEYWORDS) {
      if (hasWord(part, kw)) return { provinsi: prov, yakin: 'ya' };
    }
  }
  const text = parts.join(' | ');
  if (/regional|wilayah\s+[ivxlc]+\b/.test(text)) return { provinsi: 'Belum diketahui', yakin: 'tidak' };
  if (KANTOR_PUSAT.test(text)) return { provinsi: 'DKI Jakarta', yakin: 'tebakan' };
  return { provinsi: 'Belum diketahui', yakin: 'tidak' };
}
