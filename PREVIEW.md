# Preview SOT — POS Minimarket

Dokumen lengkap tersedia pada folder `docs/`. Ringkasan isi:

## PRD.md

**Status:** Draft SOT — Frontend-first   **Versi:** 1.0   **Bahasa aplikasi:** Indonesia   **Mata uang:** Rupiah (IDR)  ## 1. Ringkasan Produk Aplikasi web POS Minimarket membantu pemilik dan tim operasional mengelola penjualan, produk, persediaan, pembelian, pengguna, dan laporan dalam satu aplikasi. Produk dibangun bertahap dengan pendekatan frontend-first. Tahap awal hanya menghasilkan antarmuka Next.js menggunakan mock data; database dan backend tidak boleh dibuat sebelum UI disetujui pengguna.  ## 2. Tujuan - Mempercepat transaksi kasir dan mengurangi kesalahan pencatatan. - Menyediakan informasi stok yang konsisten. - Memudahkan pencatatan pembelian dan penerimaan barang. - Memberikan  ...

## USER-FLOW.md

## 1. Login dan Pemilihan Role 1. Pengguna membuka halaman login. 2. Mengisi email/username dan password. 3. Sistem memvalidasi kredensial (pada frontend awal gunakan simulasi). 4. Pengguna diarahkan ke dashboard sesuai role. 5. Pengguna dapat logout melalui menu profil.  ## 2. Owner — Monitoring 1. Owner membuka Dashboard. 2. Melihat omzet, transaksi, estimasi laba kotor, dan stok menipis. 3. Memilih rentang tanggal untuk memperbarui ringkasan. 4. Membuka laporan penjualan atau persediaan. 5. Mengelola pengguna dan pengaturan minimarket bila diperlukan.  ## 3. Admin — Pengelolaan Produk 1. Buka Produk. 2. Cari/filter produk atau pilih Tambah Produk. 3. Isi nama, SKU/barcode, kategori, satua ...

## UI-GUIDELINE.md

## 1. Arah Visual Gunakan gaya modern retail SaaS: bersih, tegas, praktis, dan berorientasi operasional. Hindari dekorasi berlebihan, gradient tanpa fungsi, glassmorphism berlebihan, ilustrasi generik, dan komponen yang hanya mempercantik tanpa membantu pekerjaan.  **Usulan palet:** - Primary: emerald/dark green untuk identitas retail dan aksi utama. - Neutral: slate/gray untuk latar, border, dan teks. - Success: green; warning: amber; danger: red; info: blue. - Latar utama terang, panel putih, border halus, bayangan minimal.  ## 2. Tipografi dan Komponen - Gunakan font sans-serif modern yang mudah dibaca. - Hierarki jelas: page title, section title, label, helper text. - Radius konsisten da ...

## DATABASE-SPEC.md

**Status:** Rancangan konseptual — belum boleh dieksekusi sebelum Gate A (UI approved).  ## 1. Prinsip - Database target: MySQL 8+ dengan InnoDB dan utf8mb4. - Gunakan primary key konsisten (BIGINT atau UUID; rekomendasi MVP: BIGINT UNSIGNED auto increment). - Simpan waktu menggunakan DATETIME dengan standar zona waktu aplikasi yang konsisten. - Nilai uang gunakan DECIMAL, bukan FLOAT. - Produk/transaksi historis dinonaktifkan/diarsipkan, bukan hard delete. - Perubahan stok wajib menghasilkan stock movement. - Semua tabel operasional memiliki created_at dan updated_at bila relevan.  ## 2. Entitas Utama | Tabel | Tujuan | Kolom penting | |---|---|---| | users | Akun pengguna | id, name, usern ...

## API-SPEC.md

**Status:** Kontrak rancangan — implementasi ditunda sampai UI dan database disetujui.  ## 1. Arsitektur - Frontend: Next.js (aplikasi terpisah). - Backend: Node.js + Express.js REST API (project terpisah). - Database: MySQL. - Komunikasi melalui HTTPS JSON API. - Frontend tidak mengakses database secara langsung. - URL API berasal dari environment variable, bukan hardcoded.  ## 2. Konvensi - Base path: `/api/v1`. - JSON request/response. - Waktu ISO 8601; uang dalam integer rupiah atau decimal string yang disepakati sebelum implementasi. - Pagination: `page`, `limit`; response menyertakan `data` dan `meta`. - Filter dan sorting menggunakan query parameter yang tervalidasi. - Error konsisten ...

