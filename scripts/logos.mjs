// Ambil logo instansi dari Wikipedia bahasa Indonesia (gambar utama artikel) lalu simpan
// sebagai PNG kecil di public/logo/. Dijalankan lewat GitHub Actions (update-logos.yml)
// karena lingkungan pengembangan tidak selalu bisa mengakses Wikimedia.
// Pakai: node scripts/logos.mjs

import { mkdir, writeFile } from 'node:fs/promises';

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
  'Kementerian Koperasi': 'Kementerian Koperasi Republik Indonesia',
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
await mkdir('public/logo', { recursive: true });
const hasil = {};
for (const [instansi, judul] of Object.entries(ARTIKEL)) {
  const api = `https://id.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail|name&pithumbsize=128&pilicense=any&titles=${encodeURIComponent(judul)}`;
  try {
    const res = await fetch(api, { headers: { 'User-Agent': UA } });
    const page = Object.values((await res.json()).query?.pages || {})[0];
    const thumb = page?.thumbnail?.source;
    if (!thumb) { console.log(`- ${instansi}: tidak ada gambar utama`); continue; }
    const img = await fetch(thumb, { headers: { 'User-Agent': UA } });
    if (!img.ok) { console.log(`- ${instansi}: gagal unduh ${img.status}`); continue; }
    const file = `${slug(instansi)}.png`;
    await writeFile(`public/logo/${file}`, Buffer.from(await img.arrayBuffer()));
    hasil[instansi] = { file, sumber: `https://id.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`, berkas: page.pageimage };
    console.log(`+ ${instansi}: ${page.pageimage}`);
  } catch (err) {
    console.log(`- ${instansi}: ${err.message}`);
  }
  await sleep(500);
}
await writeFile('public/logo/index.json', JSON.stringify(hasil, null, 1));
console.log(`${Object.keys(hasil).length} logo tersimpan`);
