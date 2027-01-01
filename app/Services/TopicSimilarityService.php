<?php

namespace App\Services;

use App\Models\ArchivedThesis;
use App\Models\ThesisProject;

class TopicSimilarityService
{
    /**
     * Indonesian & English academic boilerplate stopwords that should not inflate topic overlap.
     *
     * @var list<string>
     */
    private const STOPWORDS = [
        'dan', 'atau', 'yang', 'pada', 'untuk', 'dengan', 'dalam', 'dari', 'oleh', 'sebagai',
        'terhadap', 'melalui', 'studi', 'kasus', 'implementasi', 'analisis', 'perancangan',
        'pengembangan', 'aplikasi', 'sistem', 'informasi', 'berbasis', 'menggunakan', 'metode',
        'pendekatan', 'evaluasi', 'optimasi', 'rancang', 'bangun', 'universitas', 'kampus',
        'mahasiswa', 'skripsi', 'tugas', 'akhir', 'model', 'algoritma', 'teknik', 'web',
        'the', 'and', 'for', 'with', 'using', 'based', 'system', 'application', 'analysis',
        'design', 'implementation', 'study', 'case', 'approach', 'method', 'evaluation',
        'development', 'into', 'from', 'that', 'this', 'through', 'towards', 'platform',
    ];

