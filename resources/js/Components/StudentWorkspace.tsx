import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Calendar, Check, Clock, MapPin } from 'lucide-react';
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
        { num: '01', label: 'Pengajuan Topik', done: Boolean(thesis) },
        {
            num: '02',
            label: 'Penetapan Pembimbing',
            done: Boolean(thesis && thesis.status !== 'topic_proposed'),
        },
        {
            num: '03',
            label: `Penyusunan Bab (${thesis?.current_chapter ?? 1}/5)`,
            done: Boolean(
                thesis && ['ready_for_defense', 'defense_scheduled', 'completed'].includes(thesis.status),
            ),
        },
        {
            num: '04',
            label: 'Persetujuan Sidang',
            done: Boolean(
                thesis && ['ready_for_defense', 'defense_scheduled', 'completed'].includes(thesis.status),
            ),
        },
        {
            num: '05',
            label: 'Sidang & Kelulusan',
            done: Boolean(thesis && thesis.status === 'completed'),
        },
    ];

    return (
        <div className="space-y-6">
            {/* Formal Thesis Dossier Card */}
            {thesis ? (
                <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                    <div className="border-b border-[#E5E9EE] border-t-3 border-t-[#005596] p-5 sm:p-6">
                        <div className="grid gap-6 lg:grid-cols-12">
                            <div className="space-y-2.5 lg:col-span-8">
                                <div className="flex flex-wrap items-center gap-2">
                                    <ThesisStatusBadge status={thesis.status} label={thesis.status_label} />
                                    <SimilarityScoreBadge score={thesis.similarity_score} />
                                    <span className="rounded-[4px] border border-[#D5DCE3] bg-[#F4F6F8] px-2 py-0.5 text-[11px] font-medium text-[#525D6A]">
                                        {thesis.research_field}
                                    </span>
                                </div>

                                <h1 className="font-serif text-xl leading-snug font-bold text-[#0B2545] sm:text-2xl">
                                    {thesis.title}
                                </h1>

                                <p className="text-xs leading-relaxed text-[#525D6A]">{thesis.abstract}</p>
                            </div>

                            <div className="rounded-[5px] border border-[#D5DCE3] bg-[#F8FAFC] p-4 lg:col-span-4">
                                <div className="font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                                    Dosen Pembimbing
                                </div>
                                {thesis.supervisor ? (
                                    <div className="mt-1">
                                        <div className="text-sm font-bold text-[#0B2545]">{thesis.supervisor.name}</div>
                                        <div className="text-xs text-[#525D6A]">
                                            {thesis.supervisor.specialization}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-1 text-xs font-medium text-[#9A4D0C]">
                                        Menunggu penetapan oleh Koordinator Skripsi
                                    </div>
                                )}

                                <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#E5E9EE] pt-3 text-xs">
                                    <div>
                                        <div className="text-[11px] text-[#525D6A]">Tahap Naskah</div>
                                        <div className="font-mono font-bold text-[#181916]">
                                            Bab {thesis.current_chapter} / 5
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-[11px] text-[#525D6A]">Bimbingan Sah</div>
                                        <div className="font-mono font-bold text-[#005596]">
                                            {thesis.verified_guidance_count} Sesi
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Architectural Horizontal Stage Ledger */}
                    <div className="grid grid-cols-2 divide-x divide-y divide-[#E5E9EE] bg-[#FAFBFD] sm:grid-cols-5 sm:divide-y-0">
                        {steps.map((step) => (
                            <div
                                key={step.num}
                                className={`flex items-center justify-between px-4 py-2.5 text-xs ${
                                    step.done ? 'bg-white text-[#0B2545]' : 'text-[#7A8694]'
                                }`}
                            >
                                <div>
                                    <span className="block font-mono text-[10px] font-semibold text-[#E27F2D]">
                                        TAHAP {step.num}
                                    </span>
                                    <span className="font-semibold">{step.label}</span>
                                </div>
                                {step.done && <Check className="h-4 w-4 shrink-0 text-[#1F7A4C]" />}
                            </div>
                        ))}
                    </div>

                    {/* Scheduled Defense Notice */}
                    {thesis.defense_schedule && (
                        <div className="border-t border-[#D5DCE3] border-l-4 border-l-[#E27F2D] bg-[#FFFDF9] px-5 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <div className="font-mono text-[11px] font-semibold tracking-wider text-[#9A4D0C] uppercase">
                                        Jadwal Sidang Skripsi Terdaftar
                                    </div>
                                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#181916]">
                                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0B2545]">
                                            <Calendar className="h-3.5 w-3.5 text-[#005596]" />
                                            {thesis.defense_schedule.scheduled_date} ({thesis.defense_schedule.start_time}
                                            –{thesis.defense_schedule.end_time} WIB)
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-semibold">
                                            <MapPin className="h-3.5 w-3.5 text-[#E27F2D]" />
                                            {thesis.defense_schedule.room.code} — {thesis.defense_schedule.room.campus}
                                        </span>
                                    </div>
                                    <div className="text-xs text-[#525D6A]">
                                        Dewan Penguji: <strong>{thesis.defense_schedule.examiner_1_name}</strong> &amp;{' '}
                                        <strong>{thesis.defense_schedule.examiner_2_name}</strong>
                                    </div>
                                </div>

                                {thesis.defense_schedule.grade_letter && (
                                    <div className="rounded-[5px] border border-[#1F7A4C]/30 bg-[#F1F9F4] px-4 py-2 text-right">
                                        <div className="font-mono text-[10px] font-semibold text-[#165B37] uppercase">
                                            Nilai Sidang
                                        </div>
                                        <div className="font-mono text-lg font-bold text-[#165B37]">
                                            {thesis.defense_schedule.final_score} / {thesis.defense_schedule.grade_letter}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ) : null}

            {/* Clean Underline Tab Navigation */}
            <div className="flex flex-wrap gap-6 border-b border-[#D5DCE3] text-xs font-semibold">
                {thesis && (
                    <>
                        <button
                            type="button"
                            onClick={() => setActiveTab('revisions')}
                            className={`cursor-pointer border-b-2 pb-2.5 transition ${
                                activeTab === 'revisions'
                                    ? 'border-[#E27F2D] text-[#0B2545]'
                                    : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                            }`}
                        >
                            Naskah Bab &amp; Perbandingan Revisi ({thesis.revisions.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('guidance')}
                            className={`cursor-pointer border-b-2 pb-2.5 transition ${
                                activeTab === 'guidance'
                                    ? 'border-[#E27F2D] text-[#0B2545]'
                                    : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                            }`}
                        >
                            Buku Konsultasi Bimbingan ({thesis.guidance_logs.length})
                        </button>
                    </>
                )}
                <button
                    type="button"
                    onClick={() => setActiveTab('proposal')}
                    className={`cursor-pointer border-b-2 pb-2.5 transition ${
                        activeTab === 'proposal'
                            ? 'border-[#E27F2D] text-[#0B2545]'
                            : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                    }`}
                >
                    Proposal &amp; Pemeriksaan Kemiripan
                </button>
                {thesis && (
                    <button
                        type="button"
                        onClick={() => setActiveTab('audit')}
                        className={`cursor-pointer border-b-2 pb-2.5 transition ${
                            activeTab === 'audit'
                                ? 'border-[#E27F2D] text-[#0B2545]'
                                : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                        }`}
                    >
                        Riwayat Status ({thesis.activity_logs.length})
                    </button>
                )}
            </div>

            {/* Tab 1: Revisions */}
            {activeTab === 'revisions' && thesis && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <form
                            onSubmit={submitRevision}
                            className="space-y-4 rounded-[6px] border border-[#D5DCE3] bg-white p-5"
                        >
                            <div className="flex items-center justify-between border-b border-[#ECEFF3] pb-3">
                                <h3 className="font-serif text-base font-bold text-[#0B2545]">
                                    Unggah Revisi Naskah
                                </h3>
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
                                    className="cursor-pointer rounded-[4px] border border-[#005596]/30 bg-[#F0F7FC] px-2.5 py-1 text-[11px] font-semibold text-[#005596] hover:bg-[#E1F0FA]"
                                >
                                    Isi Contoh Bab 3 v2
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-[#181916]">Nomor Bab</label>
                                    <select
                                        value={revisionForm.data.chapter_number}
                                        onChange={(e) =>
                                            revisionForm.setData('chapter_number', Number(e.target.value))
                                        }
                                        className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs font-medium"
                                    >
                                        {[1, 2, 3, 4, 5].map((ch) => (
                                            <option key={ch} value={ch}>
                                                Bab {ch}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#181916]">
                                        Tautan Berkas PDF (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={revisionForm.data.document_url}
                                        onChange={(e) => revisionForm.setData('document_url', e.target.value)}
                                        placeholder="https://docs.campus.ac.id/..."
                                        className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">
                                    Kutipan / Ringkasan Bab (untuk perbandingan LCS Diff)
                                </label>
                                <textarea
                                    rows={7}
                                    required
                                    value={revisionForm.data.content_text}
                                    onChange={(e) => revisionForm.setData('content_text', e.target.value)}
                                    placeholder="Masukkan isi teks bab yang diperbarui..."
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 font-mono text-xs"
                                />
                                {revisionForm.errors.content_text && (
                                    <p className="mt-1 text-xs text-[#991B1B]">{revisionForm.errors.content_text}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">
                                    Catatan Perubahan bagi Pembimbing
                                </label>
                                <input
                                    type="text"
                                    value={revisionForm.data.student_notes}
                                    onChange={(e) => revisionForm.setData('student_notes', e.target.value)}
                                    placeholder="Ringkasan poin yang telah direvisi..."
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={revisionForm.processing}
                                className="w-full cursor-pointer rounded-[5px] bg-[#005596] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0B2545] disabled:opacity-50"
                            >
                                {revisionForm.processing ? 'Menyimpan...' : 'Kirim Naskah Revisi'}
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
                            className="space-y-4 rounded-[6px] border border-[#D5DCE3] bg-white p-5"
                        >
                            <h3 className="border-b border-[#ECEFF3] pb-3 font-serif text-base font-bold text-[#0B2545]">
                                Catat Sesi Konsultasi Baru
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-[#181916]">Tanggal</label>
                                    <input
                                        type="date"
                                        required
                                        value={guidanceForm.data.meeting_date}
                                        onChange={(e) => guidanceForm.setData('meeting_date', e.target.value)}
                                        className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#181916]">Pelaksanaan</label>
                                    <select
                                        value={guidanceForm.data.mode}
                                        onChange={(e) =>
                                            guidanceForm.setData('mode', e.target.value as 'onsite' | 'online')
                                        }
                                        className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs"
                                    >
                                        <option value="onsite">Tatap Muka (Kampus)</option>
                                        <option value="online">Daring (MS Teams / Zoom)</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">Pokok Bahasan</label>
                                <input
                                    type="text"
                                    required
                                    value={guidanceForm.data.topic_discussed}
                                    onChange={(e) => guidanceForm.setData('topic_discussed', e.target.value)}
                                    placeholder="Contoh: Evaluasi hasil eksperimen Bab 4"
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">
                                    Arahan &amp; Tindak Lanjut
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={guidanceForm.data.action_items}
                                    onChange={(e) => guidanceForm.setData('action_items', e.target.value)}
                                    placeholder="Catatan perbaikan yang harus diselesaikan..."
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={guidanceForm.processing}
                                className="w-full cursor-pointer rounded-[5px] bg-[#005596] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2545]"
                            >
                                Simpan Catatan Bimbingan
                            </button>
                        </form>
                    </div>

                    <div className="lg:col-span-7">
                        <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[#D5DCE3] bg-[#F8FAFC] font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                                    <tr>
                                        <th className="px-4 py-2.5">Tanggal</th>
                                        <th className="px-4 py-2.5">Bahasan &amp; Tindak Lanjut</th>
                                        <th className="px-4 py-2.5 text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ECEFF3]">
                                    {thesis.guidance_logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="px-4 py-3 align-top whitespace-nowrap">
                                                <div className="font-mono font-semibold text-[#181916]">
                                                    {log.meeting_date_formatted}
                                                </div>
                                                <div className="mt-0.5 font-mono text-[10px] text-[#525D6A] uppercase">
                                                    {log.mode}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 align-top">
                                                <div className="font-semibold text-[#0B2545]">{log.topic_discussed}</div>
                                                <p className="mt-0.5 text-[#525D6A]">{log.action_items}</p>
                                            </td>
                                            <td className="px-4 py-3 text-right align-top whitespace-nowrap">
                                                {log.is_verified ? (
                                                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#1F7A4C]/35 bg-[#F1F9F4] px-2 py-0.5 text-[11px] font-semibold text-[#165B37]">
                                                        <Check className="h-3 w-3" /> Terverifikasi
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#E27F2D]/40 bg-[#FFF8F1] px-2 py-0.5 text-[11px] font-semibold text-[#9A4D0C]">
                                                        <Clock className="h-3 w-3" /> Menunggu
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 3: Proposal */}
            {activeTab === 'proposal' && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <form
                            onSubmit={submitProposal}
                            className="space-y-4 rounded-[6px] border border-[#D5DCE3] bg-white p-5"
                        >
                            <h3 className="border-b border-[#ECEFF3] pb-3 font-serif text-base font-bold text-[#0B2545]">
                                {thesis ? 'Pembaruan Proposal Skripsi' : 'Pengajuan Proposal Baru'}
                            </h3>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">Peminatan Riset</label>
                                <select
                                    value={proposalForm.data.research_field}
                                    onChange={(e) => proposalForm.setData('research_field', e.target.value)}
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs font-medium"
                                >
                                    {researchFields.map((f) => (
                                        <option key={f} value={f}>
                                            {f}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">Judul Skripsi</label>
                                <input
                                    type="text"
                                    required
                                    value={proposalForm.data.title}
                                    onChange={(e) => proposalForm.setData('title', e.target.value)}
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">Abstrak</label>
                                <textarea
                                    rows={5}
                                    required
                                    value={proposalForm.data.abstract}
                                    onChange={(e) => proposalForm.setData('abstract', e.target.value)}
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs leading-relaxed"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181916]">
                                    Kata Kunci (dipisahkan koma)
                                </label>
                                <input
                                    type="text"
                                    value={proposalForm.data.keywords_input}
                                    onChange={(e) => proposalForm.setData('keywords_input', e.target.value)}
                                    className="mt-1 w-full rounded-[5px] border border-[#C5CED8] px-3 py-2 text-xs"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={proposalForm.processing}
                                className="w-full cursor-pointer rounded-[5px] bg-[#005596] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2545]"
                            >
                                Simpan Proposal &amp; Perbarui Skor Kemiripan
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

            {/* Tab 4: Audit Log */}
            {activeTab === 'audit' && thesis && (
                <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                    <div className="border-b border-[#D5DCE3] bg-[#F8FAFC] px-5 py-3">
                        <h3 className="font-serif text-sm font-bold text-[#0B2545]">
                            Log Transisi Status Skripsi (Audit Trail)
                        </h3>
                    </div>
                    <div className="divide-y divide-[#ECEFF3] px-5">
                        {thesis.activity_logs.map((act) => (
                            <div key={act.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                                <div>
                                    <p className="font-semibold text-[#181916]">{act.description}</p>
                                    <p className="mt-0.5 text-[#525D6A]">
                                        Pelaksana: <span className="font-medium text-[#181916]">{act.actor_name}</span>
                                        {act.from_status && act.to_status && (
                                            <span className="ml-2 font-mono text-[11px] text-[#005596]">
                                                [{act.from_status} → {act.to_status}]
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <span className="shrink-0 font-mono text-[11px] text-[#525D6A]">{act.created_at}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
