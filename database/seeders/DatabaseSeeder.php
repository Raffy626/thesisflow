<?php

namespace Database\Seeders;

use App\Enums\ThesisStatus;
use App\Enums\UserRole;
use App\Models\ArchivedThesis;
use App\Models\DefenseRoom;
use App\Models\DefenseSchedule;
use App\Models\GuidanceLog;
use App\Models\LecturerAvailability;
use App\Models\ThesisActivityLog;
use App\Models\ThesisProject;
use App\Models\ThesisRevision;
use App\Models\User;
use App\Services\TopicSimilarityService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $defaultPassword = Hash::make('password123');

        // 1. Coordinator (Kaprodi Computer Science)
        $coordinator = User::query()->create([
            'name' => 'Prof. Dr. Sari Kusuma, M.T.',
            'email' => 'coordinator@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::COORDINATOR,
            'identifier' => '0308017801',
            'department' => 'Computer Science',
            'specialization' => 'Software Engineering & Cloud',
            'max_supervisees' => 10,
            'avatar_color' => 'amber',
        ]);

        // 2. Five Faculty Lecturers across specializations
        $hendra = User::query()->create([
            'name' => 'Dr. Ir. Hendra Wijaya, M.Kom.',
            'email' => 'hendra.wijaya@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::LECTURER,
            'identifier' => '0314088501',
            'department' => 'Computer Science',
            'specialization' => 'Artificial Intelligence & NLP',
            'max_supervisees' => 6,
            'avatar_color' => 'emerald',
        ]);

        $arief = User::query()->create([
            'name' => 'Dr. Arief Budiman, S.Kom., M.Sc.',
            'email' => 'arief.budiman@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::LECTURER,
            'identifier' => '0321048702',
            'department' => 'Computer Science',
            'specialization' => 'Software Engineering & Cloud',
            'max_supervisees' => 6,
            'avatar_color' => 'sky',
        ]);

        $melissa = User::query()->create([
            'name' => 'Dr. Melissa Tanuwijaya, Ph.D.',
            'email' => 'melissa.tan@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::LECTURER,
            'identifier' => '0319098903',
            'department' => 'Computer Science',
            'specialization' => 'Artificial Intelligence & NLP',
            'max_supervisees' => 6,
            'avatar_color' => 'violet',
        ]);

        $rizky = User::query()->create([
            'name' => 'Rizky Pratama Putra, M.T.I.',
            'email' => 'rizky.putra@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::LECTURER,
            'identifier' => '0305119004',
            'department' => 'Computer Science',
            'specialization' => 'Cyber Security & Networks',
            'max_supervisees' => 6,
            'avatar_color' => 'rose',
        ]);

        $dewi = User::query()->create([
            'name' => 'Dr. Dewi Lestari Ningrum, M.Kom.',
            'email' => 'dewi.ningrum@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::LECTURER,
            'identifier' => '0328028805',
            'department' => 'Computer Science',
            'specialization' => 'Data Science & Analytics',
            'max_supervisees' => 6,
            'avatar_color' => 'teal',
        ]);

        // Weekly availability windows for all lecturers (Mon-Fri)
        foreach ([$hendra, $arief, $melissa, $rizky, $dewi] as $index => $lecturer) {
            foreach ([1, 2, 3, 4, 5] as $day) {
                // Stagger some days slightly for realistic constraint solving
                if (($index + $day) % 5 === 0) {
                    LecturerAvailability::query()->create([
                        'lecturer_id' => $lecturer->id,
                        'day_of_week' => $day,
                        'start_time' => '13:00',
                        'end_time' => '17:30',
                    ]);
                } else {
                    LecturerAvailability::query()->create([
                        'lecturer_id' => $lecturer->id,
                        'day_of_week' => $day,
                        'start_time' => '08:30',
                        'end_time' => '17:30',
                    ]);
                }
            }
        }

        // 3. Defense Rooms
        $room704 = DefenseRoom::query()->create([
            'code' => 'R-704',
            'name' => 'Ruang Sidang Utama 704',
            'campus' => 'Kemanggisan Anggrek',
            'capacity' => 16,
            'is_active' => true,
        ]);

        $room312 = DefenseRoom::query()->create([
            'code' => 'R-312',
            'name' => 'Smart Defense Room 312',
            'campus' => 'Alam Sutera',
            'capacity' => 14,
            'is_active' => true,
        ]);

        DefenseRoom::query()->create([
            'code' => 'R-502',
            'name' => 'Executive Seminar 502',
            'campus' => 'Kemanggisan Syahdan',
            'capacity' => 12,
            'is_active' => true,
        ]);

        DefenseRoom::query()->create([
            'code' => 'HYBRID-A',
            'name' => 'Hybrid Telepresence Room A',
            'campus' => 'Senayan / Zoom Enterprise',
            'capacity' => 25,
            'is_active' => true,
        ]);

        // 4. Historical Alumni Theses Archive (Corpus for TF-IDF + Bigram Similarity Engine)
        $archives = [
            [
                'title' => 'Fine-Tuning Model IndoBERT untuk Klasifikasi Sentimen Evaluasi Dosen dan Layanan Akademik Kampus',
                'author_name' => 'Jonathan Kurniawan',
                'author_nim' => '2401982310',
                'graduation_year' => 2025,
                'research_field' => 'Artificial Intelligence & NLP',
                'abstract' => 'Penelitian ini melakukan fine-tuning arsitektur transformer IndoBERT untuk mengklasifikasikan sentimen umpan balik mahasiswa terhadap evaluasi pengajaran dosen dan kepuasan layanan akademik dengan akurasi F1-score 91.4%.',
                'keywords' => ['IndoBERT', 'Sentiment Analysis', 'Evaluasi Dosen', 'NLP', 'Transformer'],
            ],
            [
                'title' => 'Deteksi Berita Hoaks Berbahasa Indonesia Menggunakan Hybrid IndoBERT dan Bi-LSTM',
                'author_name' => 'Putri Ramadhani',
                'author_nim' => '2401941120',
                'graduation_year' => 2025,
                'research_field' => 'Artificial Intelligence & NLP',
                'abstract' => 'Mengusulkan penggabungan contextual embedding IndoBERT dengan layer Bidirectional LSTM untuk mendeteksi disinformasi dan berita palsu pada media sosial Indonesia.',
                'keywords' => ['Hoax Detection', 'IndoBERT', 'Bi-LSTM', 'Deep Learning'],
            ],
            [
                'title' => 'Chatbot Layanan Akademik Mahasiswa Menggunakan Retrieval-Augmented Generation dan Vector Database',
                'author_name' => 'Vincentius Halim',
                'author_nim' => '2502018834',
                'graduation_year' => 2026,
                'research_field' => 'Artificial Intelligence & NLP',
                'abstract' => 'Membangun asisten tanya jawab buku pedoman akademik menggunakan pipeline Retrieval-Augmented Generation (RAG) berbasis dense vector embedding dan PostgreSQL pgvector.',
                'keywords' => ['RAG', 'Vector Database', 'pgvector', 'Chatbot Akademik', 'LLM'],
            ],
            [
                'title' => 'Arsitektur Reservasi Fasilitas Olahraga Kampus Berbasis Event-Driven Microservices dan Redis Locking',
                'author_name' => 'Dimas Prasetyo',
                'author_nim' => '2401920045',
                'graduation_year' => 2025,
                'research_field' => 'Software Engineering & Cloud',
                'abstract' => 'Merancang sistem pemesanan lapangan olahraga kampus tahan lonjakan trafik menggunakan distributed lock Redis dan komunikasi asinkron RabbitMQ untuk mencegah race condition.',
                'keywords' => ['Microservices', 'Redis Lock', 'Booking System', 'Concurrency'],
            ],
            [
                'title' => 'Prediksi Churn dan Risiko Drop-Out Mahasiswa Menggunakan Ensemble XGBoost dan SHAP Explainability',
                'author_name' => 'Felicia Wijaya',
                'author_nim' => '2301874412',
                'graduation_year' => 2024,
                'research_field' => 'Data Science & Analytics',
                'abstract' => 'Menganalisis histori IPK, kehadiran kuliah, dan aktivitas LMS mahasiswa menggunakan algoritma XGBoost serta interpretasi fitur SHAP untuk intervensi akademik dini.',
                'keywords' => ['XGBoost', 'SHAP', 'Student Dropout', 'Explainable AI', 'Educational Data Mining'],
            ],
            [
                'title' => 'Deteksi Serangan DDoS pada Jaringan IoT Kampus Cerdas Menggunakan Federated Learning',
                'author_name' => 'Reyhan Alfarizi',
                'author_nim' => '2401957781',
                'graduation_year' => 2025,
                'research_field' => 'Cyber Security & Networks',
                'abstract' => 'Mengimplementasikan kerangka kerja Federated Learning terdesentralisasi untuk mendeteksi anomali trafik DDoS pada gateway sensor IoT gedung kampus tanpa membagikan paket data mentah.',
                'keywords' => ['Federated Learning', 'DDoS Detection', 'IoT Security', 'Intrusion Detection'],
            ],
            [
                'title' => 'Optimasi Penjadwalan Mata Kuliah dan Ruangan Kelas Menggunakan Hybrid Genetic Algorithm dan Simulated Annealing',
                'author_name' => 'Samuel Kristianto',
                'author_nim' => '2301859901',
                'graduation_year' => 2024,
                'research_field' => 'Artificial Intelligence & NLP',
                'abstract' => 'Menyelesaikan masalah constraint satisfaction penjadwalan ruang kelas dan dosen menggunakan kombinasi algoritma genetika dan simulated annealing bebas bentrok.',
                'keywords' => ['Genetic Algorithm', 'Timetabling', 'Simulated Annealing', 'Optimization'],
            ],
            [
                'title' => 'Sistem Verifikasi Ijazah Digital Anti-Pemalsuan Menggunakan Smart Contract Ethereum dan IPFS',
                'author_name' => 'Michelle Kusnadi',
                'author_nim' => '2401963319',
                'graduation_year' => 2025,
                'research_field' => 'Cyber Security & Networks',
                'abstract' => 'Membangun mekanisme penerbitan dan validasi kredensial kelulusan akademik menggunakan penyimpanan terdesentralisasi IPFS dan tanda tangan kriptografi pada jaringan blockchain.',
                'keywords' => ['Blockchain', 'Smart Contract', 'IPFS', 'Digital Credential'],
            ],
        ];

        foreach ($archives as $item) {
            ArchivedThesis::query()->create($item);
        }

        // 5. Students & Thesis Projects across Lifecycle States
        $similarityService = app(TopicSimilarityService::class);

        // Student 1 (Primary Demo Account): Raffy Reshaina Pasha — IN_PROGRESS Chapter 3
        $raffy = User::query()->create([
            'name' => 'Raffy Reshaina Pasha',
            'email' => 'raffy.pasha@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602118492',
            'department' => 'Computer Science',
            'specialization' => 'Artificial Intelligence & NLP',
            'avatar_color' => 'indigo',
        ]);

        $raffyTitle = 'Arsitektur Multi-Agent GraphRAG untuk Copilot Literatur Skripsi dengan Evaluasi Mitigasi Hallucination';
        $raffyAbstract = 'Penelitian ini merancang arsitektur Graph-based Retrieval-Augmented Generation (GraphRAG) dengan orkestrasi multi-agent verifikator sitasi untuk membantu penelusuran literatur ilmiah mahasiswa serta menekan tingkat halusinasi faktual menggunakan metrik RAGAS.';
        $raffySim = $similarityService->analyze($raffyTitle, $raffyAbstract, ['GraphRAG', 'Multi-Agent', 'Hallucination', 'RAGAS']);

        $raffyThesis = ThesisProject::query()->create([
            'student_id' => $raffy->id,
            'supervisor_id' => $hendra->id,
            'title' => $raffyTitle,
            'abstract' => $raffyAbstract,
            'research_field' => 'Artificial Intelligence & NLP',
            'keywords' => ['GraphRAG', 'Multi-Agent LLM', 'Hallucination Mitigation', 'RAGAS'],
            'status' => ThesisStatus::IN_PROGRESS,
            'current_chapter' => 3,
            'similarity_score' => $raffySim['highest_score'],
            'most_similar_archive_title' => $raffySim['most_similar_title'],
            'approved_at' => now()->subDays(35),
        ]);

        // Raffy Revisions (with v1 -> v2 on Chapter 2 so LCS Diff Viewer shines immediately!)
        ThesisRevision::query()->create([
            'thesis_project_id' => $raffyThesis->id,
            'submitted_by' => $raffy->id,
            'reviewed_by' => $hendra->id,
            'chapter_number' => 1,
            'version_number' => 1,
            'document_url' => 'https://docs.campus.ac.id/thesis/2602118492/bab-1-v1.pdf',
            'content_text' => "BAB 1 PENDAHULUAN\n1.1 Latar Belakang\nPencarian literatur ilmiah sering terkendala halusinasi ketika mahasiswa menggunakan Large Language Models standar tanpa grounding dokumen.\n1.2 Rumusan Masalah\nBagaimana mengintegrasikan Knowledge Graph dengan dense vector retrieval agar sitasi tetap akurat?\n1.3 Tujuan Penelitian\nMengukur penurunan hallucination rate menggunakan framework evaluasi RAGAS pada 500 abstrak jurnal Computer Science.",
            'student_notes' => 'Draft awal Bab 1 mencakup latar belakang, rumusan masalah, dan ruang lingkup.',
            'review_status' => 'approved',
            'lecturer_feedback' => 'Rumusan masalah tajam dan terukur. Silakan lanjut ke Bab 2 Tinjauan Pustaka.',
            'reviewed_at' => now()->subDays(28),
        ]);

        ThesisRevision::query()->create([
            'thesis_project_id' => $raffyThesis->id,
            'submitted_by' => $raffy->id,
            'reviewed_by' => $hendra->id,
            'chapter_number' => 2,
            'version_number' => 1,
            'document_url' => 'https://docs.campus.ac.id/thesis/2602118492/bab-2-v1.pdf',
            'content_text' => "BAB 2 TINJAUAN PUSTAKA\n2.1 Retrieval-Augmented Generation (RAG)\nPipeline RAG konvensional memotong dokumen menjadi potongan teks statis berukuran 512 token.\n2.2 Metode Evaluasi\nEvaluasi dilakukan menggunakan survei kuesioner kepuasan pengguna terhadap 20 responden mahasiswa.\n2.3 Penelitian Terdahulu\nHalim (2026) membangun chatbot akademik menggunakan dense vector pgvector.",
            'student_notes' => 'Draft pertama Bab 2 studi literatur RAG.',
            'review_status' => 'revision_needed',
            'lecturer_feedback' => 'Bagian 2.2 jangan hanya memakai survei subjektif! Ganti dengan metrik kuantitatif RAGAS (Faithfulness, Answer Relevancy, Context Precision) dan tambahkan sub-bab Knowledge Graph Extraction.',
            'reviewed_at' => now()->subDays(16),
        ]);

        ThesisRevision::query()->create([
            'thesis_project_id' => $raffyThesis->id,
            'submitted_by' => $raffy->id,
            'reviewed_by' => $hendra->id,
            'chapter_number' => 2,
            'version_number' => 2,
            'document_url' => 'https://docs.campus.ac.id/thesis/2602118492/bab-2-v2.pdf',
            'content_text' => "BAB 2 TINJAUAN PUSTAKA\n2.1 Retrieval-Augmented Generation (RAG)\nPipeline RAG konvensional memotong dokumen menjadi potongan teks statis berukuran 512 token sehingga kehilangan relasi lintas dokumen.\n2.2 Knowledge Graph & Entity Relation Extraction\nGraphRAG mengekstraksi triplet entitas-relasi untuk menghubungkan konsep metodologi antar paper secara eksplisit.\n2.3 Metode Evaluasi Kuantitatif RAGAS\nEvaluasi diukur secara objektif menggunakan metrik Faithfulness, Context Precision, dan Answer Relevancy pada benchmark 500 pertanyaan akademik.\n2.4 Penelitian Terdahulu\nHalim (2026) membangun chatbot akademik menggunakan dense vector pgvector namun belum menangani multi-hop reasoning.",
            'student_notes' => 'Revisi Bab 2 v2: mengganti survei subjektif dengan metrik kuantitatif RAGAS serta menambah sub-bab Knowledge Graph.',
            'review_status' => 'approved',
            'lecturer_feedback' => 'Perbaikan sangat solid! Perbandingan gap dengan penelitian Halim (2026) sudah jelas. Lanjut Bab 3 Metodologi.',
            'reviewed_at' => now()->subDays(10),
        ]);

        ThesisRevision::query()->create([
            'thesis_project_id' => $raffyThesis->id,
            'submitted_by' => $raffy->id,
            'reviewed_by' => null,
            'chapter_number' => 3,
            'version_number' => 1,
            'document_url' => 'https://docs.campus.ac.id/thesis/2602118492/bab-3-v1.pdf',
            'content_text' => "BAB 3 METODOLOGI PENELITIAN\n3.1 Arsitektur Multi-Agent Pipeline\nSistem terdiri atas tiga agen terorkestrasi: Query Planner Agent, Hybrid Graph+Vector Retriever, dan Citation Verifier Agent.\n3.2 Dataset Eksperimen\nKorpus pengujian mencakup 1.200 publikasi ilmiah dan skripsi Computer Science tahun 2022-2026.\n3.3 Skenario Ablation Study\nMembandingkan Naive Dense RAG vs Hybrid BM25+Vector vs Multi-Agent GraphRAG pada latensi p95 dan skor Faithfulness.",
            'student_notes' => 'Mohon review rancangan arsitektur 3-agent dan skenario ablation study di Bab 3 Pak.',
            'review_status' => 'pending',
            'lecturer_feedback' => null,
            'reviewed_at' => null,
        ]);

        // Guidance Logs for Raffy
        $guidanceEntries = [
            ['days_ago' => 34, 'mode' => 'onsite', 'topic' => 'Validasi Ruang Lingkup & Novelty GraphRAG', 'action' => 'Finalisasi batasan masalah terhadap penelitian RAG 2026.', 'verified' => true],
            ['days_ago' => 27, 'mode' => 'online', 'topic' => 'Review Bab 1 & Rumusan Metrik Evaluasi', 'action' => 'Susun matriks perbandingan 5 paper utama untuk Bab 2.', 'verified' => true],
            ['days_ago' => 17, 'mode' => 'onsite', 'topic' => 'Evaluasi Draft Bab 2 v1', 'action' => 'Ganti evaluasi kuesioner menjadi benchmark RAGAS otomatis.', 'verified' => true],
            ['days_ago' => 10, 'mode' => 'online', 'topic' => 'ACC Bab 2 v2 & Diskusi Topologi Agent', 'action' => 'Mulai perancangan diagram alir Bab 3 dan skema database.', 'verified' => true],
            ['days_ago' => 3, 'mode' => 'onsite', 'topic' => 'Asistensi Desain Ablation Study Bab 3', 'action' => 'Unggah draft Bab 3 v1 untuk direview minggu ini.', 'verified' => false],
        ];

        foreach ($guidanceEntries as $entry) {
            GuidanceLog::query()->create([
                'thesis_project_id' => $raffyThesis->id,
                'meeting_date' => now()->subDays($entry['days_ago'])->toDateString(),
                'mode' => $entry['mode'],
                'topic_discussed' => $entry['topic'],
                'action_items' => $entry['action'],
                'is_verified' => $entry['verified'],
                'verified_at' => $entry['verified'] ? now()->subDays($entry['days_ago'] - 1) : null,
            ]);
        }

        // Student 2: Nadia Putri — READY_FOR_DEFENSE (Ready for 1-click Auto-Scheduler!)
        $nadia = User::query()->create([
            'name' => 'Nadia Putri Pratama',
            'email' => 'nadia.putri@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602093318',
            'department' => 'Computer Science',
            'specialization' => 'Software Engineering & Cloud',
            'avatar_color' => 'sky',
        ]);

        ThesisProject::query()->create([
            'student_id' => $nadia->id,
            'supervisor_id' => $arief->id,
            'title' => 'Autoscaling Prediktif Cluster Kubernetes Berbasis Beban Trafik Bi-GRU pada Platform Ujian Kampus',
            'abstract' => 'Mengintegrasikan peramalan deret waktu Bidirectional GRU ke dalam custom metrics Horizontal Pod Autoscaler Kubernetes untuk mengantisipasi lonjakan trafik ujian serentak.',
            'research_field' => 'Software Engineering & Cloud',
            'keywords' => ['Kubernetes', 'Predictive Autoscaling', 'Bi-GRU', 'Cloud Native'],
            'status' => ThesisStatus::READY_FOR_DEFENSE,
            'current_chapter' => 5,
            'similarity_score' => 18.4,
            'most_similar_archive_title' => 'Arsitektur Reservasi Fasilitas Olahraga Kampus Berbasis Event-Driven Microservices dan Redis Locking',
            'approved_at' => now()->subDays(90),
            'ready_for_defense_at' => now()->subDays(2),
        ]);

        // Student 3: Kevin Sanjaya Tan — READY_FOR_DEFENSE (Also supervised by Hendra, ready for batch auto-scheduler!)
        $kevin = User::query()->create([
            'name' => 'Kevin Sanjaya Tan',
            'email' => 'kevin.tan@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602104471',
            'department' => 'Computer Science',
            'specialization' => 'Data Science & Analytics',
            'avatar_color' => 'teal',
        ]);

        ThesisProject::query()->create([
            'student_id' => $kevin->id,
            'supervisor_id' => $dewi->id,
            'title' => 'Deteksi Anomali Laporan Keuangan Organisasi Mahasiswa Menggunakan Isolation Forest dan Counterfactual Explanation',
            'abstract' => 'Membangun pipeline audit otomatis transaksi kas dan LPJ kegiatan kemahasiswaan menggunakan algoritma unsupervised Isolation Forest untuk menandai anomali anggaran secara transparan.',
            'research_field' => 'Data Science & Analytics',
            'keywords' => ['Anomaly Detection', 'Isolation Forest', 'Financial Audit', 'XAI'],
            'status' => ThesisStatus::READY_FOR_DEFENSE,
            'current_chapter' => 5,
            'similarity_score' => 24.6,
            'most_similar_archive_title' => 'Prediksi Churn dan Risiko Drop-Out Mahasiswa Menggunakan Ensemble XGBoost dan SHAP Explainability',
            'approved_at' => now()->subDays(84),
            'ready_for_defense_at' => now()->subDay(),
        ]);

        // Student 4: Alya Zahra Maharani — TOPIC_PROPOSED (High similarity warning showcase for Coordinator!)
        $alya = User::query()->create([
            'name' => 'Alya Zahra Maharani',
            'email' => 'alya.maharani@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602149920',
            'department' => 'Computer Science',
            'specialization' => 'Artificial Intelligence & NLP',
            'avatar_color' => 'rose',
        ]);

        $alyaTitle = 'Implementasi Fine-Tuning IndoBERT untuk Analisis Sentimen Evaluasi Pengajaran Dosen dan Layanan Akademik';
        $alyaAbstract = 'Penelitian ini mengusulkan penggunaan model transformer IndoBERT untuk klasifikasi sentimen ulasan mahasiswa pada kuesioner evaluasi dosen dan kualitas layanan akademik kampus.';
        $alyaSim = $similarityService->analyze($alyaTitle, $alyaAbstract, ['IndoBERT', 'Sentiment Analysis', 'Evaluasi Dosen']);

        ThesisProject::query()->create([
            'student_id' => $alya->id,
            'supervisor_id' => null,
            'title' => $alyaTitle,
            'abstract' => $alyaAbstract,
            'research_field' => 'Artificial Intelligence & NLP',
            'keywords' => ['IndoBERT', 'Sentiment Analysis', 'Evaluasi Dosen'],
            'status' => ThesisStatus::TOPIC_PROPOSED,
            'current_chapter' => 1,
            'similarity_score' => $alyaSim['highest_score'],
            'most_similar_archive_title' => $alyaSim['most_similar_title'],
        ]);

        // Student 5: Farhan Maulana — TOPIC_PROPOSED (Clean unique topic ready for Coordinator approval!)
        $farhan = User::query()->create([
            'name' => 'Farhan Maulana Hakim',
            'email' => 'farhan.hakim@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602153011',
            'department' => 'Computer Science',
            'specialization' => 'Cyber Security & Networks',
            'avatar_color' => 'violet',
        ]);

        $farhanTitle = 'Deteksi Kerentanan Broken Object Level Authorization pada REST API Menggunakan Property-Based Fuzzing';
        $farhanAbstract = 'Merancang mesin automated security fuzzing berbasis OpenAPI specification graph untuk mendeteksi celah otorisasi BOLA/IDOR secara dini pada pipeline Continuous Integration.';
        $farhanSim = $similarityService->analyze($farhanTitle, $farhanAbstract, ['API Security', 'BOLA', 'Fuzzing', 'CI/CD']);

        ThesisProject::query()->create([
            'student_id' => $farhan->id,
            'supervisor_id' => null,
            'title' => $farhanTitle,
            'abstract' => $farhanAbstract,
            'research_field' => 'Cyber Security & Networks',
            'keywords' => ['API Security', 'BOLA', 'Fuzzing', 'DevSecOps'],
            'status' => ThesisStatus::TOPIC_PROPOSED,
            'current_chapter' => 1,
            'similarity_score' => $farhanSim['highest_score'],
            'most_similar_archive_title' => $farhanSim['most_similar_title'],
        ]);

        // Student 6: Bagas Adi Nugroho — DEFENSE_SCHEDULED
        $bagas = User::query()->create([
            'name' => 'Bagas Adi Nugroho',
            'email' => 'bagas.nugroho@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602081104',
            'department' => 'Computer Science',
            'specialization' => 'Cyber Security & Networks',
            'avatar_color' => 'emerald',
        ]);

        $bagasThesis = ThesisProject::query()->create([
            'student_id' => $bagas->id,
            'supervisor_id' => $rizky->id,
            'title' => 'Zero-Trust Internal API Gateway dengan Mutual TLS dan Cryptographic Token Binding',
            'abstract' => 'Mengamankan komunikasi antar layanan internal kampus dari ancaman token replay dan lateral movement menggunakan mTLS berbasis SPIFFE/SPIRE.',
            'research_field' => 'Cyber Security & Networks',
            'keywords' => ['Zero-Trust', 'mTLS', 'API Gateway', 'SPIFFE'],
            'status' => ThesisStatus::DEFENSE_SCHEDULED,
            'current_chapter' => 5,
            'similarity_score' => 16.2,
            'approved_at' => now()->subDays(100),
            'ready_for_defense_at' => now()->subDays(7),
        ]);

        $nextWeekday = now()->addDays(3);
        if ($nextWeekday->isWeekend()) {
            $nextWeekday = $nextWeekday->nextWeekday();
        }

        DefenseSchedule::query()->create([
            'thesis_project_id' => $bagasThesis->id,
            'room_id' => $room704->id,
            'supervisor_id' => $rizky->id,
            'examiner_1_id' => $arief->id,
            'examiner_2_id' => $hendra->id,
            'scheduled_date' => $nextWeekday->toDateString(),
            'start_time' => '09:00',
            'end_time' => '10:30',
            'status' => 'scheduled',
            'scheduler_notes' => 'Auto-plotted conflict-free: 0 bentrok jadwal pada Pembimbing, 2 Penguji & R-704.',
        ]);

        // Student 7: Clarissa Devina — COMPLETED
        $clarissa = User::query()->create([
            'name' => 'Clarissa Devina Putri',
            'email' => 'clarissa.devina@thesisflow.ac.id',
            'password' => $defaultPassword,
            'role' => UserRole::STUDENT,
            'identifier' => '2602075519',
            'department' => 'Computer Science',
            'specialization' => 'Software Engineering & Cloud',
            'avatar_color' => 'amber',
        ]);

        $clarissaThesis = ThesisProject::query()->create([
            'student_id' => $clarissa->id,
            'supervisor_id' => $hendra->id,
            'title' => 'Sandbox Penilaian Kode Otomatis Berbasis WebAssembly Isolates untuk Praktikum Struktur Data',
            'abstract' => 'Mengeksekusi kode praktikum mahasiswa dalam WebAssembly runtime terisolasi dengan cold-start di bawah 5 milidetik dan batas memori deterministik.',
            'research_field' => 'Software Engineering & Cloud',
            'keywords' => ['WebAssembly', 'Automated Grading', 'Sandbox', 'EdTech'],
            'status' => ThesisStatus::COMPLETED,
            'current_chapter' => 5,
            'similarity_score' => 14.8,
            'approved_at' => now()->subDays(120),
            'ready_for_defense_at' => now()->subDays(20),
        ]);

        DefenseSchedule::query()->create([
            'thesis_project_id' => $clarissaThesis->id,
            'room_id' => $room312->id,
            'supervisor_id' => $hendra->id,
            'examiner_1_id' => $arief->id,
            'examiner_2_id' => $melissa->id,
            'scheduled_date' => now()->subDays(10)->toDateString(),
            'start_time' => '13:30',
            'end_time' => '15:00',
            'status' => 'completed',
            'final_score' => 92.5,
            'grade_letter' => 'A',
            'scheduler_notes' => 'Sidang selesai dilaksanakan tepat waktu.',
        ]);

        // Seed Audit Activity Logs
        ThesisActivityLog::query()->create([
            'thesis_project_id' => $raffyThesis->id,
            'actor_id' => $coordinator->id,
            'action' => 'supervisor_assigned',
            'from_status' => ThesisStatus::TOPIC_PROPOSED->value,
            'to_status' => ThesisStatus::IN_PROGRESS->value,
            'description' => 'Topik disetujui Kaprodi & dialokasikan ke Dr. Ir. Hendra Wijaya, M.Kom.',
        ]);

        ThesisActivityLog::query()->create([
            'thesis_project_id' => $raffyThesis->id,
            'actor_id' => $hendra->id,
            'action' => 'chapter_approved',
            'from_status' => ThesisStatus::IN_PROGRESS->value,
            'to_status' => ThesisStatus::IN_PROGRESS->value,
            'description' => 'Bab 2 v2 disetujui setelah perbaikan metrik evaluasi RAGAS.',
        ]);

        ThesisActivityLog::query()->create([
            'thesis_project_id' => $bagasThesis->id,
            'actor_id' => $coordinator->id,
            'action' => 'defense_scheduled',
            'from_status' => ThesisStatus::READY_FOR_DEFENSE->value,
            'to_status' => ThesisStatus::DEFENSE_SCHEDULED->value,
            'description' => 'Auto-scheduler menetapkan jadwal sidang di R-704 Kemanggisan Anggrek.',
        ]);
    }
}
