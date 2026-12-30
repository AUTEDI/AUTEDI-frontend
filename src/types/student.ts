export type Student = {
  id: string
  name: string
  grade: string
  className: string
  gradeId: number | null
  classId: number | null
  studentPhone: string
  guardianPhone: string
}

export type StudentDraft = { name: string; gradeId: string; classId: string; studentPhone: string; guardianPhone: string }

export type StudentCreateRequest = {
  name: string
  gradeId: number
  classId?: number
  studentPhone?: string
  guardianPhone?: string
  confirmDuplicate: boolean
}

export type StudentSearchParams = {
  keyword?: string
  grade?: string
  className?: string
  unassigned?: boolean
  page: number
  size: number
}

export type StudentList = {
  items: Student[]
  total: number
  page: number
  size: number
  totalPages: number
  hasNext: boolean
}

export type DuplicateStudentCandidate = Pick<Student, 'id' | 'name' | 'grade' | 'className'>

export type StudentUpdateRequest = { gradeId?: number; classId?: number | null; studentPhone?: string; guardianPhone?: string }
export type StudentMemo = { id: string; content: string; authorName: string; createdAt: string; canDelete: boolean }
export type StudentPage<T> = { items: T[]; total: number; page: number; size: number; totalPages: number; hasNext: boolean }
export type StudentWorksheet = {
  id: string; title: string; saveStatus: 'UNSAVED' | 'TEMP_SAVED' | 'COMPLETED'
  savedAt: string; teacherId: string; teacherName: string; canView: boolean; canResume: boolean
}
export type StudentWorksheetSearch = { keyword?: string; from?: string; to?: string; page: number; size: number }
export type GrowthArea = 'GRAMMAR_SPELLING' | 'GRAMMAR_MECHANICS' | 'VOCABULARY_EXPRESSION' | 'SENTENCE_STRUCTURE' | 'CONTENT_SUMMARY'
export type GrowthPeriod = '1M' | '3M' | '6M' | 'ALL'
export type GrowthDataStatus = 'EMPTY' | 'INSUFFICIENT_DATA' | 'AVAILABLE'
export type GrowthFeedback = { originalText: string; content: string }
export type GrowthAreaPoint = {
  area: GrowthArea; analysisStatus: 'ANALYZED' | 'PARTIAL' | 'TEACHER_ONLY' | 'NOT_ANALYZED'
  errorCount: number | null; errorsPer100Words: number | null; representativeFeedback: GrowthFeedback[]
}
export type GrowthPoint = {
  worksheetId: number; title: string; completedAt: string
  aggregationStatus: 'AVAILABLE' | 'UNREADABLE_SNAPSHOT'; areas: GrowthAreaPoint[]
}
export type GrowthReport = {
  dataStatus: GrowthDataStatus; minimumPointCount: number; comparablePointCount: number
  from: string; to: string; points: GrowthPoint[]
  series: { area: GrowthArea; dataStatus: GrowthDataStatus; comparablePointCount: number }[]
}

export type MonthlyGrowthParams = { months: 2 | 3 | 6 } | { baseMonth: string; compareMonth: string }

export type GrowthMonth = {
  month: string
  isPartialMonth: boolean
  completedWorksheetCount: number
  areas: { area: GrowthArea; errorsPer100Sentences: number | null }[]
}

export type MonthlyGrowthReport = {
  months: GrowthMonth[]
  comparison: {
    area: GrowthArea
    baseRate: number | null
    compareRate: number | null
    changePercent: number | null
    status: 'AVAILABLE' | 'NO_DATA' | 'ZERO_BASE'
  }[]
}
