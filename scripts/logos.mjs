// Ambil logo instansi dari Wikipedia bahasa Indonesia (gambar utama artikel) lalu simpan
// sebagai PNG kecil di public/logo/. Dijalankan lewat GitHub Actions (update-logos.yml)
// karena lingkungan pengembangan tidak selalu bisa mengakses Wikimedia.
// Pakai: node scripts/logos.mjs          (hanya ambil logo yang belum ada)
//       node scripts/logos.mjs --semua  (ambil ulang semua logo)

import { mkdir, readFile, writeFile } from 'node:fs/promises';

const UA = 'FormasiKuASN-logo-fetch/0.1';
export const ARTIKEL = {
  'Kementerian Kesehatan': 'Kementerian Kesehatan Republik Indonesia',
  'Kementerian Kehutanan': 'Kementerian Kehutanan Republik Indonesia',
  'Kementerian Agama': 'Kementerian Agama Republik Indonesia',
  'Kementerian Sosial': 'Kementerian Sosial Republik Indonesia',
  'Kementerian Pendidikan Dasar dan Menengah': 'Kementerian Pendidikan Dasar dan Menengah Republik Indonesia',
  'Kementerian Pertanian': 'Kementerian Pertanian Republik Indonesia',
  'Kepolisian Negara': 'Kepolisian Negara Republik Indonesia',
  'Kementerian Kelautan dan Perikanan': 'Kementerian Kelautan dan Perikanan Republik Indonesia',
  'Badan Gizi Nasional': 'Badan Gizi Nasional',
  'Kementerian Koperasi': ['Kementerian Koperasi Republik Indonesia', 'Kementerian Koperasi dan Usaha Kecil dan Menengah Republik Indonesia'],
  'Kementerian Imigrasi dan Pemasyarakatan': 'Kementerian Imigrasi dan Pemasyarakatan Republik Indonesia',
  'Badan Intelijen Negara': 'Badan Intelijen Negara',
  'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional': 'Kementerian Kependudukan dan Pembangunan Keluarga Republik Indonesia',
  'Kementerian Keuangan': 'Kementerian Keuangan Republik Indonesia',
  'Badan Pusat Statistik': 'Badan Pusat Statistik',
  'Kementerian Hukum': 'Kementerian Hukum Republik Indonesia',
  'Badan Pemeriksa Keuangan': 'Badan Pemeriksa Keuangan Republik Indonesia',
  'Kejaksaan Republik Indonesia': 'Kejaksaan Republik Indonesia',
  'Badan Pengawasan Keuangan dan Pembangunan': 'Badan Pengawasan Keuangan dan Pembangunan',
  'Kementerian Luar Negeri': 'Kementerian Luar Negeri Republik Indonesia',
  'Mahkamah Agung RI': 'Mahkamah Agung Republik Indonesia',
  'Kementerian Hak Asasi Manusia': 'Kementerian Hak Asasi Manusia Republik Indonesia',
  'Badan Siber dan Sandi Negara': 'Badan Siber dan Sandi Negara',
};
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Wikimedia membatasi jumlah permintaan. Bila ditolak (429 atau balasan bukan JSON), tunggu lalu coba lagi.
async function ambil(url, as = 'json') {
  for (let coba = 1; coba <= 4; coba++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) {
      if (as === 'buffer') return Buffer.from(await res.arrayBuffer());
      const text = await res.text();
      try { return JSON.parse(text); } catch { /* biasanya pesan batas permintaan */ }
    }
    const tunggu = Number(res.headers.get('retry-after')) * 1000 || coba * 15000;
    console.log(`  tunggu ${tunggu / 1000} detik (status ${res.status})`);
    await sleep(tunggu);
  }
  throw new Error('masih ditolak setelah 4 kali coba');
}

const semua = process.argv.includes('--semua');
await mkdir('public/logo', { recursive: true });
let hasil = {};
if (!semua) { try { hasil = JSON.parse(await readFile('public/logo/index.json', 'utf8')); } catch { hasil = {}; } }
for (const [instansi, judulList] of Object.entries(ARTIKEL)) {
  if (hasil[instansi]) continue;
  for (const judul of [].concat(judulList)) {
    const api = `https://id.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail|name&pithumbsize=128&pilicense=any&titles=${encodeURIComponent(judul)}`;
    try {
      const page = Object.values((await ambil(api)).query?.pages || {})[0];
      const thumb = page?.thumbnail?.source;
      if (!thumb) { console.log(`- ${instansi}: "${judul}" tidak punya gambar utama`); await sleep(2000); continue; }
      await sleep(2000);
      const file = `${slug(instansi)}.png`;
      await writeFile(`public/logo/${file}`, await ambil(thumb, 'buffer'));
      hasil[instansi] = { file, sumber: `https://id.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`, berkas: page.pageimage };
      console.log(`+ ${instansi}: ${page.pageimage}`);
      break;
    } catch (err) {
      console.log(`- ${instansi}: ${err.message}`);
    } finally {
      await sleep(3000);
    }
  }
}
await writeFile('public/logo/index.json', JSON.stringify(hasil, null, 1));
console.log(`${Object.keys(hasil).length} dari ${Object.keys(ARTIKEL).length} logo tersedia`);
