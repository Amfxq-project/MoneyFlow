# MoneyFlow — Panduan Pemasangan (PWA)

MoneyFlow ialah aplikasi pengurusan kewangan peribadi (Ringgit Malaysia, Bahasa Melayu dan English).
Folder ini mengandungi aplikasi lengkap yang boleh berjalan **di luar Claude**, dipasang di telefon Android
seperti aplikasi biasa, dan **berfungsi tanpa internet**.

Tiada pelayan, tiada akaun dan tiada bayaran diperlukan untuk menjalankannya. Data anda kekal di dalam telefon anda sahaja.

---

## 1. Apa yang ada dalam folder ini

| Fail / folder | Kegunaan |
|---|---|
| `index.html` | Halaman utama aplikasi |
| `css/styles.css` | Semua rupa: warna pastel, mod cerah/gelap, animasi |
| `js/app.js` | Aplikasi lengkap (dijana daripada folder `src/`) |
| `src/` | Kod sumber yang boleh diubah (bahasa, kiraan, storan, paparan, tindakan) |
| `manifest.webmanifest` | Maklumat aplikasi untuk Android (nama, ikon, warna) |
| `sw.js` | *Service worker* — membolehkan aplikasi dibuka tanpa internet |
| `icons/` | Ikon dompet (192×192, 512×512, ikon Android "maskable", ikon iPhone) |
| `tools/build.js` | Membina semula `js/app.js` selepas anda mengubah `src/` |
| `tests/core.test.js` | Ujian automatik untuk semua kiraan kewangan |
| `netlify.toml`, `vercel.json`, `.nojekyll` | Tetapan sedia ada untuk laman hosting percuma |

Tiada pakej tambahan (dependencies) diperlukan. Aplikasi ini menggunakan HTML, CSS dan JavaScript biasa sahaja.

---

## 2. Cara paling mudah: terbitkan dengan Netlify Drop (kira-kira 5 minit, percuma)

Aplikasi PWA mesti dibuka melalui alamat **https://** supaya boleh dipasang dan berfungsi tanpa internet.
Netlify memberi alamat https percuma.

1. **Ekstrak fail ZIP** ini. Anda akan dapat satu folder bernama `moneyflow-pwa`.
2. Di komputer, buka pelayar dan pergi ke **https://app.netlify.com/drop**
3. **Seret (drag) folder `moneyflow-pwa`** ke dalam kotak di halaman tersebut.
   Seret folder itu sendiri, bukan fail ZIP.
4. Tunggu beberapa saat. Netlify akan memberi alamat seperti `https://nama-rawak-123.netlify.app`.
5. Jika diminta, **daftar akaun percuma** supaya laman anda kekal dan tidak dipadam.
   Dalam tetapan laman (*Site settings → Change site name*), anda boleh menukar nama alamat, contohnya `moneyflow-saya.netlify.app`.

Siap. Aplikasi anda kini berada di internet dan boleh dipasang di telefon.

> **Privasi:** laman itu hanya menyimpan fail aplikasi. Data kewangan anda **tidak** dihantar ke Netlify atau ke mana-mana pelayan. Ia disimpan di dalam telefon anda sahaja.

### Pilihan lain (juga percuma)
- **GitHub Pages:** muat naik semua kandungan folder ke repositori GitHub, kemudian buka *Settings → Pages → Deploy from a branch*.
- **Cloudflare Pages** atau **Vercel:** pilih "upload" atau "import project" dan muat naik folder ini. Tiada arahan *build* diperlukan.

---

## 3. Pasang di telefon Android

1. Buka **Google Chrome** di telefon Android anda.
2. Taip alamat aplikasi anda (contohnya `https://moneyflow-saya.netlify.app`).
3. Tekan menu **⋮** di penjuru kanan atas.
4. Pilih **Pasang aplikasi** (atau **Tambah ke skrin utama**), kemudian tekan **Pasang**.
5. Ikon dompet MoneyFlow akan muncul di skrin utama telefon. Buka seperti aplikasi biasa.

