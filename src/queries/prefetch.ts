import { studentDirectoryQuery } from '../pages/corrections/components/studentDirectory'
import { useAuthStore } from '../stores/useAuthStore'
import { queryClient } from './queryClient'
import { academySettingsQuery, PAGE_SIZE, recentWorksheetsQuery, studentMonthlyGrowthQuery, studentInsightsQuery, studentListQuery, studentProfileQuery, teacherListQuery, teacherProfileQuery, teacherWorksheetsQuery, worksheetHistoryQuery } from './queries'

/*
 * 화면에 들어가기 전에 미리 받아 두는 함수들. 이미 캐시가 있고 신선하면 요청하지 않는다.
 * 각 화면이 처음 열릴 때 쓰는 조건(첫 페이지, 기본 기간)과 같은 키를 써야 캐시가 바로 쓰인다.
 */

export function prefetchHome() {
  void queryClient.prefetchQuery(recentWorksheetsQuery())
}

export function prefetchHistory() {
  void queryClient.prefetchQuery(worksheetHistoryQuery())
}

export function prefetchStudents() {
  void queryClient.prefetchInfiniteQuery(studentListQuery({ page: 0, size: PAGE_SIZE }))
  void queryClient.prefetchQuery(academySettingsQuery())
}

export function prefetchTeachers() {
  if (useAuthStore.getState().user?.role !== 'DIRECTOR') return
  void queryClient.prefetchQuery(teacherListQuery({ page: 0, size: PAGE_SIZE }))
}

/**
 * 학생 상세 화면의 데이터를 미리 받는다.
 * 목록의 학생 정보로 상세 캐시를 채우지 않는다. 편집 창이 그 값으로 열리면 다른 사람이 바꾼 정보를 덮어쓸 수 있다.
 */
export function prefetchStudent(studentId: string) {
  void queryClient.prefetchQuery(studentProfileQuery(studentId))
  void queryClient.prefetchQuery(studentMonthlyGrowthQuery(studentId, { months: 6 }))
  void queryClient.prefetchQuery(studentInsightsQuery(studentId))
}

export function prefetchTeacher(teacherId: string) {
  if (useAuthStore.getState().user?.role !== 'DIRECTOR') return
  void queryClient.prefetchQuery(teacherProfileQuery(teacherId))
  void queryClient.prefetchQuery(teacherWorksheetsQuery(teacherId, { page: 0, size: PAGE_SIZE }))
}

/** AI 첨삭 화면의 학생 선택 칸이 쓰는 학원 학생 전체 목록 */
export function prefetchCorrections() {
  void queryClient.prefetchQuery(studentDirectoryQuery())
}

/** 사이드바 메뉴 id별 미리 받기 */
export const prefetchMenu: Record<string, () => void> = {
  home: prefetchHome,
  corrections: prefetchCorrections,
  students: prefetchStudents,
  teachers: prefetchTeachers,
}
