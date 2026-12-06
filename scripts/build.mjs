// Ubah data mentah SPF menjadi file ringkas untuk frontend.
// Bisa dipanggil langsung: node scripts/build.mjs data/raw/<file>.json [file lain ...]

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { tebakProvinsi } from './provinsi.mjs';

// Kamus nilai berulang supaya file kecil: simpan teks sekali, baris cuma menyimpan indeks.
function makeDict() {
  const map = new Map();
  const list = [];
  const id = (v) => {
    const key = v ?? '';
    if (!map.has(key)) { map.set(key, list.length); list.push(key); }
    return map.get(key);
  };
  return { id, list };
}

// Urutan kolom di setiap baris `rows` (didokumentasikan juga di public/data/README).
export const FIELDS = [
  'id', 'event', 'instansi', 'jenis_formasi', 'jabatan', 'lokasi', 'provinsi', 'provinsi_yakin',
  'kebutuhan', 'usia_min', 'usia_max', 'gaji_min', 'gaji_max', 'butuh_str', 'disabilitas',
  'jurusan', 'syarat', 'jobdesc', 'jenjang',
];

export async function build(raw, meta = {}) {
  const d = {
    event: makeDict(), instansi: makeDict(), jenis_formasi: makeDict(), jabatan: makeDict(),
    lokasi: makeDict(), provinsi: makeDict(), jurusan: makeDict(), syarat: makeDict(),
    jobdesc: makeDict(), jenjang: makeDict(),
  };
  const seen = new Set();
  const rows = [];
  const provStat = { ya: 0, tebakan: 0, tidak: 0 };

  for (const x of raw) {
    if (seen.has(x.id)) continue;
    seen.add(x.id);
    const { provinsi, yakin } = tebakProvinsi(x.lokasi_formasi);
    provStat[yakin]++;
    const jurusan = String(x.nama_pendidikan || '').split('|').map((s) => s.trim()).filter(Boolean);
    const syarat = (x.persyaratan || []).map((p) => d.syarat.id(`${p.mandatory ? 1 : 0}|${String(p.nama).trim()}`));
    rows.push([
      x.id,
      d.event.id(x.nama_event || ''),
      d.instansi.id(x.instansi),
      d.jenis_formasi.id(x.jenis_formasi),
      d.jabatan.id(String(x.nama_jabatan || '').trim()),
      d.lokasi.id(x.lokasi_formasi),
      d.provinsi.id(provinsi),
      yakin === 'ya' ? 1 : yakin === 'tebakan' ? 2 : 0,
      Number(x.jumlah) || 0,
      x.usia_min ?? null,
      x.usia_max ?? null,
      Number(x.penghasilan_min) || null,
      Number(x.penghasilan_max) || null,
      x.is_butuh_str ? 1 : 0,
      String(x.is_disabilitas) === '1' ? 1 : 0,
      jurusan.map(d.jurusan.id),
      syarat,
      d.jobdesc.id(String(x.jobdesc || '').trim()),
      d.jenjang.id(x.group_pendidikan || ''),
    ]);
  }

  const out = {
    updated: meta.fetchedAt || new Date().toISOString(),
    sumber: 'Data publik halaman Formasi sscasn.bkn.go.id. Diolah ulang; bukan data resmi.',
    events: (meta.events || []).map((e) => e.nama_event),
    fields: FIELDS,
    dict: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.list])),
    rows,
  };
  await mkdir('public/data', { recursive: true });
  const json = JSON.stringify(out);
  await writeFile('public/data/formasi.json', json);
  console.log(`Tulis public/data/formasi.json: ${rows.length} formasi, ${(json.length / 1e6).toFixed(1)} MB`);
  console.log(`Provinsi: ${provStat.ya} pasti, ${provStat.tebakan} tebakan kantor pusat, ${provStat.tidak} belum diketahui`);
  return out;
}

// Mode CLI
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('build.mjs')) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('Pakai: node scripts/build.mjs data/raw/<file>.json');
    process.exit(1);
  }
  const raw = [];
  for (const f of files) {
    const body = JSON.parse(await readFile(f, 'utf8'));
    raw.push(...(Array.isArray(body) ? body : body.data));
  }
  await build(raw, { fetchedAt: new Date().toISOString() });
}
