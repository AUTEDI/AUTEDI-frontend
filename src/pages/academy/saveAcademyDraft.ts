import { createAcademyClass, createAcademyGrade, deleteAcademyClass, renameAcademyClass, selectAcademyGrades } from '../../apis/academy'
import { ApiError } from '../../apis/client'
import type { AcademySettings } from '../../types/academy'
import { academyDraft, type AcademyDraft } from './academyDraft'

/** 개별 API의 성공 결과를 보관해 일부 저장 후 재시도할 때 중복 생성하지 않는다. */
export default async function saveAcademyDraft(initial: AcademySettings, draft: AcademyDraft, signal: AbortSignal, progress: (saved: AcademySettings, next: AcademyDraft) => void) {
  let saved = initial
  let next = draft
  function checkpoint() {
    signal.throwIfAborted()
    progress(saved, next)
  }
  // 삭제할 반의 이름을 새 반에 재사용할 수 있도록 삭제를 먼저 처리한다.
  for (const item of initial.classes.filter(item => !draft.classes.some(row => row.id === item.id))) {
    signal.throwIfAborted()
    try {
      await deleteAcademyClass(item.id, signal)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) throw new Error(`${item.name}: 학생이 배정되어 있어 삭제할 수 없어요. 학생의 반을 변경한 뒤 다시 시도해주세요.`, { cause: error })
      throw error
    }
    saved = { ...saved, classes: saved.classes.filter(row => row.id !== item.id) }
    checkpoint()
  }
  for (const item of draft.classes) {
    signal.throwIfAborted()
    const original = saved.classes.find(row => row.id === item.id)
    if (original?.name === item.name) continue
    const result = item.id === undefined ? await createAcademyClass(item.name, signal) : await renameAcademyClass(item.id, item.name, signal)
    if (item.id !== undefined && result.id !== item.id) throw new Error('저장한 반 정보를 확인할 수 없어요. 다시 불러와 주세요.')
    saved = { ...saved, classes: original ? saved.classes.map(row => row.id === result.id ? result : row) : [...saved.classes, result] }
    next = { ...next, classes: next.classes.map(row => row.key === item.key ? { ...result, key: row.key } : row) }
    checkpoint()
  }
  for (const grade of draft.grades.filter(grade => grade.id === undefined)) {
    signal.throwIfAborted()
    const result = await createAcademyGrade(grade.name, signal)
    saved = { ...saved, grades: [...saved.grades, result] }
    next = { ...next, grades: next.grades.map(row => row.key === grade.key ? { ...row, id: result.id, name: result.name } : row) }
    checkpoint()
  }
  const gradeIds = next.grades.filter(grade => grade.enabled).map(grade => {
    if (grade.id === undefined) throw new Error('추가한 학년 정보를 확인할 수 없어요.')
    return grade.id
  })
  const selected = saved.grades.filter(grade => grade.enabled)
  if (selected.length !== gradeIds.length || selected.some(grade => !gradeIds.includes(grade.id))) {
    signal.throwIfAborted()
    const result = await selectAcademyGrades(gradeIds, signal)
    if (result.academyId !== initial.academyId) throw new Error('저장한 학원 정보를 확인할 수 없어요. 다시 불러와 주세요.')
    saved = result
  }
  next = academyDraft(saved)
  checkpoint()
  return saved
}
