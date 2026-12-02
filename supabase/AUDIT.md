# Audit keamanan dan alur BiteBox (2 Des 2026)

## Cara uji
| Uji | Hasil |
|---|---|
| RLS + constraint, Postgres lokal (`tests/rls_tests.sql`) | 78/78 lolos |
| Keamanan 0011, Postgres lokal (`tests/security_tests.sql`) | 15/15 lolos. Tanpa 0011: 6 gagal, termasuk serangan foto diary |
| Alur penuh via REST ke Supabase sungguhan, 3 akun (`tests/live_flow_test.py`) | 76/77 lolos. Satu gagal = foto diary private bocor (sudah ada perbaikannya di 0011, belum dijalankan di Supabase) |
| Alur UI di browser, akun baru (daftar sampai login ulang) | 24/25 lolos. Satu "gagal" adalah pengecekan toast Lists yang kelewat waktu; datanya sendiri tersimpan |

## Pembaruan (fitur foto, edit/hapus, dua pengguna)
| Uji | Hasil |
|---|---|
| Browser: upload foto review (kompres 3200x2400 -> 1600 px), diary 2 foto privat, ganti avatar, edit/hapus review dan diary, bagikan ke clipboard | 15/17 otomatis lolos; 2 sisanya salah ukur di skrip uji, hasilnya terverifikasi manual (unggah 200, gambar 1600 px) |
| Browser, 2 pengguna: foto diary teman via signed URL, Food Twin, vote grup, balasan | 9/9 lolos, termasuk realtime vote dan balasan tanpa refresh |

## Pembaruan 0012 (foto banyak, cover, kamera, reset password, PWA)
| Uji | Hasil |
|---|---|
| Postgres lokal: RLS, keamanan, dan `recovery_tests.sql` (multi-foto, cover, kode pemulihan, kunci 5x salah, sekali pakai, sesi dicabut) | 78/78, 15/15, 23/23 |
| Browser: PWA (manifest, syarat instalasi Chrome, service worker, buka offline), kamera/galeri, 5 foto, ganti password, panduan pasang | 17/17 lolos |
| `live_0012_test.py` di Supabase sungguhan (0012 sudah dijalankan) | 21/21 lolos |
| Browser di Supabase sungguhan: kode pemulihan saat daftar, review 5 foto, cover, edit foto, reset password lewat UI | 12/14 otomatis; 2 sisanya salah hitung di skrip (kartu Top 4 Signature menambah satu gambar), fotonya benar |

## Temuan
| # | Tingkat | Temuan | Status |
|---|---|---|---|
| 1 | Tinggi (terbukti) | Foto diary privat bisa dibuka orang lain: pasang path foto korban di diary sendiri, lalu baca lewat storage. Di Supabase asli, penyerang mendapat HTTP 200 | Perbaikan di `0011` (belum dijalankan) |
| 2 | Sedang | `/auth/v1/signup` publik masih aktif. Dibatasi email/validasi domain, tapi `register` bisa dilewati | Matikan "Allow new users to sign up" di Supabase Auth, lalu tes `register` lagi. Katup 100 profil/jam ada di `0011` |
| 3 | Sedang | Tidak ada batas laju konten (review, diary, balasan, follow, rencana) | Batas per jam di `0011` |
| 4 | Rendah | `image_path` menerima skema apa pun (javascript:, http:) atau path folder orang lain | Hanya https atau folder sendiri (`0011`) |
| 5 | Info | Profil, follow, dan review terbaca semua pengguna login (sesuai desain). Fungsi `is_mutual` dll bisa dipanggil langsung tapi tidak membuka data baru | Tidak diubah |
| 6 | Info | Profil dan follow dimuat sekaligus di klien. Cukup untuk beta, tidak untuk ribuan pengguna | Perlu paginasi nanti |

## Lolos uji (dari live_flow_test)
Anon tidak bisa baca tabel apa pun; user tidak bisa ubah atau hapus data orang lain (profil, review, diary, restoran OSM, rencana, list); satu review per restoran, rating 1–5, teks maks 2000; diary public/friends_only/private tepat; like ganda dan vote ganda ditolak; undangan rencana hanya untuk teman mutual; non-anggota tidak bisa melihat atau vote; batas 5 restoran baru per 24 jam; upload ke folder orang lain dan non-gambar ditolak; hapus akun menghapus akun dan file storage.

## Belum teruji / belum ada
Safari/iPhone (termasuk pemilih foto dan kamera), reset password (butuh email asli), login Google, cover profil yang bisa diganti (belum ada kolomnya), review hanya 1 foto (kolom `image_path` tunggal), persetujuan daftar belum tercatat di database, perbaikan 0011 belum dijalankan di Supabase.
