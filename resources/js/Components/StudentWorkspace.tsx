import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import {
    Award,
    BookOpen,
    CalendarCheck2,
    CheckCircle2,
    Clock,
    FileUp,
    History,
    MapPin,
    Sparkles,
    UserCheck,
} from 'lucide-react';
import { ThesisData } from '@/types/thesis';
import { SimilarityScoreBadge, ThesisStatusBadge } from './StatusBadge';
import RevisionDiffViewer from './RevisionDiffViewer';
import TopicSimilarityCopilot from './TopicSimilarityCopilot';

interface Props {
    thesis: ThesisData | null;
    researchFields: string[];
}

const SAMPLE_CHAPTER_TEMPLATE = `BAB 3 METODOLOGI PENELITIAN (REVISI v2)
3.1 Arsitektur Multi-Agent Pipeline
Sistem mengorkestrasi Query Planner Agent, Hybrid Graph+Vector Retriever (Neo4j + pgvector), dan Citation Verifier Agent dengan batas iterasi maksimal 2 loop.
3.2 Dataset & Protokol Evaluasi
Pengujian menggunakan 1.200 publikasi ilmiah Computer Science dengan benchmark RAGAS (Faithfulness >= 0.90, Context Precision >= 0.85) serta pengukuran latensi p95.
3.3 Skenario Ablation Study
Membandingkan Naive Dense RAG, Hybrid BM25+Vector, dan Multi-Agent GraphRAG terhadap tingkat halusinasi sitasi.`;

