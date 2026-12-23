import { create } from 'zustand'
import { useAuthStore } from '../../stores/useAuthStore'
import type { DuplicateStudentCandidate, StudentDraft } from '../../types/student'
import type { StudentFilters } from './studentFilters'

export type StudentRegistrationReview = {
  draft: StudentDraft
  candidates: DuplicateStudentCandidate[]
}

type RegistrationReturn = StudentRegistrationReview & {
  listKey: string
  searchInput: string
  filters: StudentFilters
}

export const useStudentRegistrationReturn = create<{ entry: RegistrationReturn | null }>(() => ({ entry: null }))

export function clearStudentRegistrationReturn() {
  useStudentRegistrationReturn.setState({ entry: null })
}

// 연락처를 포함한 등록 초안은 같은 로그인 세션의 화면 복원에만 사용한다.
useAuthStore.subscribe(({ user }, previous) => {
  if (user?.userId !== previous.user?.userId || user?.academyId !== previous.user?.academyId) {
    clearStudentRegistrationReturn()
  }
})
