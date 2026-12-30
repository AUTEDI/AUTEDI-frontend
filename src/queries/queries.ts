import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query'
import { getAcademySettings } from '../apis/academy'
import { validateInvitation } from '../apis/invitations'
import { getSavedReview } from '../apis/review'
import { getStudentInsights } from '../apis/studentInsights'
import { getStudentGrowthReport, getStudentMonthlyGrowthReport, getStudentMemos, getStudentWorksheets } from '../apis/studentReports'
import { getStudent, getStudents } from '../apis/students'
import { getTeacher, getTeachers, getTeacherWorksheets } from '../apis/teachers'
import { getMyProfile } from '../apis/users'
import { getAllRecentWorksheets, getRecentWorksheets } from '../apis/worksheets'
import { useAuthStore } from '../stores/useAuthStore'
import type { GrowthPeriod, MonthlyGrowthParams, StudentSearchParams, StudentWorksheetSearch } from '../types/student'
import type { TeacherSearch } from '../types/teacher'

export type TeacherWorksheetSearch = { keyword?: string; month?: string; page: number; size: number }

/**
 * 모든 서버 조회의 캐시 키. 앞부분이 같은 키는 한꺼번에 무효화할 수 있다.
 * 예) queryKeys.students → 학생 목록·상세 전부, queryKeys.worksheets → 홈·첨삭 이력·저장된 결과물 전부
 */
export const queryKeys = {
  academySettings: ['academy', 'settings'] as const,
  accountProfile: ['account', 'profile'] as const,
  invitation: (token: string) => ['invitation', token] as const,

  worksheets: ['worksheets'] as const,
  recentWorksheets: (size: number) => ['worksheets', 'recent', size] as const,
  worksheetHistory: ['worksheets', 'history'] as const,
  savedReview: (worksheetId: number, studentId?: string) => ['worksheets', 'saved', worksheetId, studentId ?? null] as const,

  students: ['students'] as const,
  studentLists: ['students', 'list'] as const,
  studentList: (params: StudentSearchParams) => ['students', 'list', params] as const,
  studentDirectory: ['students', 'directory'] as const,
  studentSearch: (keyword: string) => ['students', 'search', keyword] as const,
  student: (studentId: string) => ['students', 'detail', studentId] as const,
  studentProfile: (studentId: string) => ['students', 'detail', studentId, 'profile'] as const,
  studentGrowth: (studentId: string, period: GrowthPeriod) => ['students', 'detail', studentId, 'growth', period] as const,
  studentMonthlyGrowth: (studentId: string, params: MonthlyGrowthParams) => ['students', 'detail', studentId, 'growth', 'monthly', params] as const,
  studentInsights: (studentId: string) => ['students', 'detail', studentId, 'insights'] as const,
  studentWorksheets: (studentId: string, params: StudentWorksheetSearch) => ['students', 'detail', studentId, 'worksheets', params] as const,
  studentMemos: (studentId: string, page: number) => ['students', 'detail', studentId, 'memos', page] as const,

  teachers: ['teachers'] as const,
  teacherLists: ['teachers', 'list'] as const,
  teacherList: (params: TeacherSearch) => ['teachers', 'list', params] as const,
  teacher: (teacherId: string) => ['teachers', 'detail', teacherId] as const,
  teacherProfile: (teacherId: string) => ['teachers', 'detail', teacherId, 'profile'] as const,
  teacherWorksheets: (teacherId: string, params: TeacherWorksheetSearch) => ['teachers', 'detail', teacherId, 'worksheets', params] as const,
}

export const PAGE_SIZE = 20

export const academySettingsQuery = () => queryOptions({
  queryKey: queryKeys.academySettings,
  queryFn: ({ signal }) => getAcademySettings(signal),
})

/** 프로필을 받아 로그인 정보도 최신으로 맞춘다. 계정 화면에 들어올 때마다 뒤에서 다시 확인한다. */
export const accountProfileQuery = () => queryOptions({
  queryKey: queryKeys.accountProfile,
  queryFn: async ({ signal }) => {
    const owner = useAuthStore.getState().user
    if (!owner) throw new Error('로그인 정보를 확인할 수 없어요.')
    const profile = await getMyProfile(signal)
    // 계정 저장이 시작되면 이 조회를 취소한다. 취소된 응답은 로그인 정보에 쓰지 않는다.
    signal.throwIfAborted()
    const current = useAuthStore.getState().user
    if (!current || current.userId !== owner.userId || current.academyId !== owner.academyId
      || profile.userId !== owner.userId || profile.academyId !== owner.academyId) throw new Error('현재 계정의 정보를 확인할 수 없어요.')
    // 조회하는 동안 로그인 정보가 바뀌었으면(예: 이름 저장) 이 응답이 더 오래된 것일 수 있으니 바뀐 정보를 쓴다.
    if (current !== owner) return current
    const changed = (Object.keys(profile) as (keyof typeof profile)[]).some(key => profile[key] !== current[key])
    if (changed) useAuthStore.setState({ user: profile })
    return profile
  },
  staleTime: 0,
  refetchOnWindowFocus: false,
})

