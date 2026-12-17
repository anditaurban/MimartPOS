# STARTING PROMPT — POS MINIMARKET

Baca `AGENTS.md` dan seluruh dokumen di folder `docs/` terlebih dahulu. Dokumen tersebut adalah Source of Truth project POS Minimarket.

## Tugas Saat Ini
Kerjakan **Phase 0 dan Phase 1 saja: FRONTEND FIRST menggunakan Next.js + TypeScript + Tailwind CSS**.

Bangun frontend POS minimarket untuk Owner, Admin, Kasir, dan Staff sesuai PRD, USER-FLOW, dan UI-GUIDELINE. Gunakan mock data serta mock service lokal agar semua alur MVP dapat didemokan tanpa backend.

## Prioritas Implementasi
1. Setup Next.js App Router, TypeScript, Tailwind CSS.
2. Buat app shell responsive dengan sidebar dan topbar.
3. Buat login/role demo.
4. Implementasikan Dashboard.
5. Implementasikan POS lengkap: pencarian produk, kategori, keranjang, kuantitas, diskon mock, metode pembayaran, kembalian, dan preview struk.
6. Implementasikan Produk/Kategori, Stok/Penyesuaian, Supplier/Pembelian, Transaksi, Laporan, Pengguna, dan Pengaturan.
7. Lengkapi loading, empty, error, success, validasi form, serta konfirmasi aksi.
8. Jalankan lint, typecheck, dan build; perbaiki error.

## Larangan Mutlak
JANGAN membuat atau menjalankan:
- Database MySQL atau koneksi database.
- SQL, schema.sql, migration, seed database.
- ORM/model database.
- Backend Node.js/Express atau server API.
- Endpoint REST API atau integrasi API nyata.

Dokumen DATABASE-SPEC.md dan API-SPEC.md hanya menjadi acuan rancangan untuk fase mendatang. Jangan mengeksekusinya sekarang.

## Prinsip UI/UX
Buat tampilan modern, bersih, profesional, cepat digunakan, ramah touchscreen, dan konsisten. Hindari AI-slop, dekorasi berlebihan, dashboard penuh chart, abstraksi yang tidak diperlukan, dan fitur di luar scope.

## Approval Gate
Setelah seluruh frontend MVP siap:
1. Berikan ringkasan halaman/fitur.
2. Berikan instruksi menjalankan aplikasi dan akun/role demo.
3. Jelaskan bagian yang masih menggunakan mock data.
4. Laporkan hasil lint, typecheck, dan build.
5. Tampilkan hasil agar pengguna dapat memvalidasi UI.

**Setelah itu STOP dan tunggu persetujuan eksplisit pengguna. Jangan melanjutkan database atau backend sebelum pengguna menyatakan tampilan sudah fix/disetujui.**
