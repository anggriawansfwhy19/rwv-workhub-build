# Rancangan integrasi data (belum terpasang)

## Data layer demo saat ini
- `users`: profil, role dan status; kredensial demo terpisah dalam localStorage sebagai SHA-256. Ini bukan autentikasi aman.
- `docs`: metadata arsip. Blob file disimpan di IndexedDB lokal oleh ID.
- `tasks`: penugas, assignee, status, catatan submit, komentar dan histori.
- `activities`: catatan aksi lokal.

## Target integrasi berikutnya
Gunakan Supabase Auth untuk identitas; tabel `profiles`, `documents`, `document_versions`, `tasks`, `task_submissions`, `task_comments`, `task_status_history`, `notifications`, `activity_logs`, `categories`, `tags`, `document_tags`. Seluruh tabel dibatasi RLS; role admin hanya melalui mekanisme server yang tervalidasi. File di bucket privat, path per pemilik/entitas, signed URL singkat. Migrasi harus diaudit terhadap project sebelum perubahan dan tidak menjatuhkan data eksisting.

## Status
Tidak ada koneksi Supabase, migrasi SQL, bucket, RLS, seed data server atau Realtime yang dibuat maupun diuji pada tahap frontend ini.
