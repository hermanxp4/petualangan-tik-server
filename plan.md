# Rencana Implementasi Penilaian Kelas Online PETUALANGAN TIK

## Pendekatan

Mengubah aplikasi statis menjadi web Node.js dengan API dan database MySQL terkelola Manus. Frontend tetap HTML/CSS/Canvas yang sudah ada. Backend menyimpan sesi penilaian berkode, snapshot materi/soal yang dipakai pada sesi itu, peserta, jawaban per soal, dan hasil; browser tidak lagi menjadi satu-satunya tempat rekap.

Alur guru: membuka `/guru`, masuk memakai sandi guru server-side, membuat sesi dengan nama kelas/penilaian dan bank soal yang sedang berlaku, lalu membagikan kode sesi. Dashboard menampilkan peserta dan hasil yang sudah dikirim serta menyediakan unduhan CSV dan workbook Excel `.xlsx` dengan lembar ringkasan nilai per peserta dan rincian jawaban per soal. Ekspor XLSX dibuat oleh backend dari data kelas yang sama dan hanya tersedia setelah autentikasi guru. Alur siswa: mengisi nama dan kode kelas pada halaman awal, bergabung dengan sesi terbuka, menerima soal sesi tanpa kunci jawaban, bermain seperti biasa, lalu mengirim jawaban satu per satu ke server. Setelah jawaban butir dikirim, server mengembalikan umpan balik hanya untuk butir tersebut; upaya diikat token acak. Pada akhir/keluar, server menghitung ulang akurasi dari tabel jawaban miliknya, bukan dari flag benar atau daftar jawaban yang dapat dimanipulasi browser. Hanya guru terautentikasi yang dapat melihat rekap atau menutup sesi.

Backend memverifikasi pilihan jawaban berurutan terhadap kunci pada snapshot sesi setiap kali butir dikirim, menghitung ulang akurasi server-side dari `student_answers`, menyimpan skor permainan/nyawa/koin sebagai data yang dilaporkan browser, dan menolak pengiriman hasil ganda. Nama disimpan hanya untuk sesi kelas; tidak ada leaderboard publik. Sandi guru diberikan melalui kanal secret dan tidak dikirim ke browser atau dicatat di repositori. Jika koneksi terputus pada tahap kirim hasil akhir, antrean hasil tetap tersimpan di browser tanpa membuang hasil lama dan dicoba lagi ketika jaringan pulih; bila koneksi putus saat menjawab soal, siswa dapat mencoba lagi pada soal yang sama.

**Batas integritas penilaian:** karena soal dan permainan disajikan di browser, ini cocok untuk asesmen formatif kelas, bukan ujian berpengamanan tinggi; data sisi-klien tidak dapat menjamin siswa tidak memodifikasi aplikasi. Hindari mengumpulkan data pribadi tambahan.

## Pengacakan soal per pemain

Pada awal setiap permainan, `question-randomization.js` membuat urutan soal baru untuk setiap level serta mengocok empat pilihan A–D pada setiap soal. Setiap soal hasil acak tetap membawa nomor soal asli pada levelnya dan peta pilihan tampilan ke indeks pilihan kanonis. Untuk penilaian online, browser mengirim nomor urutan bermain, referensi soal asli, dan indeks pilihan kanonis; server memeriksa semuanya terhadap snapshot soal sesi, mencatat jawaban pada urutan bermain, dan tetap menghitung rekap dari kunci snapshot. Perubahan ini tidak memerlukan perubahan skema database.

## Struktur proyek

- `server.js`: static server, API JSON, autentikasi guru/token upaya, validasi dan query database.
- `db.js`: koneksi pool MySQL dan migrasi idempoten untuk tabel sesi, upaya, jawaban per butir, dan sesi guru.
- `teacher.html`, `teacher.js`, `teacher.css`: dashboard guru: login, buat/tutup sesi, kode gabung, tabel hasil dan ekspor CSV/XLSX.
- `export-workbook.js`: membuat workbook XLSX dengan lembar ringkasan peserta dan detail jawaban; `exceljs` dipakai di backend saja.
- `index.html`, `game.js`: input kode kelas, join API, memakai snapshot soal publik tanpa kunci, mengirim pilihan per butir, serta mengantrekan hasil akhir ketika koneksi terputus.
- `question-randomization.js`: pengacakan Fisher–Yates untuk urutan soal per level dan pilihan jawaban, sambil mempertahankan referensi kanonis untuk penilaian.
- `Dockerfile`, `package.json`, lockfile: runtime server produksi dan driver MySQL.
- `manus-routes.json`: deklarasi halaman `/` dan `/guru`.
- `test/assessment-core.test.js`, `test/export-workbook.test.js`, `test/question-randomization.test.js`: uji bank soal publik, kalkulasi server-side, struktur lembar XLSX, nilai yang diekspor, dan pemetaan acak.

## Tampilan dan interaksi

Pertahankan identitas PETUALANGAN TIK—aksen teal, ilustrasi pixel, karakter orisinal, dan bahasa ramah anak—sambil menyegarkan layar pembuka menjadi lobi game Android yang lebih ekspresif. Gunakan palet yang lebih cerah, panel misi berlapis, tombol mulai yang menonjol, serta elemen visual kecil seperti bintang dan koin. Pada layar sempit, prioritaskan judul, dunia permainan, lalu panel masuk/mulai; input dan pilihan karakter tetap mudah disentuh. Perubahan hanya mengenai halaman pembuka dan stylesheet, bukan mesin game, dashboard guru, ataupun API.

**Arah desain layar pembuka:** arcade mobile 2D ceria; warna ungu-biru sebagai panggung, teal sebagai warna merek, koral/jingga untuk aksi utama, dan kuning sebagai aksen hadiah. Gunakan kartu bercorak lembut, bayangan bertingkat seperti tombol game, karakter dan elemen scene pixel yang sudah ada, serta animasi ringan yang menghormati `prefers-reduced-motion`. Pertahankan Nunito untuk teks ramah anak, Space Grotesk untuk judul, dan DM Mono untuk label permainan. Tidak diperlukan aset gambar atau dependency baru.

## Audio interaksi tombol

Gunakan kembali kelas `Sounds` berbasis Web Audio beserta musik sintetis bertema untuk tiap level dan satu pengaturan volume. Tambahkan efek klik arcade dua nada yang ringan pada tombol game, serta mulai/lanjutkan musik hanya dari gestur klik pengguna pertama supaya sesuai kebijakan autoplay browser Android. Simpan pilihan mute eksplisit bersama pengaturan audio; tombol lain atau awal permainan tidak boleh menyalakan ulang suara setelah pemain memilih mati. Tombol suara menjadi pilihan eksplisit untuk menyalakan kembali musik dan efek. Tidak menambah stream audio, aset, akun, atau dependency baru.

## Infrastruktur

Menggunakan MySQL terkelola Manus (sudah disetujui pengguna; Preview dan produksi berbagi database) dan Node.js server pada runtime container. Endpoint `/api/*` dan `/guru` dirutekan ke server; berkas game dirutekan ke build statis. Sandi guru disimpan sebagai secret runtime. Backend menggunakan TLS database, validasi ukuran/input, prepared statements, token acak, expiry sesi, dan respons tanpa cache untuk data privat.
