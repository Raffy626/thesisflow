export type UserRoleType = 'student' | 'lecturer' | 'coordinator';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRoleType;
    role_label: string;
    identifier: string | null;
    department: string;
    specialization: string | null;
    avatar_color: string;
}

export interface DiffLine {
    type: 'unchanged' | 'added' | 'removed';
    old_line: number | null;
    new_line: number | null;
    text: string;
}

export interface DiffSummary {
    added_count: number;
    removed_count: number;
    unchanged_count: number;
    lines: DiffLine[];
}

export interface RevisionData {
    id: number;
    chapter_number: number;
    version_number: number;
    document_url: string | null;
    content_text: string;
    student_notes: string | null;
    review_status: 'pending' | 'approved' | 'revision_needed';
    lecturer_feedback: string | null;
    reviewer_name: string | null;
    reviewed_at: string | null;
    created_at: string | null;
    diff_from_previous: DiffSummary | null;
}

export interface GuidanceLogData {
    id: number;
    meeting_date: string;
    meeting_date_formatted: string;
    mode: 'onsite' | 'online';
    topic_discussed: string;
    action_items: string;
    is_verified: boolean;
}

export interface DefenseScheduleData {
    id: number;
    scheduled_date: string;
    raw_date: string;
    start_time: string;
    end_time: string;
    status: 'scheduled' | 'completed';
    final_score: number | null;
    grade_letter: string | null;
    scheduler_notes: string | null;
    room: {
        code: string;
        name: string;
        campus: string;
    };
    supervisor_name: string;
    examiner_1_name: string;
    examiner_2_name: string;
}

export interface ActivityLogData {
    id: number;
    action: string;
    from_status: string | null;
    to_status: string | null;
    description: string;
    actor_name: string;
    created_at: string;
}

export interface ThesisData {
    id: number;
    title: string;
    abstract: string;
    research_field: string;
    keywords: string[];
    status:
        | 'topic_proposed'
        | 'topic_approved'
        | 'in_progress'
        | 'revision_requested'
        | 'ready_for_defense'
        | 'defense_scheduled'
        | 'completed';
    status_label: string;
    current_chapter: number;
    similarity_score: number;
    most_similar_archive_title: string | null;
    approved_at: string | null;
    ready_for_defense_at: string | null;
    student: {
        id: number;
        name: string;
        identifier: string | null;
        email: string;
    };
    supervisor: {
        id: number;
        name: string;
        identifier: string | null;
        specialization: string | null;
    } | null;
    revisions: RevisionData[];
    guidance_logs: GuidanceLogData[];
    verified_guidance_count: number;
    defense_schedule: DefenseScheduleData | null;
    activity_logs: ActivityLogData[];
}

export interface ExaminerScheduleItem {
    id: number;
    thesis_title: string;
    student_name: string;
    student_nim: string | null;
    role_in_defense: string;
    scheduled_date: string;
    start_time: string;
    end_time: string;
    room_code: string;
    room_campus: string;
    status: 'scheduled' | 'completed';
    final_score: number | null;
    grade_letter: string | null;
}

export interface LecturerSummary {
    id: number;
    name: string;
    identifier: string | null;
    specialization: string | null;
    active_count: number;
    max_supervisees: number;
}

export interface ArchivedThesisData {
    id: number;
    title: string;
    author_name: string;
    author_nim: string;
    graduation_year: number;
    research_field: string;
    abstract: string;
    keywords: string[];
}

export interface SimilarityMatch {
    id: number;
    source_type: 'archive' | 'active';
    title: string;
    author_name: string;
    year: number;
    research_field: string;
    score: number;
    shared_terms: string[];
}

export interface SimilarityAnalysisResult {
    highest_score: number;
    risk_level: 'low' | 'moderate' | 'high';
    verdict: string;
    most_similar_title: string | null;
    extracted_terms: string[];
    differentiation_tips: string[];
    matches: SimilarityMatch[];
}

export interface GlobalMetrics {
    total_projects: number;
    proposed_count: number;
    in_progress_count: number;
    ready_defense_count: number;
    scheduled_count: number;
    completed_count: number;
    high_similarity_alerts: number;
}
