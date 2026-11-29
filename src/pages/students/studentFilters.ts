import type { StudentSearchParams } from '../../types/student'

export const studentGradeOptions = [
  ...Array.from({ length: 6 }, (_, index) => ({ value: `초등 ${index + 1}`, label: `초등 ${index + 1}학년` })),
  ...Array.from({ length: 3 }, (_, index) => ({ value: `중등 ${index + 1}`, label: `중등 ${index + 1}학년` })),
]
export const UNASSIGNED_CLASS = '__unassigned__'

export type StudentFilters = { query: string; grade: string; className: string }

export function formatStudentGrade(grade: string): string {
  return /^(초등|중등)\s*\d$/.test(grade) ? `${grade}학년` : grade
}

export function toStudentSearchParams(filters: StudentFilters, page = 0): StudentSearchParams {
  const query = filters.query.trim()
  return {
    ...(query ? { keyword: query } : {}),
    ...(filters.grade ? { grade: filters.grade } : {}),
    ...(filters.className === UNASSIGNED_CLASS ? { unassigned: true } : filters.className ? { className: filters.className } : {}),
    page, size: 20,
  }
}
