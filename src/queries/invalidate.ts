import { queryClient } from './queryClient'
import { queryKeys } from './queries'

/** 학습지를 올리거나 저장·완료한 뒤: 홈·첨삭 이력·저장된 결과물과 학생·선생님 상세의 첨삭 기록을 새로 받게 한다. */
export function invalidateWorksheetQueries() {
  void queryClient.invalidateQueries({ queryKey: queryKeys.worksheets })
  void queryClient.invalidateQueries({ queryKey: ['students', 'detail'] })
  void queryClient.invalidateQueries({ queryKey: ['teachers', 'detail'] })
}

/** 학생을 등록·수정·삭제한 뒤: 학생 목록과 학생 선택 칸의 목록·검색 결과를 새로 받게 한다. */
export function invalidateStudentLists() {
  void queryClient.invalidateQueries({ queryKey: queryKeys.studentLists })
  void queryClient.invalidateQueries({ queryKey: queryKeys.studentDirectory })
  void queryClient.invalidateQueries({ queryKey: ['students', 'search'] })
}

/** 선생님을 초대·수정·퇴사 처리한 뒤: 선생님 목록을 새로 받게 한다. */
export function invalidateTeacherLists() {
  void queryClient.invalidateQueries({ queryKey: queryKeys.teacherLists })
}
