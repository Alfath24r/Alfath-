# Simulasi 3D Panggung NAFS — TBJT Solo

Diorama 3D interaktif untuk perancangan tata panggung, blocking aktor, *Light Plot* Teater Arena TBJT (9×14 m), editor tata letak, notulen produksi, dan simulasi muatan bak Mitsubishi L300 pementasan **NAFS** karya Arief Brojol.

Aplikasi ini 100% statis (berjalan langsung di browser tanpa server backend maupun API key), sehingga gratis dan cepat untuk di-host dengan **link bersih** tanpa alamat AI Studio.

---

## 1. Deploy Gratis ke Vercel (Rekomendasi)

1. Dorong (push) proyek ini ke repository **GitHub** milikmu (bisa langsung memakai tombol **GitHub** di chat AI Studio).
2. Buka [vercel.com](https://vercel.com) → login dengan akun **GitHub**.
3. Klik **Add New… → Project** → pilih repository ini.
4. Pastikan pengaturan otomatis terdeteksi:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Klik **Deploy**. Dalam ±1 menit kamu akan mendapat link bersih gratis seperti `https://panggung-nafs.vercel.app`.

### Alternatif: Netlify

1. Buka [app.netlify.com](https://app.netlify.com) → login dengan **GitHub**.
2. Klik **Add new site → Import an existing project** → pilih repository ini.
3. Konfigurasi di `netlify.toml` otomatis terbaca (`npm run build`, folder `dist`).
4. Klik **Deploy site** untuk mendapat link seperti `https://panggung-nafs.netlify.app`.

> **Catatan Nama Link & Domain Kustom**: Kamu bisa mengganti nama subdomain gratis di pengaturan proyek Vercel/Netlify, atau menyambungkan domain sendiri (`.com` / `.my.id` / `.id`) kapan saja.

---

## 2. Pasang di Google Sites (Embed)

Konfigurasi `vercel.json`, `netlify.toml`, dan `public/_headers` sudah diatur agar halaman **diizinkan tampil di dalam iframe Google Sites**.

1. Buka editor **Google Sites** milikmu.
2. Pilih menu **Sisipkan (Insert) → Sematkan (Embed) → Melalui URL**.
3. Tempel link Vercel atau Netlify barumu (contoh: `https://panggung-nafs.vercel.app`).
4. Pilih opsi **Seluruh halaman (Whole page)** → klik **Sisipkan**.
5. Tarik tinggi bingkai embed secukupnya (disarankan minimal **600–720 px** di desktop).
6. Saat dibuka di dalam bingkai Google Sites, tombol **Layar Penuh** otomatis muncul di pojok kanan atas simulasi agar pengguna HP maupun laptop bisa membukanya penuh satu layar.

---

## 3. Catatan Privasi Berkas Lampiran

Folder `public/assets/aistudio/` berisi berkas referensi awal (naskah PDF, denah TBJT PDF, dan tangkapan layar). Aplikasi 3D **tidak memuat** berkas-berkas tersebut secara runtime.

- Jika repository GitHub dibuat **Public** dan kamu tidak ingin file naskah ikut dapat diakses siapa pun lewat URL langsung, hapus folder `public/assets/aistudio/` dari repository GitHub setelah didorong.
- Jika repository dibuat **Private**, GitHub tetap bisa dihubungkan ke Vercel/Netlify dengan aman.

---

## 4. Pengembangan Lokal

```bash
npm install
npm run dev
npm run build
npm run lint
```
