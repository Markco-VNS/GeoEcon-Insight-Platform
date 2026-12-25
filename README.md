# GeoEcon Insight

Dashboard intelijen ekonomi untuk menganalisis pola pengeluaran konsumsi per kapita sebulan antarprovinsi di Indonesia. Aplikasi membandingkan pengeluaran makanan dan bukan makanan, perubahan nominal antarperiode, serta komposisi konsumsi.

## Fitur

- Ringkasan indikator nasional dan perbandingan 38 provinsi.
- Peta choropleth interaktif untuk melihat sebaran indikator menurut provinsi.
- Unggah dua CSV untuk menganalisis satu tahun; tambahkan CSV pengeluaran tahun sebelumnya untuk membuka perbandingan tahunan.
- Perbandingan pengeluaran makanan, bukan makanan, dan total antarperiode.
- Label kuadran pada peta dan tabel untuk membandingkan pola relatif provinsi.
- Simulator skenario aritmetis, pencarian dan penyaringan tabel, serta ekspor data CSV.

## Sumber dan pengolahan data

Backend membaca tiga CSV di `backend/data`:

1. `Rata-rata Pengeluaran ... 2024.csv` — nilai pengeluaran makanan, bukan makanan, dan jumlah.
2. `Rata-rata Pengeluaran ... 2025.csv` — nilai pengeluaran makanan, bukan makanan, dan jumlah.
3. `Persentase Pengeluaran ... 2025.csv` — persentase komposisi makanan dan bukan makanan.

Nama lengkap berkas ditunjukkan langsung di folder `backend/data`. Loader mencocokkan nama berkas berdasarkan jenis dan tahun, lalu menggabungkan tabel berdasarkan nama provinsi. Dataset harus berisi tepat 38 provinsi; baris `Indonesia` digunakan untuk ringkasan nasional. File `indonesia_38_provinces.geojson` hanya menyediakan geometri wilayah peta, bukan sumber indikator ekonomi.

Nilai porsi mengikuti angka pada CSV persentase untuk periode analisis. Porsi periode sebelumnya dihitung dari nilai pengeluaran makanan dibagi total pengeluaran periode tersebut. Fitur unggah memproses CSV di backend tanpa mengganti file sumber; hasil unggahan disimpan pada browser yang digunakan.

## Rumus indikator

Gunakan notasi berikut untuk suatu provinsi: `M` = pengeluaran makanan, `N` = pengeluaran bukan makanan, dan `T` = pengeluaran total.

| Indikator | Rumus / cara hitung |
|---|---|
| Total pengeluaran | `T = M + N` (nilai total memakai kolom jumlah pada CSV). |
| Porsi makanan 2025 | Mengikuti persentase makanan yang tercatat pada CSV persentase 2025. |
| Porsi bukan makanan 2025 | Mengikuti persentase bukan makanan yang tercatat pada CSV persentase 2025. |
| Porsi makanan 2024 | `(M2024 / T2024) × 100%`. |
| Pertumbuhan nominal 2024–2025 | `((X2025 − X2024) / X2024) × 100%`, dihitung untuk total, makanan, dan bukan makanan. |
| Perubahan porsi makanan | `Porsi makanan 2025 − Porsi makanan 2024`, dalam poin persentase (pp). |
| Median | Nilai tengah indikator dari 38 provinsi; median total dan median porsi makanan menjadi batas kuadran. |
| Disparitas | Rasio `total tertinggi / total terendah`; selisih rupiah `total tertinggi − total terendah`. |
| Korelasi Engel | Korelasi Pearson `r` antara total pengeluaran per provinsi dan porsi makanan 2025. `R² = r²`. |
| Garis regresi Engel | Regresi linear sederhana `porsi makanan = slope × (total / 1.000.000) + intercept`. Total dinyatakan dalam juta rupiah agar skala koefisien lebih mudah dibaca. |

### Kuadran provinsi

Klasifikasi membandingkan nilai provinsi dengan median 38 provinsi:

| Kuadran | Kondisi |
|---|---|
| I — Rentan konsumsi | Total di bawah median dan porsi makanan di atas median. |
| II — Tekanan pangan tinggi | Total sama dengan atau di atas median dan porsi makanan di atas median. |
| III — Transisi konsumsi | Total di bawah median dan porsi makanan sama dengan atau di bawah median. |
| IV — Konsumsi non-pangan besar | Total sama dengan atau di atas median dan porsi makanan sama dengan atau di bawah median. |

Nama kuadran adalah label untuk membantu membaca pola relatif antarprovinsi, bukan penilaian resmi tingkat kesejahteraan.

### Simulator skenario

Simulator menerapkan asumsi pada nilai 2025 untuk provinsi terpilih atau seluruh provinsi:

```text
M_simulasi = M × (1 − potongan_pangan_persen / 100)
T_simulasi = (M_simulasi + N) × (1 + stimulus_pendapatan_persen / 100)
Porsi_makanan_simulasi = M_simulasi / (M_simulasi + N) × 100%
```

Kuadran baru dihitung dengan membandingkan total dan porsi makanan simulasi dengan median dasar dashboard. Ini simulasi aritmetis berbasis asumsi, bukan estimasi dampak kausal atau prediksi kebijakan.