Anda juga boleh memasangnya dari dalam aplikasi: **Lagi → Tetapan & data → Aplikasi → Pasang sebagai aplikasi**.
Butang ini muncul apabila Chrome membenarkannya.

**Pintasan:** tekan lama ikon MoneyFlow di skrin utama untuk pilihan **Tambah**, yang terus membuka borang tambah pantas.

**iPhone (Safari):** tekan butang Kongsi, kemudian **Tambah ke Skrin Utama**.

---

## 4. Pindahkan data daripada versi Claude

Jika anda sudah merekod data dalam MoneyFlow di Claude:

1. Dalam **Claude**, buka MoneyFlow → **Tetapan & data** → **Eksport sandaran (JSON)**. Simpan fail itu.
2. Hantar fail tersebut ke telefon anda, contohnya melalui Google Drive, e-mel atau WhatsApp kepada diri sendiri.
3. Dalam **MoneyFlow di telefon**, buka **Tetapan & data** → **Import / pulih JSON**.
4. Pilih fail itu, pilih **Ganti semua** (atau **Gabung dengan semasa**), tekan **Semak sandaran**, kemudian **Ganti sekarang**.

Semua transaksi, komitmen, bajet, matlamat dan kategori anda akan dipindahkan.
Data versi lama dinaik taraf secara automatik.

---

## 5. Di mana data disimpan dan cara menjaganya

- Data disimpan **di dalam telefon** (IndexedDB, dengan salinan kedua dalam localStorage). Aplikasi berfungsi sepenuhnya tanpa internet.
- Data **tidak** diselaraskan antara telefon dan komputer. Setiap peranti mempunyai data sendiri.
- **Amaran:** data akan hilang jika anda membuang (uninstall) aplikasi, atau memadam data Chrome / data laman tersebut.
- Selepas aplikasi dipasang, Chrome biasanya menandakan storan sebagai **kekal**. Status ini dipaparkan di **Tetapan & data → Aplikasi**.

### Sandaran & pemulihan (sangat disyorkan)
- **Eksport sandaran (JSON):** memuat turun satu fail lengkap. Buat sekurang-kurangnya sebulan sekali.
- **Kongsi sandaran:** hantar fail sandaran terus ke Google Drive, WhatsApp atau e-mel (Android).
- **Transaksi (CSV)** dan **Ringkasan bulanan (CSV):** boleh dibuka dalam Excel atau Google Sheets.
- **Titik pemulihan:** salinan dalam telefon yang boleh dipulihkan dengan satu ketikan. Satu dicipta secara automatik sebelum setiap import, pemulihan atau padam data. 5 yang terkini disimpan.
- **Import / pulih JSON:** memulihkan data daripada fail sandaran. Fail diperiksa dahulu, dan rekod yang rosak dilangkau.

---

## 6. Uji di komputer sendiri (pilihan)

PWA perlu dibuka melalui pelayan web, bukan dengan klik dua kali pada `index.html`.

Jika anda ada **Python**:
```
cd moneyflow-pwa
python -m http.server 8080
```
Kemudian buka **http://localhost:8080** dalam Chrome. Ciri tanpa internet juga berfungsi di `localhost`.

Jika anda ada **Node.js**: jalankan `npm start` (memerlukan internet kali pertama).

---

## 7. Mengubah aplikasi dan menerbitkan versi baharu

1. Ubah fail dalam folder `src/`, contohnya teks dalam `src/i18n.js`.
   Untuk rupa, ubah `css/styles.css`.
2. Bina semula: `node tools/build.js` (perlukan Node.js 18 atau lebih baharu).
   Ini menjana semula `js/app.js` dan menukar versi service worker secara automatik.
