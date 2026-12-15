# hanka_business_model

**Hanka** adalah platform **Multi-Tenant Enterprise Agentic RAG SaaS** berbasis AI untuk asisten pengetahuan internal perusahaan, lengkap dengan model bisnis berlangganan (*subscription tiers*), simulasi pembayaran (*checkout & invoice*), pembatasan kuota per perusahaan (*tenant*), serta dashboard analitik untuk Tenant Admin dan Super Admin.

---

## Fitur Utama

### 1. SaaS Business Model, Paket & Billing
- **3 Paket Langganan**:
  - **Starter (`Rp 0 / bulan`)**: Hingga 3 pengguna aktif, 5 dokumen Knowledge Base, dan 100 query AI/bulan.
  - **Business (`Rp 299.000 / bulan`)**: Hingga 25 pengguna aktif, 100 dokumen (`PDF`, `DOCX`, `PPTX`, `TXT`, `HTML`), 3.000 query AI/bulan, Semantic Caching, dan analitik.
  - **Enterprise (`Rp 999.000 / bulan`)**: Pengguna & dokumen tanpa batas, 25.000+ query AI/bulan, serta Tenant REST API Key khusus.
- **Siklus Tagihan**: Pilihan **Bulanan** dan **Tahunan (-20%)**.
- **Simulasi Checkout & Invoice**: Simulasi pembayaran multi-metode (`QRIS`, `Virtual Account`, `E-Wallet`, `Kartu Kredit`) dengan nomor invoice otomatis dan aktivasi paket instan.
- **Quota Enforcement**: Pembatasan & pelacakan pemakaian pengguna aktif, dokumen KB, dan jumlah query AI secara real-time per tenant.

### 2. Autentikasi & Multi-Tenant Workspace
- **Registrasi Workspace Bisnis Mandiri**: Pemilik usaha dapat langsung membuat workspace perusahaan dan aktif sebagai `tenant_admin` lengkap dengan **Kode Workspace** untuk dibagikan ke tim.
- **Gabung Workspace Karyawan**: Karyawan mendaftar menggunakan Kode Workspace dan menunggu persetujuan admin (`WaitingApproval`).
- **Role-Based Access**: Dukungan role `regular_user`, `tenant_admin`, dan `super_admin` berbasis JWT (`HS256`) + opsi Google OAuth.
- **Akses Demo 1-Klik**: Masuk langsung menggunakan akun demo dari Landing Page untuk kebutuhan presentasi/demo cepat.

### 3. AI Chat & Agentic RAG + Prototype Fallback
- **Antarmuka Chat AI**: Tanya-jawab dokumen perusahaan dengan output Markdown, daftar sumber kutipan dokumen, riwayat percakapan, Onboarding Modal, dan Product Tour interaktif.
- **Mode Prototype Lokal (`PROTOTYPE_MODE=auto`)**: Aplikasi tetap dapat berjalan penuh secara lokal tanpa API key eksternal (OpenAI/Groq/Qdrant), dan otomatis beralih ke full Agentic RAG + Semantic Caching saat API key diisi di `.env`.

### 4. Dashboard Admin & Pengalaman Pengguna
- **Tenant Admin Dashboard**: Salin Kode Workspace & REST API Key, grafik aktivitas (Recharts), Activity Logs karyawan, upload/download dokumen Knowledge Base, approval anggota baru, dan tab **Billing & Paket**.
- **Super Admin Dashboard**: Ringkasan total tenant, user, query, estimasi **MRR (Monthly Recurring Revenue)**, manajemen instance tenant, seed Knowledge Base lintas tenant, global access requests, audit logs global, dan tab **Pendapatan & Transaksi SaaS**.
- **Light Mode & Dark Mode + Multi-Bahasa (`ID` / `EN`)**: Pengalih tema siang/malam tersimpan di `localStorage`, switch bahasa ID/EN, serta animasi interaktif berbasis posisi kursor pada halaman harga.

---

## Tech Stack

- **Backend**: Python, FastAPI, Uvicorn, LangGraph, PyMySQL / SQLite3 / PostgreSQL, Passlib/Bcrypt, Python-JOSE (JWT)
- **AI / Retrieval (Opsional untuk Full AI Mode)**: LangChain, Groq, OpenAI, Qdrant, FlashRank, Unstructured
- **Frontend**: React 19, Vite, React Router, Recharts, i18next, React Markdown, Lucide React, React Joyride

---

## Panduan Setup Lokal (Tanpa Secret di Repository)

> **Catatan Keamanan:** File `.env`, kredensial API, database lokal (`*.db`, `*.sqlite3`), `node_modules/`, dan `.venv/` tidak disimpan di repository ini (sudah dikecualikan di `.gitignore`). Salin file template `.env.example` untuk konfigurasi lokal Anda.

### Prasyarat
- **Python 3.10+**
- **Node.js 20+** & `npm`
- **MySQL 8.0+** (misalnya Laragon) **atau** gunakan fallback **SQLite** lokal

### 1. Setup Backend (FastAPI)
```bash
# Buat & aktifkan virtual environment
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

# Install dependensi Python
pip install -r requirements.txt

# Salin template environment lalu sesuaikan konfigurasi lokal Anda
cp .env.example .env
```

Edit file `.env` sesuai environment lokal:
- Untuk **Prototype Mode + MySQL Lokal**:
  - Set `USE_LOCAL_DB=true` dan `LOCAL_DB_BACKEND=mysql` (atau `sqlite` / `auto`)
  - Isi `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` (buat database kosong terlebih dahulu di MySQL)
  - Biarkan `PROTOTYPE_MODE=auto` jika belum mengisi API key AI eksternal
  - Ganti `JWT_SECRET` dengan string acak yang aman
- Untuk **Full AI Mode**:
  - Isi `GROQ_API_KEY`, `OPENAI_API_KEY`, `QDRANT_CLUSTER_ENDPOINT`, dan `QDRANT_API_KEY`.

Jalankan backend:
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Setup Frontend (React + Vite)
```bash
cd frontend

# Install dependensi Node
npm install

# (Opsional) Salin environment frontend jika URL API berbeda
cp .env.example .env

# Jalankan mode development (port 5173)
npm run dev
```

Untuk production build (disajikan langsung oleh FastAPI dari `frontend/dist`):
```bash
cd frontend
npm run build
```

### 3. Menjalankan dengan Docker Compose (Opsional)
Pastikan `.env` sudah disiapkan di root proyek, lalu jalankan:
```bash
docker-compose up --build
```

---

## Struktur Utama Proyek

```text
├── app/
│   ├── main.py                  # Entry point FastAPI & static SPA serving
│   ├── config.py                # Konfigurasi environment & Prototype Mode
│   ├── routers/                 # Endpoint auth, admin, files, dan billing SaaS
│   ├── services/                # Database manager, JWT, billing plans, RAG & cache
│   ├── agents/                  # LangGraph workflows & node fallback
│   └── ingestion/               # Loader & chunker dokumen (PDF/DOCX/PPTX/TXT/HTML)
├── frontend/
│   ├── src/components/          # LandingPage, Checkout, Chat, TenantAdmin, SuperAdmin
│   ├── src/context/             # ThemeContext (Light / Dark mode)
│   ├── src/data/                # Konfigurasi paket harga SaaS
│   └── src/locales/             # Translasi Bahasa Indonesia (id) & Inggris (en)
├── scripts/                     # Utilitas reset & seed database
├── .env.example                 # Template konfigurasi environment (aman tanpa secret)
├── Dockerfile & docker-compose.yml
└── requirements.txt
```
