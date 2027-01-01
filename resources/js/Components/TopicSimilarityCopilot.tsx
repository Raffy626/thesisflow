import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { SimilarityAnalysisResult } from '@/types/thesis';

interface Props {
    initialTitle?: string;
    initialAbstract?: string;
    excludeProjectId?: number;
    compact?: boolean;
}

const PRESETS = [
    {
        label: 'Contoh Kemiripan Tinggi',
        title: 'Fine-Tuning Model IndoBERT untuk Analisis Sentimen Evaluasi Dosen dan Layanan Akademik',
        abstract:
            'Penelitian ini melakukan fine-tuning arsitektur transformer IndoBERT untuk mengklasifikasikan sentimen umpan balik mahasiswa terhadap evaluasi pengajaran dosen dan kepuasan layanan akademik kampus.',
    },
    {
        label: 'Contoh Irisan Moderat',
        title: 'Asisten Akademik Kampus Berbasis Hybrid Retrieval-Augmented Generation dan Reranker Cross-Encoder',
        abstract:
            'Mengembangkan chatbot panduan akademik mahasiswa menggunakan pipeline Retrieval-Augmented Generation dengan PostgreSQL pgvector yang diperkuat tahap Cross-Encoder Reranking.',
    },
    {
        label: 'Contoh Topik Baru',
        title: 'Observabilitas Latensi Mikroservis Tanpa Instrumentasi Kode Menggunakan Kernel eBPF pada Cluster Kampus',
        abstract:
            'Merancang agen telemetri tingkat kernel Linux berbasis Extended Berkeley Packet Filter (eBPF) untuk melacak distributed tracing HTTP/gRPC dengan overhead CPU di bawah 2%.',
    },
];

