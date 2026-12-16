# Batas keamanan demonstrasi

Aplikasi ini belum aman untuk produksi atau data perusahaan. Akun, kata sandi hash, sesi, role, data, dan file berada pada storage browser yang dapat dibaca/diubah pemilik perangkat. Semua pengguna browser yang sama berbagi basis data lokal; tidak ada jaminan isolasi antar akun. Admin/User merupakan demonstrasi alur antarmuka, bukan kontrol akses. Endpoint unggah contoh hanya memeriksa ekstensi/ukuran dan tidak menyimpan data.

## Sebelum pemakaian produksi
1. Integrasikan Supabase Auth SSR, verifikasi pengguna server-side, serta otorisasi berbasis database, bukan nilai role dari browser.
2. Terapkan RLS untuk seluruh tabel dan kebijakan bucket privat; uji akses anonim, lintas pengguna dan admin.
3. Validasi MIME/magic bytes, ekstensi dan ukuran di server; pindai malware bila perlu; implementasikan unduh terotorisasi.
4. Tambahkan audit log server-side, rate limiting, CSRF/session policy yang sesuai dan header CSP/security.
5. Hilangkan mode pendaftaran bebas admin, setelan sign-up/SMTP/redirect secara aman, dan uji E2E di staging.
6. Jangan masukkan informasi perusahaan sensitif selama penyimpanan masih berbasis browser.