3. Jalankan ujian kiraan: `node tests/core.test.js`. Ia mesti memaparkan `ALL CORE TESTS PASS`.
4. Terbitkan semula folder tersebut (seret semula ke Netlify, atau muat naik ke hosting anda).
5. Pada telefon, aplikasi akan memaparkan **"Versi baharu MoneyFlow sedia — Kemas kini"**. Data anda kekal.

Susunan kod sumber:
- `src/i18n.js`: semua teks Bahasa Melayu dan English
- `src/core.js`: wang (dalam sen), tarikh, semua formula kewangan, pengesahan data, migrasi skema
- `src/store.js`: storan (IndexedDB / localStorage, dan storan awan apabila dibuka dalam Claude)
- `src/sound.js`: kesan bunyi (Web Audio API, tanpa fail audio)
- `src/ui.js`: ikon, paparan setiap modul, carta
- `src/app.js`: borang, tindakan butang, navigasi, eksport/import, pemasangan PWA, service worker

Kod yang sama juga berjalan dalam Claude. Ia mengesan sendiri sama ada ia berada dalam Claude atau dibuka sebagai aplikasi biasa.

---

## 8. Kesan bunyi

MoneyFlow memainkan bunyi pendek apabila butang ditekan, transaksi disimpan, rekod dipadam, ralat berlaku dan halaman ditukar.
Bunyi dijana terus oleh pelayar (Web Audio API), jadi tiada fail audio dan ia berfungsi tanpa internet.

- Hidupkan atau matikan di **Tetapan & data → Paparan → Kesan Bunyi**. Lalai: **Hidup**.
- Pilihan ini disimpan dalam kunci localStorage berasingan, `moneyflow.sound`, dan tidak menyentuh data kewangan.
- Di iPhone, bunyi mengikut suis senyap telefon dan tidak menghentikan muzik yang sedang dimainkan.

## 9. Soalan lazim

**Adakah ia memerlukan internet?**
Hanya kali pertama dibuka, untuk memuat turun aplikasi dan fon Nunito. Selepas itu ia berfungsi tanpa internet.
Jika fon belum dimuat turun, aplikasi menggunakan fon sistem.

**Bolehkah orang lain melihat data saya?**
Tidak. Data hanya berada dalam telefon anda. Orang lain yang membuka alamat yang sama akan mendapat aplikasi kosong mereka sendiri.

**Saya tukar telefon. Bagaimana?**
Eksport sandaran JSON di telefon lama, pasang MoneyFlow di telefon baharu, kemudian import fail itu.

**Mengapa tiada butang "Pasang"?**
Pastikan anda membuka alamat **https://** dalam Google Chrome, bukan dalam pelayar terbina dalam WhatsApp atau Facebook.
Jika masih tiada, guna menu ⋮ → Pasang aplikasi / Tambah ke skrin utama.

---

## English summary

MoneyFlow is a dependency-free Progressive Web App (vanilla HTML/CSS/JS).

- **Deploy:** upload this folder to any static HTTPS host (Netlify Drop, GitHub Pages, Cloudflare Pages, Vercel). No build step is needed to deploy.
- **Install on Android:** open the site in Chrome, then ⋮ → Install app.
- **Data:** stored on-device in IndexedDB, mirrored to localStorage, with persistent-storage requested. Nothing is sent to any server.
- **Backups:** JSON export/import with validation and merge/replace, CSV exports, and five on-device restore points.
- **Offline:** `sw.js` precaches the app shell and caches Google Fonts at runtime.
- **Sound effects:** `src/sound.js` synthesises all UI sounds with the Web Audio API (no audio files). Toggle: Settings → Kesan Bunyi; preference key `moneyflow.sound`.
- **Edit:** change files in `src/`, run `node tools/build.js` (rebuilds `js/app.js` and bumps the service-worker version), then `node tests/core.test.js`.
- **Compatibility:** backups exported from the Claude version (`"app": "MyMoneyPro"`) import directly and are migrated to schema 2 automatically.
