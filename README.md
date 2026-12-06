# FormasiKuASN

Pencari formasi CASN yang lebih mudah: masukkan jurusan, lihat semua formasi yang cocok beserta persyaratan, lokasi, dan rentang penghasilan dalam satu layar. Gratis, untuk teman-teman pejuang CASN.

> **Bukan situs resmi BKN.** Data diambil dari endpoint publik yang dipakai halaman Formasi [sscasn.bkn.go.id](https://sscasn.bkn.go.id/), lalu diolah ulang. Pendaftaran hanya di portal resmi. Situs ini tidak pernah meminta NIK, password, atau biaya.

## Fitur MVP

- Cari berdasarkan jurusan (toleran penulisan, mis. "s1 teknologi pendidikan").
- Filter provinsi, instansi, jenis formasi, penghasilan minimal, usia, tanpa STR, tanpa TOEFL/IELTS, lewat menu filter dua panel dengan jumlah formasi per opsi. Filter aktif tampil sebagai chip yang bisa diubah atau dihapus.
- Pintasan di sidebar: Pulau Jawa, Tanpa TOEFL/IELTS, Tanpa STR, Penghasilan minimal Rp8 jt.
- Persyaratan dokumen tiap formasi tampil langsung saat baris dibuka, lengkap dengan checklist dokumen siap. Centang tersimpan di browser dan ikut berlaku di formasi lain yang meminta dokumen sama.
- Provinsi ditebak dari nama unit kerja (`scripts/provinsi.mjs`) memakai daftar resmi 514 kabupaten/kota (`scripts/wilayah.json`, dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah), MIT) plus kata kunci tambahan seperti nama taman nasional. Hasilnya diberi label pasti / perkiraan kantor pusat / belum diketahui. Unit yang menyebut dua provinsi (mis. "Wilayah Maluku dan Papua") tidak ditebak.
- Simpan formasi (tersimpan di browser), export CSV, dan link bisa dibagikan (filter tersimpan di URL, `#buka=<id>` membuka satu formasi).

## Desain

Gaya aplikasi kerja yang bersih seperti Linear: sidebar untuk tampilan dan pintasan filter, kolom pencarian jurusan (Ctrl K / ⌘K atau `/`), chip filter "Properti | operator | nilai", dan tabel padat yang bisa dibuka per baris. Font Geist, latar terang dengan garis tipis, satu warna biru untuk interaksi, merah hanya di logo, tombol utama hitam. Mengikuti mode gelap sistem. Tanpa gradien, tanpa emoji, angka memakai tabular figures, semua bisa dipakai dengan keyboard. Di HP, sidebar menjadi menu samping, baris tabel menjadi dua baris, dan menu filter tampil sebagai lembar bawah dengan tombol "Lihat N formasi".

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
