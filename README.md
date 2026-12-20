# SPORTPULSE

Aplikasi web decision-support untuk perencanaan dan simulasi anggaran event olahraga.

## Menjalankan aplikasi

```bash
npm install
cp .env.example .env.local
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

## Menyiapkan Supabase

1. Buat project di Supabase.
2. Buka SQL Editor.
3. Jalankan `supabase/migrations/001_initial_schema.sql`.
4. Salin Project URL dan anon/public key ke `.env.local`.
5. Aktifkan email confirmation sesuai kebutuhan pada Authentication > Providers > Email.

Jangan pernah memasukkan `service_role` key ke frontend.

## Status implementasi awal

- Landing page, login/register, public event list.
- Dashboard panitia dengan ringkasan transaksi.
- CRUD awal event (create/read) dan perubahan status.
- Pencatatan transaksi pemasukan/pengeluaran.
- Kalkulator skenario interaktif dan penyimpanan skenario.
- Risk dashboard berbasis aturan.
- Pembuatan Decision Notes.
- Ekspor PDF dan Excel dasar.

Fitur edit/hapus transaksi, edit/hapus event, undangan email/kode, pengelolaan riwayat Decision Notes, role admin penuh, dan pengelolaan status risiko masih perlu dilanjutkan sebelum aplikasi dianggap production-ready.

## Catatan keamanan

Migration ini adalah fondasi awal. Sebelum production, review RLS dan alur invitation/join code. Jangan mengandalkan frontend untuk memberi hak admin; tetapkan role admin hanya melalui mekanisme tepercaya di Supabase.
