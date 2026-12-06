# FormasiKuASN

Pencari formasi CASN yang lebih mudah: masukkan jurusan, lihat semua formasi yang cocok beserta persyaratan, lokasi, dan rentang penghasilan dalam satu layar. Gratis, untuk teman-teman pejuang CASN.

> **Bukan situs resmi BKN.** Data diambil dari endpoint publik yang dipakai halaman Formasi [sscasn.bkn.go.id](https://sscasn.bkn.go.id/), lalu diolah ulang. Pendaftaran hanya di portal resmi. Situs ini tidak pernah meminta NIK, password, atau biaya.

## Fitur

- Cari berdasarkan jurusan (toleran penulisan, mis. "s1 teknologi pendidikan").
- Filter pulau, provinsi, kabupaten/kota, instansi, metode seleksi, syarat, penghasilan minimal, usia, dan jenis formasi lewat menu filter dua panel dengan jumlah formasi per opsi. Semua filter bisa digabung, mis. Pulau Kalimantan + tanpa TOEFL/IELTS + tanpa tes fisik. Filter aktif tampil sebagai chip yang bisa diubah atau dihapus.
- Sidebar berisi tombol Semua formasi dan Formasi disimpan, filter berdasarkan 7 pulau (Sumatera, Jawa, Bali dan Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Papua) dengan jumlah formasi, plus filter cepat Tanpa TOEFL/IELTS, Tanpa STR, SKB full CAT, Tanpa tes fisik, dan Penghasilan minimal Rp8 jt.
- Kartu formasi ringkas: nama jabatan, logo dan chip singkatan instansi, serta unit kerja. Di perangkat dengan mouse, lokasi, kebutuhan, penghasilan, metode seleksi, dan syarat dokumen turun saat kursor diarahkan dan mendorong kartu di bawahnya (scroll dikoreksi supaya kartu di bawah kursor tidak meloncat), kartu sedikit membesar, dan ada petunjuk "Klik untuk melihat syarat lengkap". Di HP, info tersebut selalu tampil.
- Metode seleksi per instansi (`data/seleksi.json`): bentuk SKB (full CAT, CAT dan non-CAT, non-CAT, belum diumumkan), komposisi nilai SKB (CAT, praktik, wawancara, psikotes, tes fisik, tes bahasa, tes kesehatan, dan lainnya), tes yang menggugurkan, nomor pengumuman, dan status sumber (dokumen resmi / ringkasan / belum diumumkan). Aturan dicocokkan per jabatan dan jenjang.
- Persyaratan dokumen tiap formasi tampil saat kartu dibuka, lengkap dengan checklist dokumen siap. Centang tersimpan di browser dan ikut berlaku di formasi lain yang meminta dokumen sama.
- Provinsi dan kabupaten/kota ditebak dari nama unit kerja (`scripts/provinsi.mjs`) memakai daftar resmi 514 kabupaten/kota (`scripts/wilayah.json`, dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah), MIT) plus nama kota populer seperti Solo, Purwokerto, dan Labuan Bajo. Hasilnya diberi label pasti / perkiraan kantor pusat / belum diketahui. Unit yang menyebut dua provinsi (mis. "Wilayah Maluku dan Papua") tidak ditebak.
- Tiga kolom pencarian terpisah dengan ukuran sama dan ikon masing-masing: jurusan di ijazah, jabatan/unit kerja/kota, dan pilihan instansi berlogo.
- Halaman Formasi disimpan hanya berisi formasi yang disimpan, dengan kolom pencarian sendiri yang hanya mencari di antara simpanan.
- Tombol "Simpan" berlabel di setiap kartu (tersimpan di browser), export CSV, dan link bisa dibagikan (filter tersimpan di URL, `#buka=<id>` membuka satu formasi).

## Desain

Dashboard bergaya aplikasi kerja: sidebar untuk tampilan, pulau, dan pintasan filter, kolom pencarian jurusan (Ctrl K / ⌘K atau `/`), dan chip filter "Properti | operator | nilai". Setiap jenis informasi punya ikon dengan gradasi warna sendiri (lokasi merah muda, kebutuhan biru langit, penghasilan hijau, metode seleksi oranye, syarat abu-abu). Warna kategori tes memakai palet kategorikal yang sudah diuji untuk buta warna. Tersedia mode terang dan gelap (ikut sistem atau dipilih manual, tersimpan di browser). Label "Portal informasi independen" selalu terlihat di bagian atas; bila diklik muncul penjelasan bahwa situs ini bukan situs resmi BKN, data dirangkum dari SSCASN, dan pendaftaran tetap di sscasn.bkn.go.id. Di HP, sidebar menjadi menu samping dan menu filter tampil sebagai lembar bawah dengan tombol "Lihat N formasi".

Logo instansi diambil dari gambar utama artikel Wikipedia bahasa Indonesia (`scripts/logos.mjs`, dijalankan manual lewat workflow `update-logos.yml`). Sumber tiap logo tercatat di `public/logo/index.json`. Bila logo tidak ada, kartu memakai singkatan berwarna.

## Menjalankan

Butuh Node.js 18+.

```bash
npm run fetch        # ambil data terbaru dari portal -> public/data/formasi.json
npm run dev          # buka http://localhost:5173
```

Tanpa koneksi ke portal, pakai data contoh: `npm run build:sample`.

Setelah mengubah `data/seleksi.json` atau `scripts/provinsi.mjs`, bangun ulang data yang sudah ada tanpa mengambil ulang dari portal: `node scripts/rebuild.mjs`.

Data diperbarui otomatis oleh GitHub Actions (`.github/workflows/update-data.yml`) pukul 06.00 dan 12.00 WIB, dan bisa dijalankan manual dari tab Actions. Kalau suatu saat portal menolak koneksi dari server GitHub, jalankan `npm run fetch` dari komputer di Indonesia lalu commit `public/data/formasi.json`.

## Struktur

```
scripts/fetch.mjs     ambil event dan formasi dari portal, simpan snapshot ke data/raw/
scripts/build.mjs     ringkas data mentah menjadi public/data/formasi.json (kamus + baris + metode seleksi)
scripts/rebuild.mjs   bangun ulang formasi.json dari data yang sudah ada
scripts/provinsi.mjs  tebak provinsi dan kabupaten/kota dari nama unit kerja
scripts/logos.mjs     ambil logo instansi dari Wikipedia ke public/logo/
data/seleksi.json     metode seleksi per instansi, diisi manual dari pengumuman resmi
public/               situs statis (index.html, app.js, style.css), siap deploy ke Cloudflare Pages / Vercel / GitHub Pages
data/sample/          data contoh kecil untuk development
```

## Etika data

- Hanya endpoint publik yang sama dengan halaman Formasi, maksimal beberapa kali sehari, lalu disajikan dari cache.
- Tidak memakai logo BKN dan tidak meniru tampilan portal resmi. Logo instansi hanya dipakai sebagai penanda, dengan sumber tercatat.
- Data olahan (provinsi, kabupaten/kota, metode seleksi, estimasi) selalu diberi label dan sumber.

## Rencana berikutnya

- Rincian gaji CPNS (80% gaji pokok) vs PNS, tukin per kelas jabatan, potongan.
- Lengkapi metode seleksi Kemensos (Sekolah Rakyat) dan Kementan begitu rinciannya diumumkan, dan cek ulang instansi yang masih berstatus ringkasan ke dokumen resminya.
- Skor keketatan 5 tingkat (Sangat Longgar sampai Sangat Ketat) berlabel estimasi.
