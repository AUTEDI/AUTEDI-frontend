import { useId, useRef, useState } from 'react'
import { createStudent, getDuplicateStudentCandidates, updateStudent } from '../../../apis/students'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import Select, { type SelectOption } from '../../../components/common/Select'
import TextField from '../../../components/common/TextField'
import type { DuplicateStudentCandidate, Student, StudentDraft } from '../../../types/student'
import { formatStudentGrade } from '../studentFilters'
import { toStudentCreateRequest, validateStudentDraft, type StudentFormErrors } from '../studentRegistration'

type StudentFormModalProps = {
  onClose: () => void
  onCreate: (student: Student) => void
  onUseExisting: (student: DuplicateStudentCandidate) => void
  gradeOptions: readonly SelectOption[]
  classOptions: readonly SelectOption[]
  studentToEdit?: Student
}
const CUSTOM_CLASS = '__custom_class__'

function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return <p aria-hidden="true" className="text-label2-semibold text-text-neutral-default">{children}{required && <span className="text-text-brand-strong">*</span>}</p>
}

export default function StudentFormModal({ onClose, onCreate, onUseExisting, gradeOptions, classOptions, studentToEdit }: StudentFormModalProps) {
  const headingId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const gradeRef = useRef<HTMLButtonElement>(null)
  const classRef = useRef<HTMLInputElement>(null)
  const studentPhoneRef = useRef<HTMLInputElement>(null)
  const guardianPhoneRef = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const [draft, setDraft] = useState<StudentDraft>(() => studentToEdit ? { name: studentToEdit.name, grade: studentToEdit.grade, className: studentToEdit.className, studentPhone: studentToEdit.studentPhone, guardianPhone: studentToEdit.guardianPhone } : { name: '', grade: '', className: '', studentPhone: '', guardianPhone: '' })
  const [customClass, setCustomClass] = useState(false)
  const [errors, setErrors] = useState<StudentFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  const [duplicates, setDuplicates] = useState<DuplicateStudentCandidate[] | null>(null)

  function update(field: keyof StudentDraft, value: string) {
    setDraft(previous => ({ ...previous, [field]: value }))
    setErrors(previous => previous[field] ? { ...previous, [field]: undefined } : previous)
    setServerError('')
    setDuplicates(null)
  }

  async function submit(confirmDuplicate = false) {
    if (busy.current) return
    const invalid = validateStudentDraft(draft)
    setErrors(invalid)
    const firstInvalid = (['name', 'grade', 'className', 'studentPhone', 'guardianPhone'] as const).find(field => invalid[field])
    if (firstInvalid) {
      const refs = { name: nameRef, grade: gradeRef, className: classRef, studentPhone: studentPhoneRef, guardianPhone: guardianPhoneRef }
      refs[firstInvalid].current?.focus()
      return
    }
    busy.current = true
    setIsSubmitting(true)
    setServerError('')
    try {
      const student = studentToEdit ? await updateStudent(studentToEdit.id, {
        grade: draft.grade.trim(), className: draft.className.trim(), studentPhone: draft.studentPhone.trim(), guardianPhone: draft.guardianPhone.trim(),
      }) : await createStudent(toStudentCreateRequest(draft, confirmDuplicate))
      onCreate(student)
    } catch (error) {
      const candidates = getDuplicateStudentCandidates(error)
      if (candidates !== null) setDuplicates(candidates)
      else setServerError(error instanceof Error ? error.message : '학생을 등록하지 못했어요. 다시 시도해 주세요.')
    } finally {
      busy.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <Modal open onClose={onClose} closeDisabled={isSubmitting} labelledBy={headingId} title={studentToEdit ? '학생 정보 수정' : '학생 등록'}>
      <form aria-busy={isSubmitting} onSubmit={event => { event.preventDefault(); if (duplicates === null) void submit() }} className="px-ds-48">
        <div className="flex flex-col gap-ds-16 py-ds-32">
          <div className="flex flex-col gap-ds-8">
            <FieldLabel required>이름</FieldLabel>
            <TextField ref={nameRef} label="학생 이름" aria-required="true" fullWidth autoFocus={!studentToEdit} readOnly={Boolean(studentToEdit)} title={studentToEdit ? '이름은 변경할 수 없어요.' : undefined} disabled={isSubmitting} state="default" clearable={false} maxLength={50} placeholder="학생 이름을 입력해주세요." value={draft.name} onValueChange={name => update('name', name)} error={errors.name} className="[&>div]:rounded-ds-small" />
          </div>
          <div className="grid grid-cols-2 gap-ds-16">
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel required>학년</FieldLabel>
              <Select ref={gradeRef} disabled={isSubmitting} label="학년 선택" aria-required="true" aria-invalid={Boolean(errors.grade)} aria-describedby={errors.grade ? `${headingId}-grade-error` : undefined} variant="filter" placeholder="학년 선택" options={gradeOptions} value={draft.grade} onValueChange={grade => update('grade', grade)} className={`min-w-full [&>button]:px-ds-12 ${errors.grade ? '[&>button]:border-border-accent-error' : ''}`} />
              {errors.grade && <p id={`${headingId}-grade-error`} role="alert" className="text-caption text-text-accent-red">{errors.grade}</p>}
            </div>
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel>반</FieldLabel>
              <Select disabled={isSubmitting} label="반 선택" variant="filter" placeholder="반 선택" options={[{ value: '', label: '반 미배정' }, ...classOptions, { value: CUSTOM_CLASS, label: '직접 입력' }]} value={customClass ? CUSTOM_CLASS : draft.className} onValueChange={value => { setCustomClass(value === CUSTOM_CLASS); update('className', value === CUSTOM_CLASS ? '' : value) }} className="min-w-full [&>button]:px-ds-12" />
              {customClass && <TextField ref={classRef} label="반 이름" fullWidth disabled={isSubmitting} state="default" clearable={false} maxLength={100} placeholder="반 이름을 입력해주세요." value={draft.className} onValueChange={value => update('className', value)} error={errors.className} className="[&>div]:rounded-ds-small" />}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-ds-16">
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel>학생 연락처</FieldLabel>
              <TextField ref={studentPhoneRef} label="학생 연락처" aria-required="true" type="tel" fullWidth disabled={isSubmitting} state="default" clearable={false} maxLength={20} placeholder="010-000-0000" value={draft.studentPhone} onValueChange={value => update('studentPhone', value)} error={errors.studentPhone} className={`[&>div]:rounded-ds-small ${studentToEdit ? '[&>div]:h-[46px] [&_input]:text-label1-semibold' : ''}`} />
            </div>
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel>학부모 연락처</FieldLabel>
              <TextField ref={guardianPhoneRef} label="학부모 연락처" aria-required="true" type="tel" fullWidth disabled={isSubmitting} state="default" clearable={false} maxLength={20} placeholder="010-000-0000" value={draft.guardianPhone} onValueChange={value => update('guardianPhone', value)} error={errors.guardianPhone} className={`[&>div]:rounded-ds-small ${studentToEdit ? '[&>div]:h-[46px] [&_input]:text-label1-semibold' : ''}`} />
            </div>
          </div>
          {serverError && <p role="alert" className="text-label2-medium text-text-accent-red">{serverError}</p>}
          {duplicates !== null && (
            <div className="flex flex-col gap-ds-12 rounded-ds-small bg-background-neutral-weak p-ds-12">
              <p role="alert" className="text-label2-semibold text-text-neutral-default">같은 이름의 학생이 있어요. 기존 학생을 확인하거나, 동명이인이면 별도로 등록해주세요.</p>
              {duplicates.length > 0 && <ul className="flex flex-col gap-ds-8">
                {duplicates.map(student => <li key={student.id} className="flex flex-wrap items-center justify-between gap-ds-8 text-label2-medium text-text-neutral-default">
                  <span>{student.name} · {formatStudentGrade(student.grade)} · {student.className || '반 미배정'}</span>
                  <ActionButton variant="secondary" disabled={isSubmitting} onClick={() => onUseExisting(student)}>학생 정보 보기</ActionButton>
                </li>)}
              </ul>}
              <ActionButton variant="secondary" disabled={isSubmitting} onClick={() => void submit(true)}>다른 학생으로 등록</ActionButton>
            </div>
          )}
        </div>
        <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
          <ActionButton size="md" variant="secondary" disabled={isSubmitting} className="min-w-0 flex-1" onClick={onClose}>취소</ActionButton>
          <ActionButton size="md" type="submit" disabled={isSubmitting || duplicates !== null} className="min-w-0 flex-1">{isSubmitting ? '저장 중…' : studentToEdit ? '변경 내용 저장하기' : '등록하기'}</ActionButton>
        </div>
      </form>
    </Modal>
  )
}
