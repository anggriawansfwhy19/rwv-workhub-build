# RWV WorkHub
Regional Wholesale & Value Chain Workspace

Antarmuka workspace berbahasa Indonesia untuk arsip, tugas, monitoring tautan dan alur review admin/user.

## Menjalankan
```bash
pnpm install
pnpm dev
```
Buka preview yang disediakan platform. Build produksi: `pnpm build`.

## Backend bersama (akun dan alur tugas)
Autentikasi, profil user/admin, tugas, pengumpulan, review, komentar, notifikasi dan lampiran tugas menggunakan Supabase Auth, PostgreSQL/RLS, RPC dan Storage. Karena itu user dan admin dapat memakai browser/perangkat berbeda tetapi tetap melihat tugas yang sama. Arsip dokumen non-tugas dan aktivitas dashboard tetap disimpan lokal di browser.

1. Buat project Supabase dan salin `.env.example` menjadi `.env.local`.
2. Isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dari pengaturan project. Gunakan publishable key, jangan pernah memasukkan `service_role` key ke variabel `NEXT_PUBLIC_*`.
3. Jalankan SQL di `supabase/migrations/20261216090000_shared_task_workflow.sql` melalui Supabase SQL Editor.
4. Di Supabase Authentication, aktifkan email sign-up dan atur URL redirect aplikasi (untuk lokal: `http://localhost:3000/dashboard`).
5. Untuk membuat admin, tambahkan alamat email terlebih dahulu ke allowlist privat melalui SQL Editor:
   ```sql
   insert into public.admin_email_allowlist (email)
   values (lower('admin@example.com'));
   ```
   Setelah itu daftarkan akun dengan email tersebut dan pilih peran Admin. Peran ditetapkan oleh trigger database; pilihan peran dari browser saja tidak memberi hak admin. User biasa dapat langsung mendaftar dan kemudian dipilih saat admin membuat tugas.
6. Jalankan ulang `pnpm dev` setelah mengubah `.env.local`.

Jangan gunakan data rahasia sebelum konfigurasi dan kebijakan akses project ditinjau untuk kebutuhan organisasi. Role dan akses tugas dibatasi di database; jangan mengandalkan nilai role dari browser.

## Penyimpanan lokal
Arsip dokumen, pengaturan pustaka dan aktivitas demo tetap menggunakan localStorage/IndexedDB dan hanya tersedia pada browser yang mengunggahnya. Endpoint `src/app/api/file/[id]/route.ts` masih hanya memvalidasi unggahan arsip umum; lampiran tugas menggunakan Supabase Storage.

## Fitur demo yang tersedia
Pendaftaran akun User/Admin, masuk/keluar, dashboard, pustaka arsip, kategori, unggah dan unduh lokal, tautan monitoring, pencarian, sematkan, hapus soft/restore, tugas, pengumpulan, komentar, permintaan revisi/persetujuan admin, daftar pengguna, kategori, aktivitas, profil.
