import {
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Home,
  Inbox,
  LifeBuoy,
  ListChecks,
  Paperclip,
} from "lucide-react";

import type { HandbookSection } from "../schema";

/** The Project Tracker handbook, by screen and by task. Copy follows the UI labels. */
export const HANDBOOK_SECTIONS: HandbookSection[] = [
  {
    id: "mulai",
    title: "Mulai di sini",
    icon: BookOpen,
    intro:
      "Project Tracker mempertemukan tim dan klien di satu tempat: progres project, milestone yang perlu disetujui, UAT, dan file hasil kerja. Menu dan tombol yang Anda lihat mengikuti peran Anda.",
    topics: [
      {
        title: "Peran dan apa yang bisa dilakukan",
        description: "Peran Anda tertulis di bawah nama pada sidebar.",
        points: [
          "Project Manager: membuat dan mengubah project, milestone, task, catatan, jadwal UAT, dan akses klien.",
          "Tim: melihat dan menandai task, mengunggah file, termasuk task dan file Internal.",
          "Marketing: mengelola Calon project dan link formulir untuk calon klien.",
          "Klien: memantau project, meninjau dan menyetujui milestone, serta mencatat hasil UAT.",
        ],
      },
      {
        title: "Masuk dan keluar",
        steps: [
          "Masuk dengan Username dan Kata sandi (atau lewat halaman login Monexa).",
          "Klien yang baru dibuatkan akun wajib mengganti password sementara saat login pertama.",
          "Untuk keluar, pilih Keluar di menu akun pada sidebar lalu konfirmasi.",
        ],
        note: 'Jika muncul "Sesi Anda telah berakhir", tekan Masuk kembali.',
      },
      {
        title: "Berpindah organisasi",
        description:
          "Jika Anda tergabung di lebih dari satu organisasi, klik nama organisasi di bawah logo lalu pilih organisasi lain. Halaman dimuat ulang sesuai akses Anda di sana.",
      },
    ],
  },
  {
    id: "beranda",
    title: "Beranda",
    icon: Home,
    href: "/beranda",
    intro:
      "Ringkasan harian: hal yang perlu Anda kerjakan dan kabar terbaru dari semua project Anda.",
    topics: [
      {
        title: "Isi Beranda",
        points: [
          "Sapaan berisi jumlah project aktif dan kabar baru atau hal yang perlu tindakan Anda.",
          "Perlu tindakan Anda (klien): milestone yang menunggu persetujuan dan UAT terjadwal. Tekan Tinjau untuk membukanya.",
          "7 hari terakhir: task selesai, file baru, dan perkiraan project yang selesai tepat waktu.",
          "Project Anda (desktop): progres tiap project dan milestone berikutnya.",
          "Kabar terbaru: update dari setiap project. Tekan Tandai semua dibaca bila sudah dibaca.",
        ],
        note: "Perkiraan selesai baru muncul setelah progres tercatat selama 7 hari.",
      },
    ],
  },
  {
    id: "calon-project",
    title: "Calon project",
    icon: Inbox,
    href: "/calon-project",
    access: "Untuk Marketing dan Project Manager",
    intro:
      "Tampung kebutuhan calon klien lewat formulir, tinjau jawabannya, lalu setujui menjadi project atau tolak.",
    topics: [
      {
        title: "Membagikan formulir",
        points: [
          "Link publik: satu link untuk siapa saja. Salin atau Kirim via WhatsApp. Membuat link baru membuat link lama tidak berlaku.",
          "Link website: menghubungkan formulir di website perusahaan. Cukup dipasang sekali, dan tetap berlaku walau link publik diganti. Menggantinya menghentikan formulir website sampai kode baru dipasang.",
          "Buat link undangan: link khusus satu calon klien. Isi Label (wajib), dan bila ada Perusahaan, Nama kontak, Email kontak. Klien bisa menyimpan draf dan melampirkan file.",
        ],
        note: "Link undangan hanya ditampilkan sekali. Salin sebelum menutup jendela.",
      },
      {
        title: "Status calon project",
        points: [
          "Draf: link undangan sudah dibuat, klien masih mengisi.",
          "Diajukan: formulir sudah dikirim dan menunggu tinjauan.",
          "Disetujui: sudah dibuat menjadi project.",
          "Ditolak: tidak dilanjutkan, alasan penolakan tersimpan.",
        ],
      },
      {
        title: "Meninjau dan menyetujui",
        steps: [
          "Buka tab Diajukan, lalu tekan Lihat detail.",
          "Periksa Kontak, jawaban klien, dan lampiran. Hubungi lewat WhatsApp bila perlu.",
          "Tekan Setujui, periksa Nama project, pilih Template milestone, lalu isi data PM dan tanggal.",
          "Biarkan Buat akun klien tercentang agar klien langsung bisa login, lalu tekan Setujui.",
          "Salin email dan password sementara (tampil sekali) atau Salin link login, lalu kirim ke klien.",
        ],
        note: 'Tombol Setujui hanya untuk Project Manager. Marketing melihat "Menunggu persetujuan PM".',
      },
      {
        title: "Menolak",
        description:
          "Tekan Tolak, isi Alasan penolakan (wajib), lalu Tolak. Alasan disimpan untuk tim.",
      },
    ],
  },
  {
    id: "project",
    title: "Daftar project",
    icon: FolderKanban,
    href: "/projects",
    intro: "Semua project yang bisa Anda akses, lengkap dengan kondisi, status, dan progresnya.",
    topics: [
      {
        title: "Mencari dan menyaring",
        points: [
          "Kotak ringkasan: Total, Sesuai jadwal, Berisiko, Bermasalah, Selesai, Menunggu persetujuan.",
          "Cari kode atau nama, lalu saring dengan Status dan Kondisi. Hapus filter untuk kembali ke semua.",
          "Chip Terlambat muncul jika target sudah lewat.",
          "Tekan Lihat detail untuk membuka project.",
        ],
      },
      {
        title: "Status dan kondisi",
        points: [
          "Status: Perencanaan, Berjalan, Ditunda, Selesai, Dibatalkan.",
          "Kondisi: Sesuai jadwal, Berisiko, Bermasalah.",
          "Keduanya diatur Project Manager lewat Ubah project.",
        ],
      },
      {
        title: "Membuat project (Project Manager)",
        steps: [
          "Tekan Tambah Project.",
          "Isi Nama (wajib), data PM, Deskripsi, URL staging, dan Versi.",
          "Pilih Template milestone bila ingin milestone dibuat otomatis.",
          "Atur Status, Kondisi, Tanggal mulai, dan Tanggal target, lalu Simpan.",
        ],
        note: "Kode project dibuat otomatis saat disimpan, berurutan per tahun (mis. PRJ-2026-001), dan tidak bisa diubah.",
      },
    ],
  },
  {
    id: "detail-project",
    title: "Detail project dan milestone",
    icon: ListChecks,
    intro:
      "Halaman detail berisi empat tab: Ringkasan, Aktivitas, Milestone, dan File. Hubungi PM tersedia di bagian atas.",
    topics: [
      {
        title: "Ringkasan dan Aktivitas",
        points: [
          "Kabar terbaru: catatan PM 7 hari terakhir dan ringkasan mingguan otomatis.",
          "Jadwal, Persetujuan, Deskripsi, dan Timeline pengiriman.",
          'Aktivitas: semua kejadian per hari. Garis "Sejak kunjungan terakhir Anda" menandai yang baru.',
        ],
      },
      {
        title: "Mengelola milestone dan task (Project Manager)",
        steps: [
          "Di tab Milestone, tekan Tambah milestone. Isi Judul, Deskripsi, dan Tenggat.",
          "Lewat menu Kelola, tambah task, ubah urutan, jadwalkan UAT (Siap UAT), atau Ajukan persetujuan.",
          "Centang task untuk menandainya selesai.",
        ],
        points: [
          "Status milestone: Belum mulai, Berjalan, Menunggu persetujuan, Disetujui, Perlu revisi.",
          "Task bertanda Internal tidak terlihat oleh klien.",
          "Task bertanda Temuan UAT dibuat dari skenario UAT yang gagal.",
        ],
      },
      {
        title: "Catatan dan akses klien (Project Manager)",
        points: [
          "Tulis catatan untuk berbagi kabar. Setiap Jumat ada pengingat jika minggu ini belum ada catatan.",
          "Akses klien → Tambah klien: isi Nama dan Email. Klien bisa memantau project dan menyetujui milestone.",
          "Cabut akses menghentikan akses klien ke project ini; akunnya tetap ada.",
        ],
      },
    ],
  },
  {
    id: "persetujuan",
    title: "Menyetujui milestone (klien)",
    icon: CheckCircle2,
    access: "Untuk klien",
    intro:
      "Saat tim selesai mengerjakan milestone, Anda diminta meninjau hasilnya. Persetujuan yang menunggu muncul di Beranda, Notifikasi, dan banner di halaman project.",
    topics: [
      {
        title: "Meninjau dan menyetujui",
        steps: [
          "Tekan Tinjau pada banner atau di Beranda.",
          "Periksa file hasil kerja dan daftar pekerjaan di milestone tersebut.",
          "Jika ada UAT, pastikan semua skenario sudah diuji.",
          "Tekan Setujui (catatan opsional), atau Minta revisi dengan catatan apa yang perlu diperbaiki.",
        ],
        note: "Belum ada file? Tanyakan link atau file hasil kerja kepada PM sebelum menyetujui.",
      },
      {
        title: "Setelah Minta revisi",
        description:
          "Milestone berstatus Perlu revisi. Tim memperbaikinya lalu mengajukan persetujuan lagi. Skenario UAT yang gagal menjadi task di sprint berikutnya.",
      },
    ],
  },
  {
    id: "uat",
    title: "UAT",
    icon: ClipboardCheck,
    intro:
      "User Acceptance Test: klien mencoba hasil kerja berdasarkan skenario uji sebelum menyetujui milestone.",
    topics: [
      {
        title: "Menjadwalkan UAT (Project Manager)",
        steps: [
          "Di menu Kelola milestone, pilih Siap UAT.",
          "Isi Tanggal, Jam, Durasi, serta Link meeting dan URL staging bila ada.",
          "Tambahkan skenario uji satu per satu dengan Tambah skenario.",
          "Tekan Jadwalkan UAT.",
        ],
      },
      {
        title: "Mengikuti UAT (klien)",
        steps: [
          "Tekan Gabung meeting atau Buka staging. Tambah ke kalender agar tidak terlewat.",
          "Coba setiap skenario, lalu tandai Lulus atau Gagal.",
          "Untuk Gagal, tulis apa yang tidak sesuai. Lampirkan screenshot lewat tab File bila perlu.",
          "Tekan Simpan hasil.",
        ],
        note: 'Pengingat "UAT dimulai 1 jam lagi" muncul di Notifikasi.',
      },
      {
        title: "Status UAT",
        points: ["Terjadwal, Sedang diuji, Lulus, Ada temuan, Dibatalkan."],
      },
    ],
  },
  {
    id: "file",
    title: "File",
    icon: Paperclip,
    intro: "Semua file hasil kerja dan lampiran project ada di tab File.",
    topics: [
      {
        title: "Mengunggah file",
        steps: [
          "Buka tab File, seret file ke kotak unggah.",
          "Pilih milestone terkait (atau Tanpa milestone).",
          "Tim bisa mencentang Internal agar file tidak terlihat oleh klien.",
          "Tekan Unggah.",
        ],
        points: [
          "PDF, gambar (PNG, JPG, WebP), Word, Excel, PowerPoint, ZIP, TXT, CSV.",
          "Maksimal 25 MB per file.",
        ],
      },
      {
        title: "Melihat dan mengunduh",
        description: "Gunakan Lihat untuk pratinjau dan Unduh untuk menyimpan file.",
      },
    ],
  },
  {
    id: "notifikasi",
    title: "Notifikasi",
    icon: Bell,
    href: "/notifikasi",
    intro:
      "Lonceng di kanan atas (desktop) atau tab Notifikasi (mobile) mengumpulkan semua yang perlu Anda perhatikan.",
    topics: [
      {
        title: "Isi notifikasi",
        points: [
          "UAT yang akan dimulai, dengan tautan Gabung meeting.",
          "Milestone yang menunggu persetujuan Anda.",
          "Calon project baru yang diajukan (Marketing dan PM).",
          "Pengingat catatan mingguan (PM, setiap Jumat).",
          "Aktivitas terbaru dari project Anda. Tekan Tandai semua dibaca untuk membersihkan.",
        ],
      },
    ],
  },
  {
    id: "masalah-umum",
    title: "Masalah umum",
    icon: LifeBuoy,
    intro: "Hal yang sering ditanyakan beserta penyelesaiannya.",
    topics: [
      {
        title: "Tombol Setujui tidak aktif",
        description:
          "Jika milestone punya UAT, Setujui baru aktif setelah semua skenario diuji. Tandai sisa skenario sebagai Lulus atau Gagal.",
      },
      {
        title: "Project tidak muncul",
        description:
          "Project hanya terlihat setelah PM memberi Anda akses. Pastikan juga Anda berada di organisasi yang benar, lalu hubungi PM.",
      },
      {
        title: "Link formulir tidak berlaku",
        description:
          "Link publik lama tidak berlaku setelah link baru dibuat. Minta link terbaru kepada tim.",
      },
      {
        title: "Password sementara hilang",
        description:
          "Password sementara hanya tampil sekali. Minta admin organisasi melakukan reset password.",
      },
    ],
  },
];
