# Grandmaster Dark — Aplikasi Web Papan Catur Online

Aplikasi web papan catur interaktif yang modern, responsif, dan bertema gelap (*dark mode*) ala Lichess/Chess.com. Dibangun menggunakan **React (Vite)**, **Tailwind CSS**, **chess.js**, dan **react-chessboard**, serta siap di-deploy otomatis ke **GitHub Pages**.

## Fitur Utama

- **Desain Dark Mode Modern & Responsif**: Tampilan minimalis yang nyaman di mata untuk layar desktop maupun mobile.
- **Papan Catur Interaktif**:
  - Animasi perpindahan bidak yang halus.
  - Indikator titik/cincin langkah valid saat bidak diklik (mendukung klik-untuk-pindah maupun *drag-and-drop*).
  - Sorotan (*highlight*) kotak langkah terakhir, bidak yang dipilih, dan peringatan merah pada Raja saat skak (*check*).
  - Dialog pemilihan bidak promosi pion (Menteri, Benteng, Gajah, Kuda).
- **Layar Lobi & Tiga Mode Permainan**:
  - **Main vs AI**: Didukung algoritma **Minimax + Alpha-Beta Pruning** dan *Piece-Square Tables* dengan 3 tingkat kesulitan (*Mudah*, *Sedang*, *Sulit*) serta pilihan bermain sebagai Putih atau Hitam.
  - **Main 1 Perangkat (Pass & Play)**: Bermain bergantian pada perangkat yang sama.
  - **Online Multiplayer Real-Time (PeerJS WebRTC)**: Buat Room ID unik (`GM-XXXXX`), bagikan kode atau tautan undangan (`?room=GM-XXXXX`) ke teman, dan mainkan secara real-time antar browser berbeda tanpa backend — sinkronisasi otomatis langkah bidak, skakmat/remis, undo, dan reset permainan.
- **Panel Samping (Sidebar) Lengkap**:
  - Indikator status giliran (Putih/Hitam) dan status permainan (Skak, Skakmat, Remis, AI berpikir).
  - Daftar bidak yang termakan lengkap dengan keunggulan skor material (`+N`).
  - Riwayat notasi langkah (SAN) dalam tabel 2 kolom dengan *auto-scroll*.
  - Tombol kontrol cepat: **New Game**, **Undo Move**, dan **Flip Board**.
- **Export & Copy FEN / PGN**: Salin posisi papan (FEN) atau seluruh catatan permainan (PGN) ke clipboard, serta unduh file `.pgn`.

## Tech Stack

