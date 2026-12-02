BITEBOX (VITE + REACT + SUPABASE)

MENJALANKAN
1. npm install
2. Salin .env.example menjadi .env, isi:
     VITE_SUPABASE_URL=https://<project-ref>.supabase.co
     VITE_SUPABASE_ANON_KEY=<publishable / anon key>
   Hanya anon (publishable) key. Service key TIDAK boleh masuk frontend.
3. npm run dev  -> http://localhost:5173
4. Deploy (Cloudflare Pages): npm run build, isi dua variabel yang sama di dashboard.

YANG SUDAH TERSAMBUNG KE SUPABASE
- Daftar (Edge Function "register") dan login username + password, sesi tersimpan, logout.
- Taste Profile (tabel taste_profiles), edit profil (nama, bio, lokasi).
- Restoran dari tabel restaurants (hasil impor OSM) + statistik review, menu favorit.
- Review, diary (pilihan visibilitas: Teman / Publik / Hanya Saya, default Teman), like, balasan.
- Follow / unfollow, daftar followers / following / mutual. Teman = saling follow.
- Lists "Want to eat", rencana makan grup, vote. Realtime untuk vote dan balasan.
- Food Twin dihitung dari Taste Profile yang boleh dibaca (diri sendiri, mutual, anggota rencana yang berbagi selera).
- Kode ada di src/lib/supabase.js (client) dan src/lib/api.js (query + pemetaan data).

KEPUTUSAN KECIL (bisa diubah)
- Username tidak bisa diubah di Edit Profil: username adalah identitas login (email teknis username@users.bitebox.app).
- Teks harga dari tier: $ <25 rb, $$ 25-75 rb, $$$ 75-150 rb, $$$$ >150 rb per orang.
- Restoran tanpa foto memakai placeholder lokal (huruf pertama nama) agar tidak ada ribuan request gambar.
- Explore menampilkan 40 tempat dulu, tombol "Tampilkan lebih banyak" untuk sisanya.
- Jarak hanya dihitung setelah menekan "Jarak Terdekat" dan mengizinkan lokasi.
- Foto review/diary/avatar diunggah dari perangkat (dikompres di klien) ke Supabase Storage. Review dan diary sampai 5 foto, bisa dari kamera. Cover profil bisa diganti.
- Toggle demo normal/loading/error di Explore dihapus; state loading dan error sekarang memakai kondisi asli.
- supabase/migrations/0010_list_items_dish_note.sql OPSIONAL: tambah kolom menu + catatan untuk Lists.

FITUR TAMBAHAN (ROUND 2)
- Cari teman: Profil -> angka Followers/Following -> kolom cari di Connections (cari username atau nama ke seluruh pengguna, lalu Follow).
  Bisa juga dari Feed: ketuk nama penulis review/diary -> profilnya -> Follow.
- Nearby: Explore -> chip "Nearby". Peta OpenStreetMap (Leaflet) dengan pin rating untuk tempat yang sudah direview, daftar di bawah peta, izin lokasi diminta saat dibuka.
  Tile memakai tile.openstreetmap.org (untuk produksi dengan trafik besar, pindah ke penyedia tile sendiri/berbayar sesuai kebijakan OSM).
- Atribusi "(c) OpenStreetMap contributors" ada di Explore, detail tempat, dan peta.
- Data dummy: supabase/seed/seed_dummy.py membuat 10 akun dm_* (password acak di dummy-accounts.local.json, JANGAN di-commit),
  ~120 review di restoran Bandung, diary, dan follow antar dummy. Hapus semua: python3 -I supabase/seed/cleanup_dummy.py <URL> <ANON_KEY>
- Login/Register dan bottom nav mengikuti desain Figma. Google login dan "Forgot Password" tidak dipasang
  (butuh Google Cloud dan email asli; saat ini login memakai username).

KEAMANAN
- 0011_security_hardening.sql (foto diary, batas laju, hapus Jakarta) dan 0012_multi_photo_cover_recovery.sql (multi-foto, cover, kode pemulihan) dijalankan di SQL Editor.
- Pendaftaran publik Supabase dibiarkan menyala (katup 100 profil/jam ada di 0011).
- Laporan lengkap: supabase/AUDIT.md. Sisa data uji: supabase/cleanup_test_leftovers.sql.

BELUM DIKERJAKAN (butuh persetujuan UI atau di luar cakupan)
- Reset password lewat email (diganti kode pemulihan karena login memakai username).
- PWA, ilustrasi latar halaman login (butuh file aset dari Figma).
- Migrasi 0006-0009 dan kode Edge Function register / delete-account / import-osm versi terbaru ada di Supabase, belum di repo ini.

FOTO MAKANAN
Foto ada di public/images/food (42 file, dari Wikimedia Commons berlisensi CC/Public Domain).
Data kredit ada di src/lib/foodCredits.json dan tampil di aplikasi lewat "Kredit foto".
Aturan pemetaan nama makanan/tempat ke foto ada di src/lib/foodImages.js.
