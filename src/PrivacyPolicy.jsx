import React from "react";

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL || "";

const SECTIONS = [
  {
    t: "Data yang kami simpan",
    b: [
      "Akun: username dan kata sandi (disimpan terenkripsi oleh layanan autentikasi). Kami tidak meminta email asli.",
      "Profil: nama tampil, bio, lokasi yang kamu tulis sendiri, dan foto profil bila ada.",
      "Aktivitas: review, diary beserta visibilitasnya, balasan, like, daftar tersimpan, rencana makan bareng, vote, dan siapa yang kamu ikuti.",
      "Selera: tingkat pedas, manis, dan gurih yang kamu atur di Taste Profile.",
    ],
  },
  {
    t: "Lokasi perangkat",
    b: [
      "Lokasi GPS hanya dipakai di perangkatmu untuk menampilkan jarak dan peta Nearby, setelah kamu mengizinkannya. Koordinatmu tidak dikirim atau disimpan di server kami.",
    ],
  },
  {
    t: "Siapa yang bisa melihat",
    b: [
      "Profil, review, dan daftar follow terlihat oleh pengguna BiteBox yang sudah login.",
      "Diary mengikuti pilihanmu: Publik (semua pengguna login), Teman (hanya yang saling follow denganmu), atau Hanya Saya.",
      "Taste Profile hanya terlihat olehmu, teman yang saling follow, dan anggota rencana makan yang berbagi selera.",
    ],
  },
  {
    t: "Tujuan dan penyimpanan",
    b: [
      "Data dipakai untuk menjalankan fitur BiteBox (feed, rekomendasi, Food Twin, rencana makan). Kami tidak menjual data dan tidak memasang iklan.",
      "Data disimpan di Supabase (server di Singapura). Data tempat makan bersumber dari OpenStreetMap, © OpenStreetMap contributors (lisensi ODbL).",
    ],
  },
  {
    t: "Hak kamu",
    b: [
      "Kamu bisa mengubah profil kapan saja di Edit Profile.",
      "Kamu bisa menghapus akun lewat Edit Profile, lalu Hapus Akun. Akun, data pribadi, dan file foto yang kamu unggah ikut terhapus dan tidak bisa dipulihkan.",
    ],
  },
  {
    t: "Anak-anak",
    b: ["BiteBox ditujukan bagi pengguna 13 tahun ke atas."],
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="space-y-4 text-xs leading-relaxed text-[#44403C]">
      <p>
        Kebijakan ini menjelaskan bagaimana BiteBox mengelola data pribadimu, sejalan dengan UU No. 27 Tahun 2022
        tentang Pelindungan Data Pribadi.
      </p>
      {SECTIONS.map((s) => (
        <section key={s.t}>
          <h3 className="text-xs font-extrabold text-[#1E1B18]">{s.t}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {s.b.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      ))}
      {CONTACT && (
        <p>
          Pertanyaan atau permintaan terkait datamu:{" "}
          <a className="font-bold text-[#D9462F]" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
        </p>
      )}
      <p className="text-[10px] text-[#78716C]">Terakhir diperbarui: 2 Desember 2026.</p>
    </div>
  );
}