- [React](https://react.dev/) + [Vite](https://vite.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [chess.js](https://github.com/jhlywa/chess.js) — Validasi aturan & notasi catur
- [react-chessboard](https://github.com/Clariity/react-chessboard) — Komponen papan catur interaktif
- [PeerJS](https://peerjs.com/) — Koneksi WebRTC *peer-to-peer* untuk multiplayer real-time tanpa server backend
- [Lucide React](https://lucide.dev/) — Ikon antarmuka modern

## Struktur Folder

```text
chess-online/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Workflow GitHub Actions ke GitHub Pages
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── CapturedPieces.jsx  # Daftar bidak termakan & selisih material
│   │   ├── ChessBoardArea.jsx  # Papan catur, highlight langkah valid, modal promosi
│   │   ├── ExportPanel.jsx     # Salin FEN/PGN dan unduh file .pgn
│   │   ├── GameOverModal.jsx   # Modal hasil akhir permainan
│   │   ├── Lobby.jsx           # Layar lobi pemilihan mode & Buat/Gabung Room Online
│   │   ├── MoveHistory.jsx     # Tabel riwayat notasi SAN
│   │   └── Sidebar.jsx         # Panel kontrol, status koneksi online, dan informasi
│   ├── engine/
│   │   └── chessAI.js          # AI Minimax Alpha-Beta + Piece-Square Tables
│   ├── hooks/
│   │   └── useMultiplayer.js   # Hook WebRTC PeerJS (Room ID, invite link, sinkronisasi)
│   ├── utils/
│   │   └── chessHelpers.js     # Utilitas status permainan & bidak termakan
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

## Cara Instalasi & Menjalankan Lokal

Pastikan Anda sudah menginstal [Node.js](https://nodejs.org/) (disarankan versi 18 atau lebih baru).

1. **Clone repositori ini**:
   ```bash
   git clone https://github.com/<username-anda>/<nama-repo>.git
   cd <nama-repo>
   ```

2. **Instal dependensi**:
   ```bash
   npm install
   ```

3. **Jalankan server pengembangan (development)**:
   ```bash
   npm run dev
   ```
   Buka URL yang tampil di terminal (biasanya `http://localhost:5173`).

4. **Build untuk produksi**:
   ```bash
   npm run build
   ```
   Hasil build statis berada di folder `dist/`. Anda bisa mencobanya secara lokal dengan `npm run preview`.

## Deploy ke GitHub Pages

Proyek ini sudah dilengkapi konfigurasi `base: './'` di `vite.config.js` dan workflow otomatis di `.github/workflows/deploy.yml`.

1. Push proyek ini ke repositori GitHub Anda pada branch `main`.
2. Buka menu **Settings → Pages** di repositori GitHub Anda.
3. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions**.
4. Setiap kali Anda melakukan `git push` ke branch `main`, GitHub Actions akan otomatis membangun dan memublikasikan aplikasi ke GitHub Pages.

## Lisensi

MIT License. Bebas digunakan dan dikembangkan lebih lanjut.

## Revisi v2 — Catur 2D dan pemutar musik (Vercel)
- Papan 2D permanen; efek gerakan/capture dan skor dari versi lama tetap ada.
- Pemutar lagu lokal: upload, playlist, volume, seek, kecepatan 0.5/0.75/1/1.5/2, pengulangan 1/5/10/tanpa batas. Pengulangan berlaku pada lagu aktif, bukan seluruh playlist. Lagu dan lirik disimpan di IndexedDB per browser/origin.
- Lirik berasal dari input pengguna atau file LRC/TXT. LRC dengan timestamp otomatis menyorot baris sesuai waktu audio. Tidak mengambil lirik dari internet dan tidak mengekstrak vokal otomatis.
- Penerjemahan memakai Translator dan LanguageDetector bawaan Chrome, tanpa API key. Chrome harus mendukung fitur AI lokal dan pasangan bahasa sumber ke Indonesia; model bahasa dapat perlu diunduh. Jika diminta, klik tombol Deteksi & Terjemahkan lagi setelah bahasa terdeteksi. Jika gagal, pilih bahasa sumber manual atau masukkan terjemahan manual. Terjemahan disimpan per lagu.
- Papan permainan, mode AI, multiplayer dan turnamen dipertahankan dari source awal. Pengujian multiplayer/Firebase end-to-end perlu dilakukan oleh pemilik setelah deploy.
- URL Vercel dipilih di Dashboard Vercel, bukan di source code. Konfigurasi build ada di vercel.json (Vite, dist). Tombol link repository GitHub di header dihapus. Jika ingin URL GitHub Pages lama tidak aktif lagi, nonaktifkan GitHub Pages di Settings setelah memastikan deployment Vercel berfungsi. Workflow lama tetap dipertahankan agar tidak mengganggu situs lama sebelum migrasi diverifikasi.

### Pengujian lokal melalui VS Code (Windows)
1. Buka folder repository yang sudah di-clone melalui File > Open Folder.
2. Jalankan Terminal > New Terminal.
3. Jalankan `npm ci`, `npm run dev`, lalu buka URL localhost yang muncul.
4. Uji lobi, permainan catur, upload audio milik Anda, kecepatan/pengulangan, lirik manual/LRC, terjemahan dengan Chrome terbaru. Jika model belum tersedia, ikuti pesan pada pemutar.
5. Jalankan `node --test tests/musicLibrary.test.js` dan `npm run build`.
6. Periksa perubahan di Source Control, stage, commit pesan yang jelas, kemudian Push/Sync Changes. Vercel akan membangun commit baru pada branch produksi yang terhubung.
