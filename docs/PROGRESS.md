# Progres RWV WorkHub

## Status saat ini
- [x] Scaffold Next.js App Router dan server preview
- [x] UI shell role-aware berbahasa Indonesia, navigasi responsif, tema corporate navy
- [x] Pendaftaran/masuk lokal, autentikasi demonstrasi per-browser
- [x] Pustaka arsip umum untuk semua akun pada browser yang sama; metadata localStorage dan file IndexedDB
- [x] Upload/download arsip, filter/pencarian, pin, soft delete/restore
- [x] Tugas dengan nama assignee, status, histori dan komentar; admin dapat melihat semua tugas
- [x] Pengumpulan tugas dengan catatan dan beberapa lampiran, max 50 MB/file; unduh lampiran dari detail
- [x] Alur review, revisi, resubmit, approval dan rejection dicatat pada timeline
- [ ] `npx tsc --noEmit` dan production build setelah pembaruan alur tugas
- [ ] Uji browser interaktif end-to-end belum dilakukan

## Batasan penting
- Penyimpanan tetap demo-local: localStorage + IndexedDB hanya tersedia di browser/perangkat yang sama. Belum ada Supabase Auth, PostgreSQL/RLS atau Storage; bukan autentikasi aman atau sistem produksi multi-user.
- Berkas submission dan arsip tidak tersinkron ke perangkat atau akun lain. Jangan gunakan data bisnis sensitif.
- Konten seed bersifat contoh. Kategori, notifikasi dan manajemen sesi juga masih demo.
- Endpoint `/api/file/[id]` memvalidasi tipe/ukuran upload saja; bukan penyimpanan bersama.
