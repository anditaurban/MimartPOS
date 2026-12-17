# UI GUIDELINE
## POS & Manajemen Minimarket

## 1. Arah Visual
Gunakan gaya **Modern Retail SaaS** dengan kombinasi struktur **Bento Grid** dan umpan balik **Soft Tactile**: bersih, tegas, praktis, dan berorientasi operasional. Hindari dekorasi berlebihan, gradient tanpa fungsi, glassmorphism berlebihan, ilustrasi generik, dan komponen yang hanya mempercantik tanpa membantu pekerjaan.

**Palet & Tema:**
- Mendukung **Light Mode** dan **Dark Mode** (toggle di topbar dengan variabel CSS dan kelas `.dark`).
- Primary: emerald/dark green untuk identitas retail dan aksi utama.
- Neutral: slate/gray untuk latar, border, dan teks.
- Success: green; warning: amber; danger: red; info: blue.
- Latar utama terang (`#f4f6f8` / `#090d16` pada dark mode), panel bersih, border halus, bayangan minimal.

## 2. Tipografi dan Komponen
- Gunakan font sans-serif modern yang mudah dibaca.
- Hierarki jelas: page title, section title, label, helper text.
- Radius konsisten dan tidak terlalu membulat.
- Tombol memiliki label tindakan yang jelas.
- Tabel mendukung pencarian, filter, pagination (`Pagination.tsx`), dan empty state.
- Tabel menggunakan **dual-view**: tabel penuh di desktop/tablet (`md:block`) dan **stacked card view** di layar mobile (`md:hidden`) agar bebas horizontal scroll.
- Form menggunakan label permanen, placeholder hanya sebagai contoh.
- Status menggunakan badge dengan teks, bukan warna saja.

## 3. Layout Aplikasi
- App shell persisten (`PersistentShell`) agar sidebar dan topbar tidak remount saat berpindah menu.
- Sidebar kiri desktop bersifat **sticky steady** (`lg:sticky lg:top-0 lg:h-dvh`) di dalam kontainer `overflow-x-clip` sehingga tetap diam saat konten utama di-scroll, serta dapat diciutkan.
- Topbar sticky (`sticky top-0 z-30`) berisi judul halaman, indikator stok menipis, toggle Light/Dark Mode, pemilih role demo cepat, dan tombol keluar.
- Area konten menggunakan grid dan lebar yang konsisten.
- Sidebar menampilkan menu sesuai role mock.
- Pada tablet/mobile (`< lg`), navigasi menggunakan **Native Mobile Bottom Tab Bar** (maksimal 4 tab utama sesuai role + tombol `Menu`) serta **drawer** penuh.

## 4. Dashboard
- KPI utama: omzet hari ini, transaksi, estimasi laba kotor, stok menipis.
- Grafik penjualan ringkas dengan pilihan periode.
- Tabel transaksi terbaru.
- Panel peringatan stok minimum.
- Jangan memenuhi dashboard dengan terlalu banyak chart.

## 5. Layar POS
- Prioritaskan ruang kerja kasir: pencarian/barcode, rail kategori horizontal (`CategoryPillRail`), dan daftar produk di area utama; keranjang dan ringkasan pembayaran di panel samping.
- Di layar mobile, tersedia tombol lompat cepat ke panel keranjang saat keranjang terisi.
- Total transaksi harus paling mudah ditemukan.
- Kuantitas mudah diubah; tombol tambah/hapus jelas.
- Gunakan tombol aksi besar dan area klik nyaman untuk touchscreen.
- Metode pembayaran ditampilkan sebagai pilihan yang mudah dipindai.
- Kembalian terlihat jelas untuk pembayaran tunai.
- Sediakan tampilan struk yang rapi dan siap cetak.
- Hindari modal bertingkat; gunakan panel/dialog sederhana.

## 6. Produk, Stok, dan Pembelian
- Tabel menonjolkan nama, SKU/barcode, kategori, harga, stok, dan status.
- Stok menipis diberi penanda warning yang jelas.
- Form produk dikelompokkan menjadi informasi dasar, harga, dan persediaan.
- Riwayat stok menampilkan tipe pergerakan, jumlah, referensi, pengguna, dan waktu.
- Pembelian memiliki ringkasan supplier, item, total, dan status.

## 7. Responsiveness
- Desktop: sidebar sticky steady dan tabel penuh.
- Tablet: sidebar drawer/bottom tab bar, tabel responsif.
- Layar kasir: optimalkan landscape; tombol dan input ramah sentuhan.
- Mobile (`360px`–`640px`): Bottom Tab Bar native dengan `safe-area-inset-bottom`, dual-view table-to-card (zero horizontal scroll), modal dengan margin atas aman (`max-h-[88dvh]`), input `16px` untuk mencegah auto-zoom iOS Safari, header/filter bar full-width, serta label grafik ringkas (`128rb`, `1.2jt`).

## 8. Interaksi dan Feedback
- Loading skeleton (`TableSkeleton`) untuk halaman/tabel.
- **Optimistic UI** pada aksi CRUD dan perubahan status agar interaksi terasa instan.
- Toast untuk sukses/gagal (terangkat di atas Bottom Tab Bar pada mobile).
- Dialog konfirmasi untuk tindakan berisiko.
- Validasi inline dekat field.
- Disabled state untuk aksi yang belum valid.
- Empty state menjelaskan langkah berikutnya.
- Jangan gunakan animasi panjang; transisi singkat dan fungsional.

## 9. Aksesibilitas
- Kontras teks memadai.
- Navigasi keyboard dan focus ring terlihat.
- Semua input memiliki label.
- Ikon aksi memiliki tooltip/accessible name.
- Jangan mengandalkan warna saja untuk membedakan status.

## 10. Konsistensi
Bangun design tokens dan komponen reusable untuk Button, Input, Select, Badge, Card, Table, Dialog, Toast, Sidebar, Topbar, StatCard, dan EmptyState. Jangan membangun design system kompleks atau abstraksi berlebihan untuk kebutuhan MVP.
