# Cara online (Firebase, GitHub, Vercel)
## 1. Firebase (console.firebase.google.com)
1. Add project. 2. Build > Authentication > Get started: aktifkan Email/Password dan Google.
3. Build > Firestore Database > Create (production mode, lokasi asia-southeast2). Tab Rules: tempel isi firestore.rules > Publish.
4. Project settings > Your apps > ikon Web > daftar, salin nilainya ke firebase-config.js.
## 2. GitHub (github.com)
New repository > uploading an existing file > unggah SEMUA file (hasil ekstrak zip) > Commit.
## 3. Vercel (vercel.com)
Login dengan GitHub > Add New > Project > Import repo > Framework: Other > Deploy.
## 4. Izinkan domain
Firebase > Authentication > Settings > Authorized domains > tambah domain vercel Anda (tanpa https://).
## Update
Ubah file di GitHub > Commit. Vercel memasang ulang otomatis; pengguna cukup muat ulang.
## Pindah data lama
Di aplikasi lama unduh cadangan JSON, lalu di web: Lainnya > Google dan data > Pulihkan dari cadangan. Nonaktifkan "Kelompok 1" di menu Kelompok.
