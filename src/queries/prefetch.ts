import { studentDirectoryQuery } from '../pages/corrections/components/studentDirectory'
import { useAuthStore } from '../stores/useAuthStore'
import type { Student } from '../types/student'
import { queryClient } from './queryClient'
import { academySettingsQuery, PAGE_SIZE, recentWorksheetsQuery, studentGrowthQuery, studentInsightsQuery, studentListQuery, studentProfileQuery, teacherListQuery, teacherProfileQuery, teacherWorksheetsQuery, worksheetHistoryQuery } from './queries'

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

/** 목록에서 받은 학생 정보를 상세 머리글에 먼저 쓰고(오래된 것으로 표시), 상세 정보는 새로 받는다. */
export function prefetchStudent(student: Student) {
  const studentId = student.id
  const profile = studentProfileQuery(studentId)
  if (queryClient.getQueryData(profile.queryKey) === undefined) queryClient.setQueryData(profile.queryKey, student, { updatedAt: 0 })
  void queryClient.prefetchQuery(profile)
  void queryClient.prefetchQuery(studentGrowthQuery(studentId, '3M'))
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
