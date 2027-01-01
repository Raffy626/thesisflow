import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSearch, Lightbulb, Sparkles, Tag } from 'lucide-react';
import { SimilarityAnalysisResult } from '@/types/thesis';

interface Props {
    initialTitle?: string;
    initialAbstract?: string;
    excludeProjectId?: number;
    compact?: boolean;
}

const PRESETS = [
    {
        label: 'Uji Duplikat Tinggi (~70%)',
        title: 'Fine-Tuning Model IndoBERT untuk Analisis Sentimen Evaluasi Dosen dan Layanan Akademik',
        abstract:
            'Penelitian ini melakukan fine-tuning arsitektur transformer IndoBERT untuk mengklasifikasikan sentimen umpan balik mahasiswa terhadap evaluasi pengajaran dosen dan kepuasan layanan akademik kampus.',
    },
    {
        label: 'Uji Irisan Moderat (~42%)',
        title: 'Asisten Akademik Kampus Berbasis Hybrid Retrieval-Augmented Generation dan Reranker Cross-Encoder',
        abstract:
            'Mengembangkan chatbot panduan akademik mahasiswa menggunakan pipeline Retrieval-Augmented Generation dengan PostgreSQL pgvector yang diperkuat tahap Cross-Encoder Reranking.',
    },
    {
        label: 'Uji Topik Baru & Unik (<20%)',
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
                throw new Error('Gagal memproses analisis kemiripan.');
            }

            const data: SimilarityAnalysisResult = await response.json();
            setResult(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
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
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        TF-IDF Cosine + Bigram Jaccard Engine
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                        AI Topic Similarity & Plagiarism Copilot
                    </h3>
                    <p className="text-xs text-slate-500">
                        Mendeteksi irisan semantik judul & abstrak terhadap korpus skripsi alumni dan proposal aktif secara instan.
                    </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyPreset(preset)}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-4 space-y-3">
                <div>
                    <label className="block text-xs font-semibold text-slate-700">Rencana Judul Skripsi</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Contoh: Arsitektur Multi-Agent GraphRAG untuk Copilot Literatur..."
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    />
                </div>

                {!compact && (
                    <div>
                        <label className="block text-xs font-semibold text-slate-700">Ringkasan Abstrak & Metode</label>
                        <textarea
                            rows={3}
                            value={abstract}
                            onChange={(e) => setAbstract(e.target.value)}
                            placeholder="Jelaskan masalah, algoritma/arsitektur, dan metrik evaluasi..."
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                        />
                    </div>
                )}

                <div className="flex items-center justify-between gap-3">
                    {error ? <p className="text-xs font-medium text-rose-600">{error}</p> : <span />}
                    <button
                        type="button"
                        onClick={() => void runCheck()}
                        disabled={loading}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                        <FileSearch className="h-4 w-4" />
                        {loading ? 'Menganalisis Korpus...' : 'Analisis Kemiripan Topik'}
                    </button>
                </div>
            </div>

            {result && (
                <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                    <div
                        className={`rounded-xl border p-4 ${
                            result.risk_level === 'high'
                                ? 'border-rose-200 bg-rose-50/70'
                                : result.risk_level === 'moderate'
                                  ? 'border-amber-200 bg-amber-50/70'
                                  : 'border-emerald-200 bg-emerald-50/70'
                        }`}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                {result.risk_level === 'low' ? (
                                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                ) : (
                                    <AlertTriangle
                                        className={`h-5 w-5 ${
                                            result.risk_level === 'high' ? 'text-rose-600' : 'text-amber-600'
                                        }`}
                                    />
                                )}
                                <span className="text-sm font-bold text-slate-900">
                                    Skor Kemiripan Tertinggi: {result.highest_score.toFixed(1)}%
                                </span>
                            </div>
                            <span className="font-mono text-xs font-semibold uppercase text-slate-600">
                                Risk: {result.risk_level}
                            </span>
                        </div>

                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/80">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                    result.risk_level === 'high'
                                        ? 'bg-rose-600'
                                        : result.risk_level === 'moderate'
                                          ? 'bg-amber-500'
                                          : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.max(4, Math.min(100, result.highest_score))}%` }}
                            />
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{result.verdict}</p>
                    </div>

                    {result.extracted_terms.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                                <Tag className="h-3.5 w-3.5" /> Bobot Kata Kunci TF-IDF:
                            </span>
                            {result.extracted_terms.map((term) => (
                                <span
                                    key={term}
                                    className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700"
                                >
                                    {term}
                                </span>
                            ))}
                        </div>
                    )}

                    {result.differentiation_tips.length > 0 && (
                        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                                <Lightbulb className="h-4 w-4 text-indigo-600" />
                                Rekomendasi Pembeda Penelitian (Research Novelty):
                            </div>
                            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-indigo-950/80">
                                {result.differentiation_tips.map((tip, idx) => (
                                    <li key={idx}>{tip}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {result.matches.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                Top {result.matches.length} Dokumen Terdekat di Repositori
                            </h4>
                            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                                {result.matches.map((match) => (
                                    <div key={`${match.source_type}-${match.id}`} className="p-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-semibold text-slate-900">{match.title}</p>
                                                <p className="mt-0.5 text-[11px] text-slate-500">
                                                    {match.author_name} • {match.research_field}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-lg px-2 py-1 font-mono text-xs font-bold ${
                                                    match.score >= 60
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : match.score >= 35
                                                          ? 'bg-amber-100 text-amber-800'
                                                          : 'bg-slate-100 text-slate-700'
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
                                                        className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-800 ring-1 ring-amber-600/20 ring-inset"
                                                    >
                                                        #{t}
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
    );
}