export default function TopicSimilarityCopilot({
    initialTitle = '',
    initialAbstract = '',
    excludeProjectId,
    compact = false,
}: Props) {
    const [title, setTitle] = useState(initialTitle || PRESETS[0].title);
    const [abstract, setAbstract] = useState(initialAbstract || PRESETS[0].abstract);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<SimilarityAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const runCheck = async (customTitle?: string, customAbstract?: string) => {
        const targetTitle = (customTitle ?? title).trim();
        const targetAbstract = (customAbstract ?? abstract).trim();

        if (targetTitle.length < 8) {
            setError('Masukkan judul minimal 8 karakter untuk dianalisis.');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await fetch('/api/similarity-check', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    title: targetTitle,
                    abstract: targetAbstract,
                    exclude_project_id: excludeProjectId ?? null,
                }),
            });

            if (!response.ok) {
                throw new Error('Gagal memproses pemeriksaan korpus.');
            }

            const data: SimilarityAnalysisResult = await response.json();
            setResult(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Terjadi kendala jaringan.');
        } finally {
            setLoading(false);
        }
    };

    const applyPreset = (preset: (typeof PRESETS)[number]) => {
        setTitle(preset.title);
        setAbstract(preset.abstract);
        void runCheck(preset.title, preset.abstract);
    };

    return (
        <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
            <div className="border-b border-[#D5DCE3] border-t-3 border-t-[#E27F2D] px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <div className="font-mono text-[10px] font-semibold tracking-wider text-[#005596] uppercase">
                            INDEKS KORPUS SKRIPSI • TF-IDF &amp; BIGRAM JACCARD
                        </div>
                        <h3 className="mt-0.5 font-serif text-lg font-bold text-[#0B2545]">
                            Verifikasi Kemiripan Topik &amp; Abstrak
                        </h3>
                        <p className="mt-0.5 text-xs text-[#525D6A]">
                            Memeriksa irisan topik terhadap repositori skripsi alumni dan proposal mahasiswa aktif.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        {PRESETS.map((preset) => (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className="cursor-pointer rounded-[4px] border border-[#C5CED8] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#181916] transition hover:border-[#005596] hover:text-[#005596]"
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="space-y-3.5 p-5">
                <div>
                    <label className="block text-xs font-semibold text-[#181916]">Judul Usulan Skripsi</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Masukkan usulan judul skripsi..."
                        className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs text-[#181916] focus:border-[#005596] focus:outline-none"
                    />
                </div>

                {!compact && (
                    <div>
                        <label className="block text-xs font-semibold text-[#181916]">
                            Abstrak &amp; Ruang Lingkup Metodologi
                        </label>
                        <textarea
                            rows={3}
                            value={abstract}
                            onChange={(e) => setAbstract(e.target.value)}
                            placeholder="Uraikan masalah penelitian, metode/algoritma, dan metrik evaluasi..."
                            className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs leading-relaxed text-[#181916] focus:border-[#005596] focus:outline-none"
                        />
                    </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                    {error ? <p className="text-xs font-medium text-[#991B1B]">{error}</p> : <span />}
                    <button
                        type="button"
                        onClick={() => void runCheck()}
                        disabled={loading}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] bg-[#005596] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0B2545] disabled:opacity-50"
                    >
                        <Search className="h-3.5 w-3.5" />
                        {loading ? 'Memeriksa Korpus...' : 'Periksa Kemiripan'}
                    </button>
                </div>

                {result && (
                    <div className="mt-4 space-y-4 border-t border-[#E5E9EE] pt-4">
                        <div
                            className={`rounded-[5px] border border-l-4 p-3.5 ${
                                result.risk_level === 'high'
                                    ? 'border-[#C93B2B]/30 border-l-[#C93B2B] bg-[#FDF6F5]'
                                    : result.risk_level === 'moderate'
                                      ? 'border-[#E27F2D]/35 border-l-[#E27F2D] bg-[#FFF9F3]'
                                      : 'border-[#1F7A4C]/30 border-l-[#1F7A4C] bg-[#F4FAF6]'
                            }`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    {result.risk_level === 'low' ? (
                                        <CheckCircle2 className="h-4 w-4 text-[#1F7A4C]" />
                                    ) : (
                                        <AlertTriangle
                                            className={`h-4 w-4 ${
                                                result.risk_level === 'high' ? 'text-[#C93B2B]' : 'text-[#E27F2D]'
                                            }`}
                                        />
                                    )}
                                    <span className="text-xs font-bold text-[#181916]">
                                        Indeks Kemiripan Tertinggi:{' '}
                                        <span className="font-mono">{result.highest_score.toFixed(1)}%</span>
                                    </span>
                                </div>
                                <span className="font-mono text-[11px] font-semibold uppercase text-[#525D6A]">
                                    Kategori: {result.risk_level}
                                </span>
                            </div>

                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[2px] bg-[#E5E9EE]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        result.risk_level === 'high'
                                            ? 'bg-[#C93B2B]'
                                            : result.risk_level === 'moderate'
                                              ? 'bg-[#E27F2D]'
                                              : 'bg-[#1F7A4C]'
                                    }`}
                                    style={{ width: `${Math.max(3, Math.min(100, result.highest_score))}%` }}
                                />
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-[#181916]">{result.verdict}</p>
                        </div>

                        {result.extracted_terms.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-[#525D6A]">Term Berbobot TF-IDF:</span>
                                {result.extracted_terms.map((term) => (
                                    <span
                                        key={term}
                                        className="rounded-[3px] border border-[#D5DCE3] bg-[#F4F6F8] px-1.5 py-0.5 font-mono text-[11px] text-[#181916]"
                                    >
                                        {term}
                                    </span>
                                ))}
                            </div>
                        )}

                        {result.differentiation_tips.length > 0 && (
                            <div className="rounded-[5px] border border-[#D5DCE3] bg-[#F8FAFC] p-3.5">
                                <div className="text-xs font-bold text-[#0B2545]">Catatan Evaluasi Akademik:</div>
                                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#525D6A]">
                                    {result.differentiation_tips.map((tip, idx) => (
                                        <li key={idx}>{tip}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {result.matches.length > 0 && (
                            <div>
                                <div className="mb-2 font-mono text-[11px] font-semibold tracking-wider text-[#525D6A] uppercase">
                                    Dokumen Terdekat pada Repositori ({result.matches.length})
                                </div>
                                <div className="divide-y divide-[#E5E9EE] rounded-[5px] border border-[#D5DCE3]">
                                    {result.matches.map((match) => (
                                        <div key={`${match.source_type}-${match.id}`} className="p-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="font-serif text-xs font-bold text-[#0B2545]">
                                                        {match.title}
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] text-[#525D6A]">
                                                        {match.author_name} • {match.research_field}
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-[4px] border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                                                        match.score >= 60
                                                            ? 'border-[#C93B2B]/35 bg-[#FDF3F2] text-[#991B1B]'
                                                            : match.score >= 35
                                                              ? 'border-[#E27F2D]/40 bg-[#FFF8F1] text-[#9A4D0C]'
                                                              : 'border-[#D5DCE3] bg-[#F4F6F8] text-[#181916]'
                                                    }`}
                                                >
                                                    {match.score.toFixed(1)}%
                                                </span>
                                            </div>
                                            {match.shared_terms.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1">
                                                    {match.shared_terms.map((t) => (
                                                        <span
                                                            key={t}
                                                            className="rounded-[3px] bg-[#ECEFF3] px-1.5 py-0.5 font-mono text-[10px] text-[#525D6A]"
                                                        >
                                                            {t}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
