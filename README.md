# RWV WorkHub
Regional Wholesale & Value Chain Workspace

Antarmuka workspace berbahasa Indonesia untuk arsip, tugas, monitoring tautan dan alur review admin/user.

## Menjalankan
```bash
pnpm install
pnpm dev
```
Buka preview yang disediakan platform. Build produksi: `pnpm build`.

## Demo saat ini
Aplikasi saat ini menggunakan localStorage dan IndexedDB pada browser untuk data/berkas demo. Pendaftaran dan masuk hanya berlaku pada browser/perangkat yang sama; pilihan Admin/User adalah simulasi dan BUKAN otorisasi aman. Jangan gunakan data rahasia atau untuk kerja produksi. Dokumen dan tugas bertanda contoh adalah konten demonstrasi.

## Integrasi backend nanti
Lapisan tipe dan akses demo saat ini berada di `src/lib/demo-store.ts`, komponen pengalaman di `src/components/workspace.tsx`; ganti persistence dengan Supabase Auth, PostgreSQL + RLS dan Storage sebelum pemakaian multi-user/produksi. Jangan percaya role yang berasal dari browser. Endpoint validasi upload contoh di `src/app/api/file/[id]/route.ts` belum menyimpan berkas.

## Fitur demo yang tersedia
Pendaftaran akun User/Admin, masuk/keluar, dashboard, pustaka arsip, kategori, unggah dan unduh lokal, tautan monitoring, pencarian, sematkan, hapus soft/restore, tugas, pengumpulan, komentar, permintaan revisi/persetujuan admin, daftar pengguna, kategori, aktivitas, profil.