export const invitationQuery = (token: string) => queryOptions({
  queryKey: queryKeys.invitation(token),
  queryFn: ({ signal }) => validateInvitation(token, signal),
  enabled: Boolean(token.trim()),
  // 가입 화면에 있는 동안은 다시 확인하지 않고, 화면을 떠나면 버려서 다시 들어올 때 만료 여부를 새로 확인한다.
  staleTime: Infinity,
  gcTime: 0,
  retry: false,
})

/** 홈의 최근 첨삭 이력 개수 */
export const RECENT_CORRECTION_LIMIT = 5

export const recentWorksheetsQuery = (size = RECENT_CORRECTION_LIMIT) => queryOptions({
  queryKey: queryKeys.recentWorksheets(size),
  queryFn: ({ signal }) => getRecentWorksheets({ page: 0, size }, signal),
})

// 임시 저장은 내가 올린 것만, 첨삭 완료는 같은 기관 전체가 온다.
export const worksheetHistoryQuery = () => queryOptions({
  queryKey: queryKeys.worksheetHistory,
  queryFn: ({ signal }) => getAllRecentWorksheets(signal),
})

export const savedReviewQuery = (worksheetId: number, studentId?: string) => queryOptions({
  queryKey: queryKeys.savedReview(worksheetId, studentId),
  queryFn: ({ signal }) => getSavedReview(worksheetId, signal, studentId),
})

/** 학생 목록은 '더 보기'로 이어 붙이므로 페이지 단위로 캐시한다. 조건이 바뀌면 새 결과가 올 때까지 이전 결과를 보여준다. */
export const studentListQuery = (params: StudentSearchParams) => infiniteQueryOptions({
  queryKey: queryKeys.studentList({ ...params, page: 0 }),
  queryFn: ({ pageParam, signal }) => getStudents({ ...params, page: pageParam }, signal),
  initialPageParam: 0,
  getNextPageParam: last => last.hasNext ? last.page + 1 : undefined,
  placeholderData: keepPreviousData,
})

export const studentProfileQuery = (studentId: string) => queryOptions({
  queryKey: queryKeys.studentProfile(studentId),
  queryFn: ({ signal }) => getStudent(studentId, signal),
})

export const studentGrowthQuery = (studentId: string, period: GrowthPeriod) => queryOptions({
  queryKey: queryKeys.studentGrowth(studentId, period),
  queryFn: ({ signal }) => getStudentGrowthReport(studentId, period, undefined, signal),
  placeholderData: keepPreviousData,
})

export const studentMonthlyGrowthQuery = (studentId: string, params: MonthlyGrowthParams) => queryOptions({
  queryKey: queryKeys.studentMonthlyGrowth(studentId, params),
  queryFn: ({ signal }) => getStudentMonthlyGrowthReport(studentId, params, signal),
})

export const studentInsightsQuery = (studentId: string) => queryOptions({
  queryKey: queryKeys.studentInsights(studentId),
  queryFn: ({ signal }) => getStudentInsights(studentId, signal),
})

export const studentWorksheetsQuery = (studentId: string, params: StudentWorksheetSearch) => queryOptions({
  queryKey: queryKeys.studentWorksheets(studentId, params),
  queryFn: ({ signal }) => getStudentWorksheets(studentId, params, signal),
  placeholderData: keepPreviousData,
})

export const studentMemosQuery = (studentId: string, page: number) => queryOptions({
  queryKey: queryKeys.studentMemos(studentId, page),
  queryFn: ({ signal }) => getStudentMemos(studentId, page, signal),
  placeholderData: keepPreviousData,
})

export const teacherListQuery = (params: TeacherSearch) => queryOptions({
  queryKey: queryKeys.teacherList(params),
  queryFn: ({ signal }) => getTeachers(params, signal),
  placeholderData: keepPreviousData,
})

export const teacherProfileQuery = (teacherId: string) => queryOptions({
  queryKey: queryKeys.teacherProfile(teacherId),
  queryFn: ({ signal }) => getTeacher(teacherId, signal),
})

export const teacherWorksheetsQuery = (teacherId: string, params: TeacherWorksheetSearch) => queryOptions({
  queryKey: queryKeys.teacherWorksheets(teacherId, params),
  queryFn: ({ signal }) => getTeacherWorksheets(teacherId, params, signal),
  placeholderData: keepPreviousData,
})
