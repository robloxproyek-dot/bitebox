# Deploy BiteBox ke Cloudflare Pages

## Sebelum deploy (di Supabase)
1. SQL Editor: jalankan `0011_security_hardening.sql` (sudah) dan `0012_multi_photo_cover_recovery.sql` (review multi-foto, cover profil, kode pemulihan/reset password). `0010` opsional (menu + catatan di Lists).
2. Pendaftaran publik Supabase dibiarkan menyala. Perlindungan spam: batas laju per pengguna dan katup 100 profil/jam dari 0011.
3. Authentication → URL Configuration: isi Site URL dengan alamat Pages-mu.
4. SQL Editor: jalankan `supabase/cleanup_test_leftovers.sql`.
5. Pastikan impor OSM terjadwal (cron atau scheduler luar). Tanpa itu data tidak diperbarui.

## Cloudflare Pages
1. Push folder ini ke GitHub (`.env` sudah di `.gitignore`; jangan commit `supabase/seed/dummy-accounts.local.json`).
2. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → pilih repo.
3. Build command `npm run build`, output directory `dist`.
4. Environment variables (Production dan Preview):
   - `VITE_SUPABASE_URL` = URL project
   - `VITE_SUPABASE_ANON_KEY` = publishable key (BUKAN service role)
   - `VITE_CONTACT_EMAIL` = email kontak yang tampil di Kebijakan Privasi (opsional tapi disarankan)
5. Deploy. Header keamanan dan CSP diambil dari `public/_headers`. Bila nanti memakai domain Supabase kustom atau penyedia peta lain, tambahkan ke `connect-src` / `img-src`.

## Pasang sebagai aplikasi (PWA)
- Android (Chrome): menu ⋮ → Instal aplikasi, atau tombol "Pasang di Layar Utama" di Edit Profile.
- iPhone (Safari saja): Bagikan → Tambah ke Layar Utama. Panduannya juga muncul di Edit Profile.
- Wajib HTTPS (Cloudflare Pages sudah HTTPS). Ikon di `public/icon-*.png` dibuat dari logo beresolusi kecil; ganti dengan ikon 512x512 dari Figma bila ada.

## Cek setelah live
- Daftar akun baru, login, tulis review, buka Nearby, hapus akun uji.
- Jalankan `python3 -I supabase/tests/live_flow_test.py <URL> <ANON_KEY>` (harus 77/77) dan `python3 -I supabase/tests/live_0012_test.py <URL> <ANON_KEY>` setelah 0012.
- Lupa password: pengguna memakai kode pemulihan (dibuat saat daftar atau di Edit Profile). Reset lewat email tidak tersedia karena login memakai username.
- Baca Kebijakan Privasi di aplikasi dan sesuaikan dengan kondisi sebenarnya (ini bukan nasihat hukum). Baca juga lisensi ODbL sebelum rilis publik.
