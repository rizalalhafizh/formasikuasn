# FormasiKuASN

Pencari formasi CASN yang lebih mudah: masukkan jurusan, lihat semua formasi yang cocok beserta persyaratan, lokasi, dan rentang penghasilan dalam satu layar. Gratis, untuk teman-teman pejuang CASN.

> **Bukan situs resmi BKN.** Data diambil dari endpoint publik yang dipakai halaman Formasi [sscasn.bkn.go.id](https://sscasn.bkn.go.id/), lalu diolah ulang. Pendaftaran hanya di portal resmi. Situs ini tidak pernah meminta NIK, password, atau biaya.

## Fitur MVP

- Cari berdasarkan jurusan (toleran penulisan, mis. "s1 teknologi pendidikan").
- Filter instansi, provinsi, jenis formasi, gaji maksimal, usia, butuh STR.
- Persyaratan dokumen tiap formasi tampil langsung (Wajib/Opsional) tanpa membuka satu per satu.
- Provinsi ditebak dari nama unit kerja (`scripts/provinsi.mjs`) memakai daftar resmi 514 kabupaten/kota (`scripts/wilayah.json`, dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah), MIT) plus kata kunci tambahan seperti nama taman nasional. Hasilnya diberi label pasti / perkiraan kantor pusat / belum diketahui. Ada tombol cepat "Pilih semua Pulau Jawa".
- Shortlist tersimpan di browser, export CSV, dan link bisa dibagikan (filter tersimpan di URL, `#buka=<id>` membuka satu formasi).

## Desain

Referensi utama: pola layanan GOV.UK (mis. *Find teacher training courses*): kolom filter di kiri dengan jumlah hasil per opsi, judul jumlah hasil yang besar, filter aktif bisa dihapus satu per satu, dan daftar hasil yang padat tanpa kartu. Prinsipnya: kontras tinggi, satu warna aksen (kuning fokus), tanpa gradien, tanpa emoji, angka rata kanan dengan tabular figures, dan semua bisa dipakai dengan keyboard. Di HP, filter terbuka sebagai lembar penuh dengan tombol "Lihat N formasi".

## Menjalankan

Butuh Node.js 18+.

```bash
npm run fetch        # ambil data terbaru dari portal -> public/data/formasi.json
npm run dev          # buka http://localhost:5173
```

Tanpa koneksi ke portal, pakai data contoh: `npm run build:sample`.

Data diperbarui otomatis oleh GitHub Actions (`.github/workflows/update-data.yml`) pukul 06.00 dan 12.00 WIB, dan bisa dijalankan manual dari tab Actions. Kalau suatu saat portal menolak koneksi dari server GitHub, jalankan `npm run fetch` dari komputer di Indonesia lalu commit `public/data/formasi.json`.

## Struktur

```
scripts/fetch.mjs     ambil event + formasi dari portal, simpan snapshot ke data/raw/
scripts/build.mjs     ringkas data mentah -> public/data/formasi.json (kamus + baris)
scripts/provinsi.mjs  kata kunci kota/kabupaten -> provinsi
public/               situs statis (index.html, app.js, style.css), siap deploy ke Cloudflare Pages / Vercel / GitHub Pages
data/sample/          data contoh kecil untuk development
```

## Etika data

- Hanya endpoint publik yang sama dengan halaman Formasi, maksimal beberapa kali sehari, lalu disajikan dari cache.
- Tidak memakai logo BKN dan tidak meniru tampilan portal resmi.
- Data olahan (provinsi, estimasi) selalu diberi label.

## Rencana berikutnya

- Rincian gaji CPNS (80% gaji pokok) vs PNS, tukin per kelas jabatan, potongan.
- Metode SKB per instansi (CAT / non-CAT) dari pengumuman resmi.
- Skor keketatan 5 tingkat (Sangat Longgar sampai Sangat Ketat) berlabel estimasi.