    /**
     * Analyze similarity of a proposed title + abstract against archived and active theses.
     *
     * @param  array<int, string>  $keywords
     * @return array{
     *     highest_score: float,
     *     risk_level: string,
     *     verdict: string,
     *     most_similar_title: ?string,
     *     extracted_terms: list<string>,
     *     differentiation_tips: list<string>,
     *     matches: list<array{
     *         id: int,
     *         source_type: string,
     *         title: string,
     *         author_name: string,
     *         year: int,
     *         research_field: string,
     *         score: float,
     *         shared_terms: list<string>
     *     }>
     * }
     */
    public function analyze(string $title, string $abstract = '', array $keywords = [], ?int $excludeProjectId = null): array
    {
        $queryWeightedText = implode(' ', [
            str_repeat($title.' ', 3),
            $abstract,
            str_repeat(implode(' ', $keywords).' ', 2),
        ]);

        $queryTokens = $this->tokenize($queryWeightedText);
        $queryTitleTokens = array_values(array_unique($this->tokenize($title)));
        $queryBigrams = $this->makeBigrams($this->tokenize($title.' '.$abstract));

        if ($queryTokens === []) {
            return [
                'highest_score' => 0.0,
                'risk_level' => 'low',
                'verdict' => 'Masukkan judul dan abstrak yang lebih deskriptif untuk dianalisis.',
                'most_similar_title' => null,
                'extracted_terms' => [],
                'differentiation_tips' => [],
                'matches' => [],
            ];
        }

        $corpus = [];

        foreach (ArchivedThesis::query()->get() as $archive) {
            $docText = implode(' ', [
                str_repeat($archive->title.' ', 3),
                $archive->abstract,
                str_repeat(implode(' ', $archive->keywords ?? []).' ', 2),
            ]);
            $corpus[] = [
                'id' => $archive->id,
                'source_type' => 'archive',
                'title' => $archive->title,
                'author_name' => $archive->author_name.' (Alumni '.$archive->graduation_year.')',
                'year' => (int) $archive->graduation_year,
                'research_field' => $archive->research_field,
                'tokens' => $this->tokenize($docText),
                'title_tokens' => array_values(array_unique($this->tokenize($archive->title))),
                'bigrams' => $this->makeBigrams($this->tokenize($archive->title.' '.$archive->abstract)),
            ];
        }

        $activeQuery = ThesisProject::query()->with('student');
        if ($excludeProjectId !== null) {
            $activeQuery->where('id', '!=', $excludeProjectId);
        }

        foreach ($activeQuery->get() as $project) {
            $docText = implode(' ', [
                str_repeat($project->title.' ', 3),
                $project->abstract,
                str_repeat(implode(' ', $project->keywords ?? []).' ', 2),
            ]);
            $corpus[] = [
                'id' => $project->id,
                'source_type' => 'active',
                'title' => $project->title,
                'author_name' => ($project->student?->name ?? 'Mahasiswa Aktif').' (Aktif)',
                'year' => (int) ($project->created_at?->year ?? now()->year),
                'research_field' => $project->research_field,
                'tokens' => $this->tokenize($docText),
                'title_tokens' => array_values(array_unique($this->tokenize($project->title))),
                'bigrams' => $this->makeBigrams($this->tokenize($project->title.' '.$project->abstract)),
            ];
        }

        // Build Inverse Document Frequency (IDF) across query + corpus
        $allDocsTokens = array_merge([$queryTokens], array_column($corpus, 'tokens'));
        $docCount = count($allDocsTokens);
        $docFreq = [];

        foreach ($allDocsTokens as $tokens) {
            foreach (array_unique($tokens) as $term) {
                $docFreq[$term] = ($docFreq[$term] ?? 0) + 1;
            }
        }

        $idf = [];
        foreach ($docFreq as $term => $df) {
            $idf[$term] = log(($docCount + 1) / ($df + 1)) + 1.0;
        }

        $queryVector = $this->tfidfVector($queryTokens, $idf);
        $extractedTerms = $this->topWeightedTerms($queryVector, 8);

        $matches = [];
        foreach ($corpus as $doc) {
            if ($doc['tokens'] === []) {
                continue;
            }

            $docVector = $this->tfidfVector($doc['tokens'], $idf);
            $cosine = $this->cosineSimilarity($queryVector, $docVector);
            $bigramJaccard = $this->jaccardSimilarity($queryBigrams, $doc['bigrams']);
            $titleOverlap = $this->overlapCoefficient($queryTitleTokens, $doc['title_tokens']);

            // Weighted hybrid academic similarity score (TF-IDF semantic terms + phrase bigrams + title overlap)
            $rawScore = (0.55 * $cosine) + (0.20 * $bigramJaccard) + (0.25 * $titleOverlap);
            $percentage = round(min(99.0, $rawScore * 100), 1);

            if ($percentage < 8.0) {
                continue;
            }

            $sharedTerms = array_values(array_intersect(
                array_keys($queryVector),
                array_keys($docVector)
            ));

            usort($sharedTerms, fn (string $a, string $b) => ($queryVector[$b] ?? 0) <=> ($queryVector[$a] ?? 0));

            $matches[] = [
                'id' => $doc['id'],
                'source_type' => $doc['source_type'],
                'title' => $doc['title'],
                'author_name' => $doc['author_name'],
                'year' => $doc['year'],
                'research_field' => $doc['research_field'],
                'score' => $percentage,
                'shared_terms' => array_slice($sharedTerms, 0, 6),
            ];
        }

        usort($matches, fn (array $a, array $b) => $b['score'] <=> $a['score']);
        $topMatches = array_slice($matches, 0, 5);

        $highestScore = $topMatches[0]['score'] ?? 0.0;
        $mostSimilarTitle = $topMatches[0]['title'] ?? null;

        [$riskLevel, $verdict] = match (true) {
            $highestScore >= 60.0 => [
                'high',
                'Risiko Duplikasi Tinggi (>= 60%). Topik memiliki irisan metode dan objek penelitian yang sangat dekat dengan arsip sebelumnya. Wajib memperjelas pembeda arsitektur, dataset, atau metrik evaluasi.',
            ],
            $highestScore >= 35.0 => [
                'moderate',
                'Kemiripan Moderat (35%–59%). Domain penelitian serupa dengan skripsi terdahulu, namun masih layak disetujui bila memiliki kontribusi teknis atau studi kasus yang berbeda.',
            ],
            default => [
                'low',
                'Topik Unik & Aman (< 35%). Belum ditemukan kemiripan signifikan pada repositori skripsi alumni maupun proposal aktif.',
            ],
        };

        $tips = $this->buildDifferentiationTips($highestScore, $topMatches[0]['shared_terms'] ?? [], $extractedTerms);

        return [
            'highest_score' => $highestScore,
            'risk_level' => $riskLevel,
            'verdict' => $verdict,
            'most_similar_title' => $mostSimilarTitle,
            'extracted_terms' => $extractedTerms,
            'differentiation_tips' => $tips,
            'matches' => $topMatches,
        ];
    }

    /**
     * @return list<string>
     */
    public function tokenize(string $text): array
    {
        $normalized = mb_strtolower($text, 'UTF-8');
        $normalized = preg_replace('/[^a-z0-9\s\-]/u', ' ', $normalized) ?? '';
        $rawParts = preg_split('/[\s\-]+/', trim($normalized)) ?: [];

        $stopwordLookup = array_flip(self::STOPWORDS);
        $tokens = [];

        foreach ($rawParts as $word) {
            if (strlen($word) < 3 || ctype_digit($word) || isset($stopwordLookup[$word])) {
                continue;
            }

            $stemmed = $this->lightStem($word);
            if (strlen($stemmed) >= 3 && ! isset($stopwordLookup[$stemmed])) {
                $tokens[] = $stemmed;
            }
        }

        return $tokens;
    }

