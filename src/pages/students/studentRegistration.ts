import type { AcademySettings } from '../../types/academy'
import type { Student, StudentCreateRequest, StudentDraft, StudentUpdateRequest } from '../../types/student'

export type StudentFormErrors = Partial<Record<keyof StudentDraft, string>>
const contactPhone = /^0\d{2}-\d{4}-\d{4}$/
const validId = (value: string) => /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))

export function formatStudentPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7)].filter(Boolean).join('-')
}

export function toStudentDraft(student: Student | undefined, settings: AcademySettings): StudentDraft {
  const gradeId = student?.gradeId ?? settings.grades.find(grade => grade.name === student?.grade)?.id
  const classId = student?.classId ?? settings.classes.find(item => item.name === student?.className)?.id
  return { name: student?.name ?? '', gradeId: gradeId ? String(gradeId) : '', classId: classId ? String(classId) : '', studentPhone: student?.studentPhone ?? '', guardianPhone: student?.guardianPhone ?? '' }
}

export function validateStudentDraft(draft: StudentDraft, original?: StudentDraft): StudentFormErrors {
  const errors: StudentFormErrors = {}
  const name = draft.name.trim()
  if (!name) errors.name = '학생 이름을 입력해주세요.'
  else if (name.length > 50) errors.name = '이름은 50자 이내로 입력해주세요.'
  if (!validId(draft.gradeId)) errors.gradeId = '학년을 선택해주세요.'
  if (draft.classId && !validId(draft.classId)) errors.classId = '반을 다시 선택해주세요.'
  for (const field of ['studentPhone', 'guardianPhone'] as const) {
    const phone = draft[field].trim()
    if (phone && phone !== original?.[field].trim() && !contactPhone.test(phone)) {
      errors[field] = '연락처를 010-0000-0000 형식으로 입력해주세요.'
    }
  }
  return errors
}

export function toStudentCreateRequest(draft: StudentDraft, confirmDuplicate = false): StudentCreateRequest {
  const studentPhone = draft.studentPhone.trim()
  const guardianPhone = draft.guardianPhone.trim()
  return {
    name: draft.name.trim(), gradeId: Number(draft.gradeId),
    ...(draft.classId ? { classId: Number(draft.classId) } : {}),
    ...(studentPhone ? { studentPhone } : {}),
    ...(guardianPhone ? { guardianPhone } : {}),
    confirmDuplicate,
  }
}

export function toStudentUpdateRequest(draft: StudentDraft, original: StudentDraft): StudentUpdateRequest {
  const studentPhone = draft.studentPhone.trim()
  const guardianPhone = draft.guardianPhone.trim()
  return {
    ...(draft.gradeId !== original.gradeId ? { gradeId: Number(draft.gradeId) } : {}),
    ...(draft.classId !== original.classId ? { classId: draft.classId ? Number(draft.classId) : null } : {}),
    ...(studentPhone !== original.studentPhone.trim() ? { studentPhone } : {}),
    ...(guardianPhone !== original.guardianPhone.trim() ? { guardianPhone } : {}),
  }
}
