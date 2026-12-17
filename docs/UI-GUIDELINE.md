# UI GUIDELINE
## POS & Manajemen Minimarket

## 1. Arah Visual
Gunakan gaya modern retail SaaS: bersih, tegas, praktis, dan berorientasi operasional. Hindari dekorasi berlebihan, gradient tanpa fungsi, glassmorphism berlebihan, ilustrasi generik, dan komponen yang hanya mempercantik tanpa membantu pekerjaan.

**Usulan palet:**
- Primary: emerald/dark green untuk identitas retail dan aksi utama.
- Neutral: slate/gray untuk latar, border, dan teks.
- Success: green; warning: amber; danger: red; info: blue.
- Latar utama terang, panel putih, border halus, bayangan minimal.

## 2. Tipografi dan Komponen
- Gunakan font sans-serif modern yang mudah dibaca.
- Hierarki jelas: page title, section title, label, helper text.
- Radius konsisten dan tidak terlalu membulat.
- Tombol memiliki label tindakan yang jelas.
- Tabel mendukung pencarian, filter, sorting dasar, pagination, dan empty state.
- Form menggunakan label permanen, placeholder hanya sebagai contoh.
- Status menggunakan badge dengan teks, bukan warna saja.

## 3. Layout Aplikasi
- Sidebar kiri untuk navigasi desktop; dapat diciutkan.
- Topbar berisi breadcrumb/judul konteks, notifikasi seperlunya, dan profil pengguna.
- Area konten menggunakan grid dan lebar yang konsisten.
- Sidebar menampilkan menu sesuai role mock.
- Pada tablet, navigasi dapat berubah menjadi drawer.

## 4. Dashboard
- KPI utama: omzet hari ini, transaksi, estimasi laba kotor, stok menipis.
- Grafik penjualan ringkas dengan pilihan periode.
- Tabel transaksi terbaru.
- Panel peringatan stok minimum.
- Jangan memenuhi dashboard dengan terlalu banyak chart.

## 5. Layar POS
- Prioritaskan ruang kerja kasir: pencarian/barcode dan daftar produk di area utama; keranjang dan ringkasan pembayaran di panel samping.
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
- Desktop: sidebar tetap dan tabel penuh.
- Tablet: sidebar drawer, tabel dapat scroll horizontal atau berubah menjadi list.
- Layar kasir: optimalkan landscape; tombol dan input ramah sentuhan.
- Mobile: fungsi monitoring dan administrasi dasar tetap dapat digunakan; POS mobile bukan target utama MVP.

## 8. Interaksi dan Feedback
- Loading skeleton untuk halaman/tabel.
- Toast untuk sukses/gagal.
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
