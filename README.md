# ThesisFlow — Academic Thesis Lifecycle, Topic Similarity Copilot & Auto-Scheduler

[![ThesisFlow CI](https://github.com/Raffy626/thesisflow/actions/workflows/ci.yml/badge.svg)](https://github.com/Raffy626/thesisflow/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-thesisflow--sable.vercel.app-4f46e5)](https://thesisflow-sable.vercel.app)

> **Live Production Demo:** [https://thesisflow-sable.vercel.app](https://thesisflow-sable.vercel.app) *(Tersedia fitur 1-Click Instant Demo Login untuk Mahasiswa, Dosen Pembimbing, dan Kaprodi tanpa perlu registrasi)*

**ThesisFlow** adalah platform manajemen skripsi, bimbingan akademik, deteksi kemiripan topik, dan penjadwalan sidang otomatis berbasis **Laravel 13 + Inertia.js + React + TypeScript + Tailwind CSS v4**.

Project ini dirancang untuk menyelesaikan masalah klasik operasional akademik di kampus: duplikasi topik skripsi antar-angkatan, revisi dokumen yang tercecer tanpa histori perubahan (*diff*), log bimbingan manual, serta bentrok jadwal antara Dosen Pembimbing, 2 Dosen Penguji, dan Ruangan Sidang.

---

## Fitur Engineering Utama

1. **Hybrid TF-IDF & Bigram Jaccard Topic Similarity Engine (`App\Services\TopicSimilarityService`)**
   - Melakukan tokenisasi, penghapusan *academic boilerplate stopwords* Bahasa Indonesia & Inggris, serta *lightweight Indonesian morphological stemming*.
   - Menghitung kombinasi bobot **TF-IDF Cosine Similarity** (55%), **Bigram Phrase Jaccard** (20%), dan **Title Overlap Coefficient** (25%) terhadap korpus skripsi alumni & proposal aktif.
   - Memberikan skor risiko duplikasi (`low`, `moderate`, `high`), ekstraksi kata kunci berbobot tertinggi, dan rekomendasi pembeda penelitian (*novelty tips*).

2. **Constraint-Satisfaction Conflict-Free Defense Auto-Scheduler (`App\Services\DefenseSchedulerService`)**
   - Mengotomatisasi penjadwalan sidang untuk mahasiswa berstatus `READY_FOR_DEFENSE` di dalam transaksi atomik (`DB::transaction` + `lockForUpdate`).
   - Memvalidasi 4 *hard constraints* sekaligus:
     1. Ketersediaan slot hari & jam Dosen Pembimbing tanpa irisan jadwal sidang lain.
     2. Pemilihan **2 Dosen Penguji** berbeda yang diprioritaskan berdasarkan kecocokan spesialisasi bidang riset (*domain match bonus*) dan pemerataan beban menguji (*workload balancing penalty*).
     3. Ketersediaan kapasitas Ruangan Sidang aktif tanpa *double-booking*.
     4. Transisi *State Machine* otomatis beserta *immutable audit log*.

3. **LCS Chapter Revision Versioning & Line Diff Engine (`App\Services\RevisionDiffService`)**
   - Mengimplementasikan algoritma *Dynamic Programming* **Longest Common Subsequence (LCS)** untuk membandingkan perubahan teks antar-versi draft Bab 1–5 (`v1 -> v2`) baris demi baris beserta *inline feedback* dosen.

4. **Strict Lifecycle State Machine & Multi-Role Workspace (`App\Enums\ThesisStatus`)**
   - Menjaga integritas status siklus skripsi (`topic_proposed` → `topic_approved` → `in_progress` ⇄ `revision_requested` → `ready_for_defense` → `defense_scheduled` → `completed`).
   - Dilengkapi **1-Click Instant Role Switcher** (`Mahasiswa`, `Dosen Pembimbing & Penguji`, `Kaprodi / Koordinator`) untuk memudahkan eksplorasi *end-to-end workflow*.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    UI["React 19 + TypeScript (Inertia.js)"] --> CTRL["Laravel 13 Controllers"]
    CTRL --> SM["ThesisStatus State Machine"]
    CTRL --> SIM["TopicSimilarityService (TF-IDF + Bigram)"]
    CTRL --> DIFF["RevisionDiffService (LCS Diff)"]
    CTRL --> SCHED["DefenseSchedulerService (Constraint Solver)"]
    SM --> DB[("Relational DB (SQLite / PostgreSQL)")]
    SIM --> DB
    SCHED --> DB
```

### Siklus Hidup Skripsi (State Machine)

```mermaid
stateDiagram-v2
    [*] --> topic_proposed
    topic_proposed --> topic_approved: ACC Kaprodi & Assign Pembimbing
    topic_proposed --> revision_requested: Kemiripan Tinggi / Revisi Topik
    topic_approved --> in_progress: Upload Draft Bab
    in_progress --> revision_requested: Dosen Minta Revisi
    revision_requested --> in_progress: Upload Versi Baru (vN+1)
    in_progress --> ready_for_defense: ACC Final Dosen Pembimbing
    ready_for_defense --> defense_scheduled: Conflict-Free Auto-Scheduler
    defense_scheduled --> completed: Pengesahan Nilai Sidang
```

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Backend Framework** | PHP 8.4+ / Laravel 13 |
| **Frontend & SPA Bridge** | Inertia.js v3, React, TypeScript, Lucide Icons |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) |
| **Testing & Quality** | PHPUnit 12 Feature & Domain Tests, Laravel Pint, TypeScript Strict Mode |
| **Deployment Runtime** | OCI Container (`Dockerfile.vercel` — PHP 8.4-FPM + Nginx Alpine) & GitHub Actions CI |

---

## Menjalankan Secara Lokal

```bash
# 1. Install dependensi PHP & Node
composer install
npm install --legacy-peer-deps

# 2. Siapkan environment & database demo
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate:fresh --seed

# 3. Build / jalankan server aplikasi
npm run build
php artisan serve
```

### Akun Demo (atau gunakan tombol 1-Click Demo Login di halaman utama)

| Role | Nama | Email | Password |
| :--- | :--- | :--- | :--- |
| **Mahasiswa** | Raffy Reshaina Pasha | `raffy.pasha@thesisflow.ac.id` | `password123` |
| **Dosen Pembimbing** | Dr. Ir. Hendra Wijaya, M.Kom. | `hendra.wijaya@thesisflow.ac.id` | `password123` |
| **Kaprodi / Koordinator** | Prof. Dr. Sari Kusuma, M.T. | `coordinator@thesisflow.ac.id` | `password123` |

---

## Menjalankan Automated Tests

```bash
vendor/bin/phpunit --testdox
npx tsc --noEmit
```