export default function StudentWorkspace({ thesis, researchFields }: Props) {
    const [activeTab, setActiveTab] = useState<'revisions' | 'guidance' | 'proposal' | 'audit'>(
        thesis ? 'revisions' : 'proposal',
    );

    const proposalForm = useForm({
        title: thesis?.title ?? '',
        abstract: thesis?.abstract ?? '',
        research_field: thesis?.research_field ?? researchFields[0],
        keywords_input: thesis?.keywords?.join(', ') ?? 'GraphRAG, Multi-Agent, Hallucination',
    });

    const revisionForm = useForm({
        chapter_number: thesis?.current_chapter ?? 1,
        document_url: '',
        content_text: '',
        student_notes: '',
    });

    const guidanceForm = useForm({
        meeting_date: new Date().toISOString().slice(0, 10),
        mode: 'onsite' as 'onsite' | 'online',
        topic_discussed: '',
        action_items: '',
    });

    const submitProposal = (e: React.FormEvent) => {
        e.preventDefault();
        proposalForm.post('/thesis/propose', { preserveScroll: true });
    };

    const submitRevision = (e: React.FormEvent) => {
        e.preventDefault();
        if (!thesis) return;
        revisionForm.post(`/thesis/${thesis.id}/revisions`, {
            preserveScroll: true,
            onSuccess: () => revisionForm.reset('content_text', 'student_notes', 'document_url'),
        });
    };

    const submitGuidance = (e: React.FormEvent) => {
        e.preventDefault();
        if (!thesis) return;
        guidanceForm.post(`/thesis/${thesis.id}/guidance-logs`, {
            preserveScroll: true,
            onSuccess: () => guidanceForm.reset('topic_discussed', 'action_items'),
        });
    };

    const steps = [
        { key: 'proposed', label: '1. Proposal Topik', done: Boolean(thesis) },
        {
            key: 'approved',
            label: '2. Alokasi Pembimbing',
            done: Boolean(thesis && thesis.status !== 'topic_proposed'),
        },
        {
            key: 'chapters',
            label: `3. Bimbingan Bab (${thesis?.current_chapter ?? 1}/5)`,
            done: Boolean(
                thesis &&
                    ['ready_for_defense', 'defense_scheduled', 'completed'].includes(thesis.status),
            ),
        },
        {
            key: 'ready',
            label: '4. ACC Siap Sidang',
            done: Boolean(thesis && ['ready_for_defense', 'defense_scheduled', 'completed'].includes(thesis.status)),
        },
        {
            key: 'defense',
            label: '5. Sidang & Kelulusan',
            done: Boolean(thesis && thesis.status === 'completed'),
        },
    ];

    return (
        <div className="space-y-6">
            {/* Thesis Header Summary Card */}
            {thesis ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="max-w-3xl space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <ThesisStatusBadge status={thesis.status} label={thesis.status_label} />
                                <SimilarityScoreBadge score={thesis.similarity_score} />
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                    {thesis.research_field}
                                </span>
                            </div>
                            <h2 className="text-xl font-extrabold tracking-tight text-slate-900">{thesis.title}</h2>
                            <p className="text-xs leading-relaxed text-slate-600">{thesis.abstract}</p>
                        </div>

                        <div className="min-w-60 rounded-xl border border-slate-100 bg-slate-50 p-4">
                            <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                                Dosen Pembimbing
                            </div>
                            {thesis.supervisor ? (
                                <div className="mt-1">
                                    <div className="text-sm font-bold text-slate-900">{thesis.supervisor.name}</div>
                                    <div className="text-xs text-slate-500">{thesis.supervisor.specialization}</div>
                                </div>
                            ) : (
                                <div className="mt-1 text-xs font-medium text-amber-700">
                                    Menunggu alokasi Kaprodi
                                </div>
                            )}
                            <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-xs">
                                <span className="text-slate-500">Log Bimbingan Terverifikasi:</span>
                                <span className="font-mono font-bold text-indigo-700">
                                    {thesis.verified_guidance_count} / 4 sesi
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Lifecycle Stepper */}
                    <div className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-100 pt-5 sm:grid-cols-5">
                        {steps.map((step) => (
                            <div
                                key={step.key}
                                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                                    step.done
                                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                                        : 'border-slate-200 bg-slate-50 text-slate-500'
                                }`}
                            >
                                <CheckCircle2
                                    className={`h-4 w-4 shrink-0 ${step.done ? 'text-emerald-600' : 'text-slate-300'}`}
                                />
                                <span className="truncate">{step.label}</span>
                            </div>
                        ))}
                    </div>

                    {/* Scheduled Defense Banner if scheduled or completed */}
                    {thesis.defense_schedule && (
                        <div className="mt-5 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-cyan-50 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 uppercase">
                                        <CalendarCheck2 className="h-4 w-4" />
                                        Jadwal Sidang Skripsi Terkonfirmasi
                                    </div>
                                    <div className="text-sm font-bold text-slate-900">
                                        {thesis.defense_schedule.scheduled_date} • {thesis.defense_schedule.start_time}–
                                        {thesis.defense_schedule.end_time} WIB
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                                            <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                                            {thesis.defense_schedule.room.code} ({thesis.defense_schedule.room.campus})
                                        </span>
                                        <span>Penguji 1: {thesis.defense_schedule.examiner_1_name}</span>
                                        <span>Penguji 2: {thesis.defense_schedule.examiner_2_name}</span>
                                    </div>
                                </div>

                                {thesis.defense_schedule.grade_letter && (
                                    <div className="flex items-center gap-3 rounded-xl bg-emerald-600 px-4 py-2.5 text-white">
                                        <Award className="h-6 w-6" />
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase opacity-85">
                                                Nilai Akhir
                                            </div>
                                            <div className="font-mono text-lg font-extrabold">
                                                {thesis.defense_schedule.final_score} ({thesis.defense_schedule.grade_letter})
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ) : null}

            {/* Workspace Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                {thesis && (
                    <>
                        <button
                            type="button"
                            onClick={() => setActiveTab('revisions')}
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                                activeTab === 'revisions'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <FileUp className="h-4 w-4" />
                            Revisi Bab & LCS Diff ({thesis.revisions.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('guidance')}
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                                activeTab === 'guidance'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <BookOpen className="h-4 w-4" />
                            Logbook Bimbingan ({thesis.guidance_logs.length})
                        </button>
                    </>
                )}
                <button
                    type="button"
                    onClick={() => setActiveTab('proposal')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'proposal'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Sparkles className="h-4 w-4" />
                    Proposal & Similarity Copilot
                </button>
                {thesis && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('audit')}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                            activeTab === 'audit'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <History className="h-4 w-4" />
                        State Machine Audit ({thesis.activity_logs.length})
                    </button>
                )}
            </div>

            {/* Tab 1: Chapter Revisions & LCS Diff */}
            {activeTab === 'revisions' && thesis && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <form
                            onSubmit={submitRevision}
                            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                        >
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-slate-900">Unggah Revisi Draft Baru</h3>
                                <button
                                    type="button"
                                    onClick={() => {
                                        revisionForm.setData({
                                            ...revisionForm.data,
                                            chapter_number: 3,
                                            content_text: SAMPLE_CHAPTER_TEMPLATE,
                                            student_notes:
                                                'Revisi Bab 3 v2: menambahkan Neo4j Graph Retriever dan target metrik RAGAS >= 0.90.',
                                        });
                                    }}
                                    className="cursor-pointer rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                                >
                                    + Isi Contoh Revisi Bab 3 v2
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">Pilih Bab</label>
                                    <select
                                        value={revisionForm.data.chapter_number}
                                        onChange={(e) =>
                                            revisionForm.setData('chapter_number', Number(e.target.value))
                                        }
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-900"
                                    >
                                        {[1, 2, 3, 4, 5].map((ch) => (
                                            <option key={ch} value={ch}>
                                                Bab {ch}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">
                                        Tautan PDF / Dokumen (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={revisionForm.data.document_url}
                                        onChange={(e) => revisionForm.setData('document_url', e.target.value)}
                                        placeholder="https://docs.campus.ac.id/..."
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Isi Ringkasan / Kutipan Bab (Dianalisis oleh LCS Diff Engine)
                                </label>
                                <textarea
                                    rows={7}
                                    required
                                    value={revisionForm.data.content_text}
                                    onChange={(e) => revisionForm.setData('content_text', e.target.value)}
                                    placeholder="Tempelkan teks bab untuk dibandingkan perubahannya terhadap versi sebelumnya..."
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                                />
                                {revisionForm.errors.content_text && (
                                    <p className="mt-1 text-xs text-rose-600">{revisionForm.errors.content_text}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Catatan Perubahan untuk Dosen
                                </label>
                                <input
                                    type="text"
                                    value={revisionForm.data.student_notes}
                                    onChange={(e) => revisionForm.setData('student_notes', e.target.value)}
                                    placeholder="Jelaskan poin revisi yang telah diperbaiki..."
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={revisionForm.processing}
                                className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {revisionForm.processing ? 'Mengunggah...' : 'Kirim Revisi & Hitung LCS Diff'}
                            </button>
                        </form>
                    </div>

                    <div className="lg:col-span-7">
                        <RevisionDiffViewer revisions={thesis.revisions} canReview={false} />
                    </div>
                </div>
            )}

            {/* Tab 2: Guidance Logbook */}
            {activeTab === 'guidance' && thesis && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <form
                            onSubmit={submitGuidance}
                            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                        >
                            <h3 className="text-sm font-bold text-slate-900">Catat Sesi Bimbingan Baru</h3>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">Tanggal</label>
                                    <input
                                        type="date"
                                        required
                                        value={guidanceForm.data.meeting_date}
                                        onChange={(e) => guidanceForm.setData('meeting_date', e.target.value)}
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700">Metode</label>
                                    <select
                                        value={guidanceForm.data.mode}
                                        onChange={(e) =>
                                            guidanceForm.setData('mode', e.target.value as 'onsite' | 'online')
                                        }
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                    >
                                        <option value="onsite">Tatap Muka (Onsite)</option>
                                        <option value="online">Daring (Zoom/GMeet)</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">Topik Bahasan</label>
                                <input
                                    type="text"
                                    required
                                    value={guidanceForm.data.topic_discussed}
                                    onChange={(e) => guidanceForm.setData('topic_discussed', e.target.value)}
                                    placeholder="Contoh: Evaluasi hasil benchmark Bab 4"
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Action Items / Tindak Lanjut
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={guidanceForm.data.action_items}
                                    onChange={(e) => guidanceForm.setData('action_items', e.target.value)}
                                    placeholder="Rincian perbaikan yang disepakati..."
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={guidanceForm.processing}
                                className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                            >
                                Simpan Log Bimbingan
                            </button>
                        </form>
                    </div>

                    <div className="lg:col-span-7 space-y-3">
                        {thesis.guidance_logs.map((log) => (
                            <div
                                key={log.id}
                                className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs font-bold text-slate-700">
                                            {log.meeting_date_formatted}
                                        </span>
                                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                                            {log.mode}
                                        </span>
                                    </div>
                                    <div className="text-sm font-bold text-slate-900">{log.topic_discussed}</div>
                                    <p className="text-xs text-slate-600">{log.action_items}</p>
                                </div>
                                <span
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                        log.is_verified
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-amber-50 text-amber-700'
                                    }`}
                                >
                                    {log.is_verified ? (
                                        <>
                                            <UserCheck className="h-3.5 w-3.5" /> Verified
                                        </>
                                    ) : (
                                        <>
                                            <Clock className="h-3.5 w-3.5" /> Pending
                                        </>
                                    )}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Tab 3: Proposal & Similarity Copilot */}
            {activeTab === 'proposal' && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <form
                            onSubmit={submitProposal}
                            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                        >
                            <h3 className="text-sm font-bold text-slate-900">
                                {thesis ? 'Perbarui Metadata Proposal Skripsi' : 'Ajukan Proposal Topik Skripsi Baru'}
                            </h3>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">Bidang Peminatan</label>
                                <select
                                    value={proposalForm.data.research_field}
                                    onChange={(e) => proposalForm.setData('research_field', e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
                                >
                                    {researchFields.map((f) => (
                                        <option key={f} value={f}>
                                            {f}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">Judul Skripsi</label>
                                <input
                                    type="text"
                                    required
                                    value={proposalForm.data.title}
                                    onChange={(e) => proposalForm.setData('title', e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">Abstrak</label>
                                <textarea
                                    rows={5}
                                    required
                                    value={proposalForm.data.abstract}
                                    onChange={(e) => proposalForm.setData('abstract', e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Kata Kunci (pisahkan koma)
                                </label>
                                <input
                                    type="text"
                                    value={proposalForm.data.keywords_input}
                                    onChange={(e) => proposalForm.setData('keywords_input', e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={proposalForm.processing}
                                className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                            >
                                Simpan Proposal & Hitung Skor Kemiripan
                            </button>
                        </form>
                    </div>

                    <div className="lg:col-span-7">
                        <TopicSimilarityCopilot
                            initialTitle={thesis?.title}
                            initialAbstract={thesis?.abstract}
                            excludeProjectId={thesis?.id}
                        />
                    </div>
                </div>
            )}

            {/* Tab 4: State Machine Audit Log */}
            {activeTab === 'audit' && thesis && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h3 className="text-sm font-bold text-slate-900">Immutable State Machine Audit Trail</h3>
                    <div className="mt-4 divide-y divide-slate-100">
                        {thesis.activity_logs.map((act) => (
                            <div key={act.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                                <div>
                                    <p className="font-semibold text-slate-900">{act.description}</p>
                                    <p className="mt-0.5 text-slate-500">
                                        Oleh <span className="font-medium text-slate-700">{act.actor_name}</span>
                                        {act.from_status && act.to_status && (
                                            <span className="ml-2 font-mono text-[11px] text-indigo-600">
                                                [{act.from_status} → {act.to_status}]
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <span className="shrink-0 text-slate-400">{act.created_at}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
