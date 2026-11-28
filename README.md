# 🤖 RoboCAD Design — By DmarchX Robotic

![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20PWA%20(Desktop%20%26%20Mobile)-0284c7?style=flat-square)
![Precision](https://img.shields.io/badge/Scale-1%3A1%20Millimeters%20(mm)-10b981?style=flat-square)
![Export](https://img.shields.io/badge/Export-DXF%20R12%20%7C%20SVG%201%3A1%20%7C%20JSON-f59e0b?style=flat-square)
![Dependency](https://img.shields.io/badge/Dependencies-Zero%20(Single--File%20HTML5)-a855f7?style=flat-square)

**RoboCAD Design** adalah aplikasi **2D Parametric CAD** berbasis HTML5 mandiri (*zero-dependency*) yang dirancang khusus untuk merancang layout sasis (*chassis*) dan tata letak komponen elektronik robot kompetisi seperti **Soccer Bot**, **Line Follower**, dan **Sumo Bot** dengan skala fisik presisi **1:1 (milimeter)** siap potong untuk mesin *Laser Cutting* maupun *CNC Router*.

---

## 🌐 Akses Aplikasi (Live Web App & PWA)

* **🚀 Buka Live App (GitHub Pages):** [**https://dmarchx.github.io/robocad-design/**](https://dmarchx.github.io/robocad-design/) *(sesuaikan `username/nama-repo` dengan URL repositori GitHub Anda)*
* **📲 Install PWA:** Buka tautan di atas melalui browser Android/iOS/Desktop, lalu klik tombol **📲 Install** di pojok kanan atas aplikasi untuk menjalankannya secara *offline*.

---

## ✨ Fitur Utama

### 1. Parametric Chassis & Drivetrain Generator
* **Kategori Robot & Preset Instan**: Preset siap pakai untuk **Sumo Bot 10×10 cm**, **Soccer Bot 4WD**, **Soccer Bot 2WD**, dan **Line Follower PID**.
* **Geometri Sasis Fleksibel**: Mendukung bentuk *Persegi Chamfer*, *Rounded Fillet*, *Oval/Aerodinamis*, dan *Tapered Depan*, lengkap dengan ketebalan plat (`1.6 mm` – `5.0 mm`) dan pola **Weight Reduction Slots**.
* **Konfigurasi Penggerak 2WD & 4WD**: Pengaturan posisi sumbu Y, *wheelbase* 4WD, pemasangan roda *Inboard* (coakan dalam) atau *Outboard*, serta kompensasi sudut dalam **CNC Dogbone Corner Relief** (`1.5 mm`, `2.0 mm`, `3.175 mm`).

### 2. Database Sparepart Skala Fisik 1:1 (mm)
Seluruh komponen digambar berdasarkan dimensi fisik aktual untuk memastikan akurasi saat *cutting* akrilik/PCB/aluminium:
* **Dinamo / Gearbox**:
  * `N20 Micro Metal` (`24.0 × 12.0 × 10.0 mm`)
  * `GA12-N20 Encoder` (`32.0 × 12.0 × 10.0 mm`)
  * `JGA25-370 DC Gearmotor` (`52.0 × 25.0 × 25.0 mm`)
  * `JGB37-520 High Torque` (`65.0 × 37.0 × 37.0 mm`)
  * `TT Motor Kuning Siku 90°` (`65.0 × 22.5 × 18.0 mm`, profil L-shape)
  * `TT Motor Kuning Lurus` (`82.0 × 22.5 × 18.0 mm`)
  * Mendukung **Flip Vertikal Gearbox** (*Normal*, *Flip Belakang*, dan *4WD Back-to-Back*) serta input dimensi *Custom*.
* **Ban & Velg**: Preset *Ban Silikon Mini Sumo* (`Ø32×15 mm`), *Ban Busa Line Follower* (`Ø34×14 mm`), *Omni Wheel* (`Ø48×19 mm` & `Ø58×26 mm`), *Ban Karet TT Kuning* (`Ø65×26 mm`), serta input diameter & lebar *Custom*.
* **Mikrokontroler (PCB 1:1 + Lubang Standoff)**: `ESP-01`, `ESP32-C3 SuperMini`, `WeMos D1 Mini`, `Arduino Nano`, `ESP32 DevKit V1`, `ESP32-S3 DevKitC-1`, `STM32 Blue/BlackPill`, `Raspberry Pi Pico`, dan `Arduino Uno R3`.
* **Driver Motor & Step-Up/Step-Down**: `DRV8833`, `TB6612FNG`, `MX1508`, `L298N`, `BTS7960`, serta regulator `MT3608`, `XL6009`, `LM2596`, `Mini-360`, dan `Pololu S7V7F5` lengkap dengan **Voltage Advisor** otomatis.
* **Konfigurasi Paket Baterai**: `Li-Ion 18650`, `Li-Ion 14500`, `LiPo 2S/3S`, dan `AA NiMH` (1–6 sel) dengan pilihan susunan *1×N*, *N×1*, atau *Grid 2×N*.

### 3. Simulasi Tata Letak, Kinematika & CoG
* **Auto-Arrange & Custom Placement**: Susun otomatis seluruh modul di area aman, atau geser bebas langsung di atas *Live Preview* (*grid snap* `1 mm`), putar `0° / 90°`, dan atur presisi dengan tombol *Nudge* `±1 mm`.
* **Collision Detection Real-Time**: Peringatan visual otomatis jika dinamo kiri-kanan bertabrakan, ban 4WD bersinggungan, atau komponen elektronik menumpuk/keluar batas sasis.
* **Telemetri & Titik Berat (CoG)**: Estimasi kecepatan linear ($\text{m/s}$), torsi relatif ($\text{kg}\cdot\text{cm}$), jarak celah antar dinamo, total bobot robot ($\text{gram}$), serta indikator **Center of Gravity (CoG)** dinamis.

### 4. Ekspor Manufaktur, Manajemen Proyek & PWA
* **Ekspor DXF R12 (mm)**: Terpisah rapi ke dalam layer standar manufaktur (`CUT_OUTER`, `CUT_INNER`, dan `DRILL`) untuk langsung diproses di software CAM/Laser/CNC.
* **Ekspor SVG Skala 1:1 (mm)**: Dilengkapi kotak kalibrasi `50.0 mm` untuk verifikasi skala cetak kertas template.
* **Save As, Open Design & Auto-Load**: Simpan desain ke penyimpanan lokal browser atau unduh sebagai file proyek `.robocad.json`, lengkap dengan *Auto-Load* proyek terakhir.
* **Progressive Web App (PWA)**: Dapat diinstal langsung di Android, iOS, maupun Desktop dan berjalan penuh secara *offline*.

---

## 🚀 Cara Menjalankan & Hosting di GitHub Pages

### A. Mengaktifkan GitHub Pages
1. Unggah `index.html` dan `README.md` ke repositori GitHub Anda.
2. Buka menu **Settings** → **Pages** di repositori tersebut.
3. Pada bagian **Build and deployment** → **Branch**, pilih `main` (folder `/root`), lalu klik **Save**.
4. Tunggu 1–2 menit hingga tautan GitHub Pages aktif dan dapat langsung diakses dari HP maupun PC.

### B. Menjalankan Secara Lokal
1. Unduh atau *clone* repositori ini.
2. Buka file `index.html` secara langsung menggunakan browser modern (Chrome, Edge, Safari, atau Firefox) tanpa perlu *build step* atau server tambahan.

---

## 📐 Struktur Layer pada File Ekspor DXF

| Nama Layer | Fungsi Pemotongan / Pengeboran |
| :--- | :--- |
| `CUT_OUTER` | Garis potong keliling luar sasis utama (*outer contour*) |
| `CUT_INNER` | Coakan roda (*wheel wells*), *dogbone corner relief*, dan lubang pengurang beban (*weight slots*) |
| `DRILL` | Titik lubang baut bracket motor dan lubang *standoff* PCB (MCU, Driver Motor, Regulator) |

---

## 📱 Kontrol Viewport & Navigasi

* **Desktop**:
  * **Klik & Geser Komponen**: Memindahkan posisi modul elektronik dengan *snap* `1 mm`.
  * **Klik & Geser Area Kosong**: Menggeser tampilan kanvas (*Pan*).
  * **Scroll Wheel**: Memperbesar/memperkecil tampilan (*Zoom*).
* **Mobile / Layar Sentuh**:
  * **1 Jari**: Menggeser komponen elektronik atau menggeser kanvas (*Pan*).
  * **2 Jari (*Pinch*)**: *Pinch-to-Zoom* dan menggeser area kerja.
  * **Bottom Drawer**: Ketuk bilah pegangan bawah untuk mengubah tinggi panel parameter (`Normal` / `Perbesar` / `Perkecil`).

---

## 👨‍💻 Kredit & Lisensi

Dikembangkan oleh **DmarchX Robotic**.  
Silakan digunakan dan dikembangkan untuk kebutuhan riset, edukasi, maupun kompetisi robotika.