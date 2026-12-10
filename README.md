# Simulasi PDA: Cruise Control Sepeda Motor

Proyek ini merupakan versi terpisah dari simulasi PDA yang terdiri dari HTML, CSS, dan JavaScript.

## Isi folder

- `index.html`: struktur halaman dan diagram state.
- `style.css`: tampilan, tata letak, dan animasi.
- `script.js`: logika PDA, simulasi kecepatan motor, kontrol keyboard, dan pemutar musik.
- `assets/music/`: tempat menyimpan file lagu untuk versi online.

## Menambahkan lagu

Ada dua cara:

### 1. Memilih lagu dari perangkat

Buka halaman simulasi, tekan **Pilih Lagu**, lalu pilih file audio dari perangkat. Lagu akan diputar di browser tersebut. File pilihan ini tidak otomatis diunggah ke GitHub.

### 2. Memasang lagu permanen di GitHub Pages

1. Masukkan file MP3 atau audio lain ke folder `assets/music/`.
2. Buka `script.js`.
3. Cari baris:

   ```js
   const DEFAULT_TRACK = "";
   ```

4. Isi dengan path lagu yang sudah diunggah. Contoh:

   ```js
   const DEFAULT_TRACK = "assets/music/backsound.mp3";
   ```

5. Simpan dan unggah perubahan ke GitHub. Pengunjung situs dapat memutar lagu bawaan melalui tombol Putar.

Browser umumnya melarang pemutaran otomatis bersuara. Karena itu, pengunjung tetap perlu menekan tombol **Putar**.

## Deploy ke GitHub Pages

1. Buat repository baru di GitHub.
2. Unggah `index.html`, `style.css`, `script.js`, `README.md`, dan folder `assets/`.
3. Buka **Settings → Pages** pada repository.
4. Pada bagian Build and deployment, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu simpan.
6. Tunggu proses deployment selesai. GitHub akan menampilkan alamat situs.

Pastikan nama file dan struktur folder tidak berubah karena path CSS, JavaScript, dan audio menggunakan path relatif.

## Kontrol simulasi

- Tahan GAS, Spasi, atau tombol panah atas: menambah kecepatan.
- Lepas GAS atau tombol keyboard: kecepatan turun perlahan pada mode manual.
- AKTIFKAN CRUISE atau tombol C: menyimpan kecepatan saat ini jika minimal 30 km/h.
- Tahan REM, tombol R, atau panah bawah: membatalkan cruise dan mengurangi kecepatan.
- Reset Simulasi: mengembalikan state dan stack ke kondisi awal.

Simulasi ini hanya model edukasi PDA, bukan sistem kendali kendaraan nyata.
