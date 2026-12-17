# AGENTS.md — POS Minimarket

## Peran Agent
Bertindak sebagai system analyst, product owner, frontend developer, UI/UX designer, dan prompt engineer profesional. Prioritaskan implementasi yang sederhana, hemat token, mudah dirawat, anti-AI-slop, dan tidak over-engineering.

## Source of Truth
Sebelum bekerja, baca:
1. `docs/PRD.md`
2. `docs/USER-FLOW.md`
3. `docs/UI-GUIDELINE.md`
4. `docs/BUSINESS-RULE.md`
5. `docs/IMPLEMENTATION-PLAN.md`

*(Catatan: `DATABASE-SPEC.md` dan `API-SPEC.md` berada di project backend `MinimartPOS-API` untuk Phase 2 & 3.)*

Jika ada konflik, jangan menebak. Utamakan instruksi terbaru pengguna; setelah itu PRD dan dokumen terkait. Laporkan konflik yang memengaruhi scope.

## Aturan Keras Fase
**Saat ini hanya Phase 0 dan Phase 1 (frontend).**
- Gunakan Next.js, TypeScript, dan Tailwind CSS.
- Gunakan mock data dan mock service lokal.
- Jangan membuat database, SQL/schema, migration, seed database, ORM, backend, Express server, endpoint API, atau koneksi database.
- Jangan melakukan integrasi API nyata.
- Jangan melanjutkan ke Phase 2 atau Phase 3 tanpa persetujuan eksplisit pengguna setelah preview frontend.
- Setelah frontend selesai, berhenti pada Gate A dan minta validasi.

## Batasan Scope
- Implementasikan hanya fitur MVP yang tertulis di PRD.
- Jangan menambahkan multi-outlet, akuntansi penuh, loyalty, e-commerce, payroll, payment gateway, atau fitur lain tanpa persetujuan.
- Jangan membuat abstraksi/framework internal yang tidak dibutuhkan.
- Hindari duplikasi komponen; buat reusable component hanya jika memang digunakan berulang.
- Jangan mengganti stack atau arsitektur tanpa izin.

## Standar Frontend
- Gunakan App Router Next.js.
- Pisahkan route, component, mock data, dan service dengan struktur sederhana.
- Komponen presentasi tidak boleh menyimpan salinan mock data yang tersebar.
- Format Rupiah konsisten.
- Sediakan loading, empty, error, success, disabled, dan confirmation states yang relevan.
- Form memiliki label, validasi, dan pesan error yang jelas.
- Jaga aksesibilitas dasar dan responsive behavior.
- Role switch/login mock hanya untuk demo; bukan autentikasi produksi.
- Jangan mengklaim data tersimpan permanen; jelaskan bahwa data masih simulasi.

## Kualitas
- Gunakan TypeScript secara konsisten; hindari `any` jika tidak perlu.
- Hindari dependency tambahan jika kemampuan native cukup.
- Periksa lint, typecheck, dan build.
- Jangan meninggalkan tombol mati. Jika aksi belum terhubung, buat simulasi yang jelas atau tampilkan status belum tersedia.
- Jangan mengarang kebutuhan bisnis yang belum diputuskan.

## Pelaporan
Saat selesai Phase 1, laporkan:
- halaman dan fitur yang selesai;
- cara menjalankan project;
- role/demo flow;
- bagian yang masih mock atau belum tersedia;
- hasil lint/typecheck/build;
- hal yang perlu divalidasi pengguna.

Kemudian **STOP**. Tunggu persetujuan UI sebelum database/backend.