## BUSINESS-RULE.md

## 1. Produk - SKU wajib diisi dan unik. - Barcode opsional, tetapi jika diisi harus unik. - Harga modal dan harga jual tidak boleh negatif. - Harga jual yang lebih rendah dari harga modal boleh disimpan hanya dengan peringatan/izin sesuai kebijakan owner. - Produk yang pernah digunakan dalam transaksi tidak dihapus permanen; ubah menjadi nonaktif.  ## 2. Penjualan - Transaksi hanya dapat diselesaikan jika keranjang berisi minimal satu item. - Kuantitas setiap item harus bilangan positif. - Stok harus cukup saat transaksi dikonfirmasi. - Harga dan total dihitung ulang oleh backend pada fase API. - Diskon hanya dapat diberikan oleh role yang memiliki izin; batas diskon dapat diatur owner. - T ...

## IMPLEMENTATION-PLAN.md

## Prinsip Eksekusi Frontend dikerjakan dan divalidasi lebih dahulu. Tidak ada pekerjaan database/backend sebelum pengguna menyetujui UI secara eksplisit. Agent wajib berhenti pada setiap approval gate.  ## Phase 0 — SOT Review & Frontend Setup - Baca `AGENTS.md` dan seluruh dokumen dalam `docs/`. - Konfirmasi asumsi yang berdampak besar; jangan memperluas scope. - Setup Next.js + TypeScript + Tailwind CSS. - Buat struktur layout, routing, design tokens, komponen dasar, dan mock data. - Tidak membuat backend, database, migration, atau API.  **Output:** aplikasi Next.js dapat dijalankan dengan shell/layout dasar.  ## Phase 1 — Frontend MVP Urutan implementasi: 1. Login mock dan role switch un ...

## AGENTS.md

## Peran Agent Bertindak sebagai system analyst, product owner, frontend developer, UI/UX designer, dan prompt engineer profesional. Prioritaskan implementasi yang sederhana, hemat token, mudah dirawat, anti-AI-slop, dan tidak over-engineering.  ## Source of Truth Sebelum bekerja, baca: 1. `docs/PRD.md` 2. `docs/USER-FLOW.md` 3. `docs/UI-GUIDELINE.md` 4. `docs/DATABASE-SPEC.md` 5. `docs/API-SPEC.md` 6. `docs/BUSINESS-RULE.md` 7. `docs/IMPLEMENTATION-PLAN.md`  Jika ada konflik, jangan menebak. Utamakan instruksi terbaru pengguna; setelah itu PRD dan dokumen terkait. Laporkan konflik yang memengaruhi scope.  ## Aturan Keras Fase **Saat ini hanya Phase 0 dan Phase 1 (frontend).** - Gunakan Next ...

## STARTING-PROMPT.md

Baca `AGENTS.md` dan seluruh dokumen di folder `docs/` terlebih dahulu. Dokumen tersebut adalah Source of Truth project POS Minimarket.  ## Tugas Saat Ini Kerjakan **Phase 0 dan Phase 1 saja: FRONTEND FIRST menggunakan Next.js + TypeScript + Tailwind CSS**.  Bangun frontend POS minimarket untuk Owner, Admin, Kasir, dan Staff sesuai PRD, USER-FLOW, dan UI-GUIDELINE. Gunakan mock data serta mock service lokal agar semua alur MVP dapat didemokan tanpa backend.  ## Prioritas Implementasi 1. Setup Next.js App Router, TypeScript, Tailwind CSS. 2. Buat app shell responsive dengan sidebar dan topbar. 3. Buat login/role demo. 4. Implementasikan Dashboard. 5. Implementasikan POS lengkap: pencarian pro ...

Root project juga memuat `AGENTS.md` dan `STARTING-PROMPT.md`.
