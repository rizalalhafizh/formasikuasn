// Susun ulang public/data/formasi.json dari file itu sendiri, tanpa mengambil data baru.
// Dipakai saat logika olahan berubah (tebakan lokasi, data seleksi) dan snapshot mentah tidak ada.
// Pakai: node scripts/rebuild.mjs

import { readFile } from 'node:fs/promises';
import { build } from './build.mjs';

const d = JSON.parse(await readFile('public/data/formasi.json', 'utf8'));
const F = Object.fromEntries(d.fields.map((f, i) => [f, i]));
const D = d.dict;
const raw = d.rows.map((r) => ({
  id: r[F.id],
  nama_event: D.event[r[F.event]],
  instansi: D.instansi[r[F.instansi]],
  jenis_formasi: D.jenis_formasi[r[F.jenis_formasi]],
  nama_jabatan: D.jabatan[r[F.jabatan]],
  lokasi_formasi: D.lokasi[r[F.lokasi]],
  jumlah: r[F.kebutuhan],
  usia_min: r[F.usia_min],
  usia_max: r[F.usia_max],
  penghasilan_min: r[F.gaji_min],
  penghasilan_max: r[F.gaji_max],
  is_butuh_str: r[F.butuh_str] ? 1 : null,
  is_disabilitas: r[F.disabilitas] ? '1' : null,
  nama_pendidikan: r[F.jurusan].map((i) => D.jurusan[i]).join(' | '),
  persyaratan: r[F.syarat].map((i) => ({ nama: D.syarat[i].slice(2), mandatory: D.syarat[i][0] === '1' ? 1 : 0 })),
  jobdesc: D.jobdesc[r[F.jobdesc]],
  group_pendidikan: D.jenjang[r[F.jenjang]],
}));
await build(raw, { fetchedAt: d.updated, events: d.events.map((nama_event) => ({ nama_event })) });
