import type { StudentCreateRequest, StudentDraft } from '../../types/student'

export type StudentFormErrors = Partial<Record<keyof StudentDraft, string>>
const domesticPhone = /^(?:0[0-9]{8,10}|0[0-9]{1,2}-[0-9]{3,4}-[0-9]{4})$/

export function validateStudentDraft(draft: StudentDraft): StudentFormErrors {
  const errors: StudentFormErrors = {}
  const name = draft.name.trim()
  const grade = draft.grade.trim()
  if (!name) errors.name = '학생 이름을 입력해주세요.'
  else if (name.length > 50) errors.name = '이름은 50자 이내로 입력해주세요.'
  if (!grade) errors.grade = '학년을 선택해주세요.'
  else if (grade.length > 50) errors.grade = '학년은 50자 이내로 입력해주세요.'
  if (draft.className.trim().length > 100) errors.className = '반 이름은 100자 이내로 입력해주세요.'
  for (const field of ['studentPhone', 'guardianPhone'] as const) {
    const phone = draft[field].trim()
    if (!phone) errors[field] = field === 'studentPhone' ? '학생 연락처를 입력해주세요.' : '학부모 연락처를 입력해주세요.'
    else if (phone.length > 20 || !domesticPhone.test(phone)) errors[field] = '숫자 또는 하이픈으로 국내 전화번호를 입력해주세요.'
  }
  return errors
}

export function toStudentCreateRequest(draft: StudentDraft, confirmDuplicate = false): StudentCreateRequest {
  const className = draft.className.trim()
  const studentPhone = draft.studentPhone.trim()
  const guardianPhone = draft.guardianPhone.trim()
  return {
    name: draft.name.trim(), grade: draft.grade.trim(),
    ...(className ? { className } : {}),
    studentPhone,
    guardianPhone,
    confirmDuplicate,
  }
}