    private function lightStem(string $word): string
    {
        // Preserve technical acronyms & domain terms
        if (strlen($word) <= 5) {
            return $word;
        }

        foreach (['nya', 'kan', 'an'] as $suffix) {
            if (str_ends_with($word, $suffix) && strlen($word) - strlen($suffix) >= 4) {
                $word = substr($word, 0, -strlen($suffix));
                break;
            }
        }

        foreach (['meng', 'peng', 'ber', 'ter', 'per'] as $prefix) {
            if (str_starts_with($word, $prefix) && strlen($word) - strlen($prefix) >= 4) {
                $word = substr($word, strlen($prefix));
                break;
            }
        }

        return $word;
    }

    /**
     * @param  list<string>  $tokens
     * @return list<string>
     */
    private function makeBigrams(array $tokens): array
    {
        $unique = array_values($tokens);
        $count = count($unique);
        if ($count < 2) {
            return $unique;
        }

        $bigrams = [];
        for ($i = 0; $i < $count - 1; $i++) {
            $bigrams[] = $unique[$i].'_'.$unique[$i + 1];
        }

        return array_values(array_unique($bigrams));
    }

    /**
     * @param  list<string>  $tokens
     * @param  array<string, float>  $idf
     * @return array<string, float>
     */
    private function tfidfVector(array $tokens, array $idf): array
    {
        $total = count($tokens);
        if ($total === 0) {
            return [];
        }

        $counts = array_count_values($tokens);
        $vector = [];

        foreach ($counts as $term => $count) {
            $tf = 1 + log($count);
            $vector[$term] = $tf * ($idf[$term] ?? 1.0);
        }

        return $vector;
    }

    /**
     * @param  array<string, float>  $vecA
     * @param  array<string, float>  $vecB
     */
    private function cosineSimilarity(array $vecA, array $vecB): float
    {
        $dot = 0.0;
        $normA = 0.0;
        $normB = 0.0;

        foreach ($vecA as $term => $valA) {
            $normA += $valA * $valA;
            if (isset($vecB[$term])) {
                $dot += $valA * $vecB[$term];
            }
        }

        foreach ($vecB as $valB) {
            $normB += $valB * $valB;
        }

        if ($normA <= 0.0 || $normB <= 0.0) {
            return 0.0;
        }

        return $dot / (sqrt($normA) * sqrt($normB));
    }

    /**
     * @param  list<string>  $setA
     * @param  list<string>  $setB
     */
    private function jaccardSimilarity(array $setA, array $setB): float
    {
        if ($setA === [] || $setB === []) {
            return 0.0;
        }

        $a = array_unique($setA);
        $b = array_unique($setB);
        $intersection = count(array_intersect($a, $b));
        $union = count(array_unique(array_merge($a, $b)));

        return $union > 0 ? $intersection / $union : 0.0;
    }

    /**
     * @param  list<string>  $setA
     * @param  list<string>  $setB
     */
    private function overlapCoefficient(array $setA, array $setB): float
    {
        if ($setA === [] || $setB === []) {
            return 0.0;
        }

        $intersection = count(array_intersect($setA, $setB));
        $minSize = min(count($setA), count($setB));

        return $minSize > 0 ? $intersection / $minSize : 0.0;
    }

    /**
     * @param  array<string, float>  $vector
     * @return list<string>
     */
    private function topWeightedTerms(array $vector, int $limit): array
    {
        arsort($vector);

        return array_slice(array_keys($vector), 0, $limit);
    }

    /**
     * @param  list<string>  $sharedTerms
     * @param  list<string>  $extractedTerms
     * @return list<string>
     */
    private function buildDifferentiationTips(float $score, array $sharedTerms, array $extractedTerms): array
    {
        $tips = [];

        if ($score >= 60.0 && $sharedTerms !== []) {
            $tips[] = 'Kata kunci beririsan kuat terdeteksi pada: ['.implode(', ', array_slice($sharedTerms, 0, 4)).']. Pertimbangkan mengganti arsitektur baseline atau menambahkan evaluasi komparatif multi-model.';
            $tips[] = 'Tambahkan batasan masalah kuantitatif di abstrak (misal target latensi p95, ukuran dataset spesifik, atau skenario pengujian beban nyata).';
        } elseif ($score >= 35.0) {
            $tips[] = 'Cantumkan tabel State-of-the-Art (SOTA) di Bab 2 yang membandingkan penelitianmu secara eksplisit terhadap skripsi terdahulu yang terdeteksi di bawah.';
            $tips[] = 'Pertegas kebaruan teknis (novelty) pada metodologi atau mekanisme validasi agar penguji melihat kontribusi orisinal.';
        } else {
            $tips[] = 'Topik memiliki keunikan tinggi. Pastikan ruang lingkup (scope) tetap terukur agar dapat diselesaikan dalam 1 semester.';
        }

        if (count($extractedTerms) < 5) {
            $tips[] = 'Abstrak masih cukup singkat — tambahkan detail metode, metrik evaluasi (misal F1-Score, RMSE, RPS/Latency), dan target pengguna.';
        }

        return $tips;
    }
}
