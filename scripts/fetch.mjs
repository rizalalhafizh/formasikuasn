// Ambil data formasi dari endpoint publik yang dipakai halaman Formasi SSCASN,
// simpan snapshot mentah ke data/raw/, lalu bangun public/data/formasi.json.
//
// Pakai:  node scripts/fetch.mjs            (semua event yang sedang tampil)
//         node scripts/fetch.mjs <event_id> (satu event saja)
//
// Catatan: host api-rekrutmen.bkn.go.id kadang tidak bisa diakses dari server luar negeri.
// Jalankan dari koneksi Indonesia kalau gagal. Script ini sengaja cuma memanggil
// beberapa request per run; jangan dijalankan berulang-ulang dalam waktu dekat.

import { mkdir, writeFile } from 'node:fs/promises';
import { build } from './build.mjs';

const BASE = 'https://api-rekrutmen.bkn.go.id/portal/api';
const HEADERS = {
  'User-Agent': 'FormasiKuASN/0.1 (pencari formasi CASN, bukan situs resmi)',
  Accept: 'application/json',
  Origin: 'https://sscasn.bkn.go.id',
  Referer: 'https://sscasn.bkn.go.id/',
};

async function getJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} untuk ${url}`);
  const body = await res.json();
  if (body.error) throw new Error(`API error untuk ${url}: ${body.message}`);
  return body.data;
}

async function main() {
  const only = process.argv[2];
  const events = only
    ? [{ event_id: only, nama_event: only }]
    : await getJson(`${BASE}/event`);

  const stamp = new Date().toISOString().slice(0, 10);
  await mkdir('data/raw', { recursive: true });

  const all = [];
  for (const ev of events) {
    process.stdout.write(`Ambil ${ev.nama_event} ... `);
    const rows = await getJson(`${BASE}/spf/${ev.event_id}`);
    console.log(`${rows.length} formasi`);
    await writeFile(`data/raw/${stamp}_${ev.event_id}.json`, JSON.stringify(rows));
    all.push(...rows);
    await new Promise((r) => setTimeout(r, 2000)); // jeda sopan antar request
  }

  await build(all, { events, fetchedAt: new Date().toISOString() });
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
