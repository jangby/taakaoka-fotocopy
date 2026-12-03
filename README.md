# Takaoka Fotocopy

Portal pemesanan cetak dan ruang kerja tim untuk toko fotocopy yang responsif, dibangun dengan React, Vite, Supabase, dan Google Drive. Situs ini mencakup pesanan cetak online, antrean langsung, kasir, persediaan, analitik, serta login untuk admin dan operator.

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env
npm run dev
```

Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di berkas `.env` untuk mengaktifkan penyimpanan dan autentikasi. Tampilan dapat dibuka tanpa Supabase, tetapi daftar pesanan hanya tersimpan sementara di memori browser.

## Menyiapkan Supabase

1. Buat proyek Supabase, lalu jalankan `supabase/schema.sql` di SQL Editor.
2. Tambahkan URL proyek dan kunci anon ke `.env`. Jangan pernah memasukkan kunci dengan peran service-role ke aplikasi browser.
3. Buat akun tim melalui Supabase Auth. Akun baru otomatis memiliki peran `operator`. Naikkan akun pemilik menjadi `admin` dengan menjalankan perintah `UPDATE` yang tersedia di bagian bawah berkas skema.
4. Terbitkan fungsi Google Drive:

```bash
supabase functions deploy upload-to-drive
```

5. Tetapkan rahasia fungsi Supabase. Jangan pernah memasukkan nilai rahasia ini ke kode atau Git:

```sh
supabase secrets set GOOGLE_SERVICE_ACCOUNT_EMAIL="..." \
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="..." \
  GOOGLE_DRIVE_FOLDER_ID="..."
```

Fungsi Edge juga menggunakan `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` dari proyek Supabase. Bagikan folder Google Drive tujuan kepada alamat email akun layanan dengan izin editor. Fungsi membatasi unggahan sebesar 25 MB untuk PDF, DOC/DOCX, JPG, dan PNG.

Unggah pelanggan tersedia untuk umum, sedangkan akun tim yang terautentikasi akan divalidasi di fungsi unggahan. Kredensial Google Drive tetap tersimpan di sisi server.

## Peran dan hak akses

- **Admin**: POS, pesanan online, analitik, persediaan, serta pengelolaan profil pengguna melalui Supabase RLS.
- **Operator**: POS dan pengelolaan antrean. Analitik pemilik dibatasi.
- **Pelanggan**: Mengirim pesanan dan menerima nomor antrean.

## Untuk produksi

Aktifkan konfirmasi email dan pembatasan percobaan masuk pada Supabase Auth. Gunakan folder Google Drive khusus yang dibatasi aksesnya. Tambahkan perlindungan terhadap pengiriman pesanan berulang dan validasi harga akhir di sisi server. Estimasi harga pada browser hanya digunakan sebagai bantuan bagi pelanggan.