## Tech stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 3.
- **Visualisasi:** Leaflet dan React Leaflet untuk peta; Recharts untuk grafik; Lucide React untuk ikon.
- **Backend:** Python, FastAPI, Uvicorn, Pydantic.
- **Pengolahan data:** Pandas dan NumPy.
- **Sumber visual peta:** GeoJSON provinsi lokal; basemap peta dimuat dari penyedia tile yang dikonfigurasi di komponen peta.

## Struktur project

```text
GeoEcon-Insight-Platform/
├── backend/
│   ├── app/
│   │   ├── data_loader.py       # Membaca CSV dan menghitung indikator
│   │   ├── main.py              # API FastAPI
│   │   └── models.py            # Skema respons dan permintaan API
│   ├── data/                    # Tiga CSV dan GeoJSON peta
│   ├── requirements.txt         # Dependensi Python
│   └── run_backend.bat          # Runner backend yang dipanggil run_app.bat
├── frontend/
│   ├── public/                  # Aset publik, termasuk logo
│   ├── src/
│   │   ├── components/          # Peta interaktif
│   │   ├── services/api.js      # Koneksi frontend ke API
│   │   ├── utils/formatters.js  # Format angka dan label
│   │   ├── App.jsx              # Dashboard dan visualisasi
│   │   ├── index.css            # Tailwind dan gaya komponen
│   │   └── main.jsx             # Entry point React
│   ├── package.json
│   └── tailwind.config.js
├── run_app.bat                 # Menjalankan backend dan frontend di Windows
└── README.md
```

## Menjalankan aplikasi di Windows

Persyaratan: Python 3.10 atau lebih baru, Node.js 20.19+ (atau 22.12+) dan npm. Buka PowerShell di folder project, lalu jalankan:

```powershell
.\run_app.bat
```

Skrip akan membuka jendela backend dan frontend, lalu membuka dashboard di `http://localhost:5173`. Jika dependensi frontend atau backend belum tersedia, skrip akan memasangnya saat dijalankan. Backend menyediakan dokumentasi API di `http://127.0.0.1:8000/docs`.

Jika Python belum ditemukan, pasang Python 3.10+ dan aktifkan opsi **Add Python to PATH**, lalu buka ulang PowerShell dan jalankan perintah di atas. Di komputer dengan runtime Codex desktop, runner juga dapat menggunakan Python bawaan Codex sebagai fallback.

## Deploy ke Vercel

Repository ini dikonfigurasi sebagai satu Vercel Services project melalui `vercel.json` di root:

- Service `frontend` memakai Vite dari folder `frontend/`.
- Service `backend` memakai FastAPI dari folder `backend/` dengan entrypoint `app.main:app`.
- Route `/api/*`, `/docs`, `/redoc`, dan `/openapi.json` diarahkan ke backend; route lainnya ke frontend.
- Frontend menggunakan URL API relatif, jadi kedua service memakai domain deployment yang sama.

Commit dan push perubahan ini ke GitHub. Di Vercel, impor repository tersebut sebagai **multi-service project**, gunakan root repository (`./`), lalu deploy. Konfigurasi Services Vercel masih berstatus beta dan perlu tersedia pada akun/team yang digunakan. Setelah deploy, buka URL deployment untuk dashboard dan tambahkan `/docs` untuk dokumentasi API.

## Endpoint API utama

| Endpoint | Kegunaan |
|---|---|
| `GET /api/health` | Status backend dan jumlah provinsi yang terbaca. |
| `GET /api/dashboard` | Seluruh data ringkasan, provinsi, kuadran, dan geometri peta. |
| `POST /api/datasets/analyze` | Menganalisis CSV pengeluaran dan persentase tahun terpilih, dengan CSV pengeluaran tahun sebelumnya yang opsional. |
| `GET /api/summary` | Ringkasan indikator nasional dan disparitas. |
| `GET /api/provinces` | Data provinsi dengan pilihan filter dan pengurutan. |
| `GET /api/provinces/{provinsi_id}` | Detail analisis sebuah provinsi. |
| `GET /api/quadrants` | Ringkasan jumlah dan karakteristik kuadran. |
| `GET /api/geojson` | Geometri peta yang sudah diperkaya dengan indikator provinsi. |
| `POST /api/simulate` | Menghitung skenario simulator. |

## Batasan interpretasi

- Perubahan 2024–2025 bersifat nominal dan belum disesuaikan dengan inflasi.
- Data yang tersedia merupakan angka provinsi; aplikasi tidak memisahkan hasil perkotaan dan perdesaan dalam analisis dashboard.
- Korelasi dan regresi antarprovinsi bersifat deskriptif, tidak membuktikan hubungan sebab-akibat.
- Simulator menggunakan perubahan persentase sesuai asumsi pengguna, bukan model dampak kebijakan.
# Chatbot Gemini

Salin `backend/.env.example` menjadi `backend/.env`, lalu isi `GEMINI_API_KEY` dengan API key Google AI Studio. `GEMINI_MODEL` dapat disesuaikan dengan model yang tersedia untuk proyek Anda. Jalankan ulang backend setelah mengubah konfigurasi.

Setelah CSV dianalisis, buka **Tanya GeoEcon** pada dashboard. Pertanyaan dan ringkasan hasil analisis dikirim ke Gemini untuk menghasilkan jawaban. Jika file tahun sebelumnya tidak diunggah, chatbot tidak memiliki data pertumbuhan tahunan. API key hanya dibaca backend dan berkas `.env` diabaikan Git.

