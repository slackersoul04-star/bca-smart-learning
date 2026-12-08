export type TabId = 'home' | 'progress' | 'admin' | 'profile';

export type HomeOverlayView =
  | { type: 'none' }
  | { type: 'subjects' }
  | { type: 'question-book' }
  | {
      type: 'practice-tests';
      subjectId?: string;
      unitId?: string;
      initialMode?: QuizCategoryType;
    }
  | { type: 'practice' }
  | { type: 'quick-quiz'; initialSubjectCode?: string }
  | {
      type: 'math-solver';
      subjectId?: string;
      initialQuery?: string;
      initialTab?: string;
    }
  | {
      type: 'python-lab';
      initialCode?: string;
      initialStdin?: string;
      initialTitle?: string;
    }
  | { type: 'saved' };

export type ThemeMode = 'light' | 'dark' | 'system';

export type ReaderFontSize = 'small' | 'medium' | 'large';

export interface Subject {
  id: string;
  semester_id?: number | null;
  code: string;
  title: string;
  credit_hours: number;
  has_practical: boolean;
  description?: string | null;
  semester?: number | string | null;
}

export interface Unit {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
  description?: string | null;
  summary?: string | null;
}

export interface Topic {
  id: string;
  unit_id: string;
  title: string;
  order_index: number;
  learning_objectives?: string[] | null;
}

export type ContentVersionStatus =
  | 'draft'
  | 'under_review'
  | 'approved'
  | 'revision_required'
  | 'published';

export interface ContentVersion {
  id: string;
  topic_id: string;
  version_number: number;
  body_markdown: string;
  status: ContentVersionStatus | string;
  author_id?: string | null;
  reviewer_id?: string | null;
  review_notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  published_at?: string | null;
}

export interface UserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  created_at: string;
}

export interface UserTopicProgressRow {
  id?: string;
  user_id: string;
  topic_id: string;
  completed_at: string | null;
}

export interface UserBookmarkRow {
  id?: string;
  user_id: string;
  topic_id: string;
  created_at?: string;
}

export type QuestionOptionKey = 'A' | 'B' | 'C' | 'D';

export type QuestionType =
  | 'MCQ'
  | 'Short Answer'
  | 'Long Answer'
  | 'Numerical'
  | 'Practical';

export type ExamMode = 'topic' | 'unit' | 'subject' | 'mock';

export type DifficultyFilter = 'All' | 'Easy' | 'Medium' | 'Difficult';

export interface TopicQuestion {
  id: string;
  subject_id: string;
  unit_id: string | null;
  topic_id: string | null;
  question_text: string;
  option_a: string | null;
  option_b: string | null;
  option_c: string | null;
  option_d: string | null;
  correct_option: QuestionOptionKey | null;
  explanation?: string | null;
  difficulty?: string | null;
  marks?: number | null;
  question_type?: QuestionType | string | null;
  model_answer?: string | null;
  created_at?: string | null;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  exam_mode: string;
  subject_id?: string | null;
  unit_id?: string | null;
  score: number;
  total_marks: number;
  time_taken_seconds: number;
  created_at: string;
}

export interface StudyFile {
  id: string;
  subject_id: string;
  unit_id: string | null;
  title: string;
  file_url: string;
  file_type: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface ContinueLearningRecord {
  subject: Subject;
  unit: Unit;
  topic?: Topic;
  completed?: boolean;
  visitedAt: string;
}

export interface OfflineNoteRecord {
  topicId: string;
  subject: Subject;
  unit: Unit;
  topic: Topic;
  bodyMarkdown: string;
  savedAt: string;
}

export interface HighlightedDefinition {
  id: string;
  topicId: string;
  subject: Subject;
  unit: Unit;
  topic: Topic;
  text: string;
  createdAt: string;
}

export interface StudyTarget {
  id: string;
  title: string;
  subjectCode?: string;
  completed: boolean;
  createdAt: string;
}

export interface StudyTimeData {
  secondsBySubject: Record<string, number>;
  secondsByDate: Record<string, number>;
}

export interface StudentSettings {
  displayName: string;
  dailyGoal: number;
  theme: ThemeMode;
  reminderEnabled: boolean;
  reminderTime: string;
  examDate: string;
  examReminderEnabled: boolean;
  examReminderDaysBefore: number;
}

export type FlashcardReviewStatus = 'got_it' | 'need_review';

export interface SupabaseQueryError {
  message: string;
  code?: string;
  hint?: string | null;
}

export type TopicMasteryStatus =
  | 'not_started'
  | 'in_progress'
  | 'studied'
  | 'mastered';

export type ContentReportIssueType =
  | 'Typo / Formatting'
  | 'Incorrect Information'
  | 'Missing Example / Explanation'
  | 'Out of Syllabus'
  | 'Other';

export interface ContentReportInput {
  topic_id: string;
  issue_type: ContentReportIssueType;
  description: string;
}

export interface ContentReview {
  id: string;
  content_version_id: string;
  reviewer_id: string | null;
  decision: string;
  comment: string | null;
  created_at: string;
}

export type ContentReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ContentReport {
  id: string;
  topic_id: string;
  user_id?: string | null;
  issue_type: string;
  description: string;
  status: ContentReportStatus | string;
  created_at: string;
}

export type AuditActionType =
  | 'publish_note'
  | 'request_revision'
  | 'resolve_report'
  | 'role_change';

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  action: AuditActionType | string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface QuestionBookEntry {
  id: string;
  subject_id: string;
  unit_id: string | null;
  question: string;
  answer: string;
  marks?: number | null;
  importance?: string | null;
  created_at?: string | null;
}

export type QuizCategoryType = 'unit_mcq' | 'unit_test' | 'mock_test';

export interface QuizItem {
  id: string;
  subject_id: string;
  unit_id: string | null;
  quiz_type: QuizCategoryType;
  question_text: string;
  option_a: string | null;
  option_b: string | null;
  option_c: string | null;
  option_d: string | null;
  correct_option: QuestionOptionKey | null;
  explanation?: string | null;
  model_answer?: string | null;
  marks: number;
  created_at?: string | null;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  subject_code: string | null;
  material_type: string | null;
  target_route: string | null;
  created_at: string;
}




