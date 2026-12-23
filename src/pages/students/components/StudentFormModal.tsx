import { useId, useRef, useState } from 'react'
import { createStudent, getDuplicateStudentCandidates, updateStudent } from '../../../apis/students'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import Select from '../../../components/common/Select'
import TextField from '../../../components/common/TextField'
import useAcademySettings from '../../../hooks/useAcademySettings'
import type { AcademySettings } from '../../../types/academy'
import type { DuplicateStudentCandidate, Student, StudentDraft } from '../../../types/student'
import { formatStudentGrade } from '../studentFilters'
import { formatStudentPhone, toStudentCreateRequest, toStudentDraft, toStudentUpdateRequest, validateStudentDraft, type StudentFormErrors } from '../studentRegistration'
import type { StudentRegistrationReview } from '../studentRegistrationReturn'

type StudentFormModalProps = {
  onClose: () => void
  onCreate: (student: Student) => void
  onUseExisting: (student: DuplicateStudentCandidate, review: StudentRegistrationReview) => void
  studentToEdit?: Student
  registrationReview?: StudentRegistrationReview
}

function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return <p aria-hidden="true" className="text-label2-semibold text-text-neutral-default">{children}{required && <span className="text-text-brand-strong">*</span>}</p>
}

const duplicateNameError = '동일한 이름을 사용하는 학생이 이미 있어요. 학생을 구분할 수 있도록 표시를 추가해주세요.'

export default function StudentFormModal(props: StudentFormModalProps) {
  const headingId = useId()
  const { data, error, isLoading, reload } = useAcademySettings()
  if (!data || error) return <Modal open onClose={props.onClose} labelledBy={headingId} title={props.studentToEdit ? '학생 정보 수정' : '학생 등록'}>
    <div className="flex flex-col items-start gap-ds-16 px-ds-48 pb-ds-48">
      <p role={error ? 'alert' : 'status'} className="text-body2-regular text-text-neutral-subtle">{error || '학년·반 목록을 불러오는 중이에요.'}</p>
      {error && <ActionButton variant="secondary" disabled={isLoading} onClick={reload}>다시 불러오기</ActionButton>}
      <ActionButton variant="secondary" onClick={props.onClose}>취소</ActionButton>
    </div>
  </Modal>
  return <StudentFormContent {...props} settings={data} />
}

function StudentFormContent({ onClose, onCreate, onUseExisting, settings, studentToEdit, registrationReview }: StudentFormModalProps & { settings: AcademySettings }) {
  const headingId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const gradeRef = useRef<HTMLButtonElement>(null)
  const classRef = useRef<HTMLButtonElement>(null)
  const studentPhoneRef = useRef<HTMLInputElement>(null)
  const guardianPhoneRef = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const [original] = useState(() => toStudentDraft(studentToEdit, settings))
  const [draft, setDraft] = useState<StudentDraft>(registrationReview?.draft ?? original)
  const gradeOptions = settings.grades.filter(grade => grade.enabled || String(grade.id) === original.gradeId).map(grade => ({ value: String(grade.id), label: formatStudentGrade(grade.name), disabled: !grade.enabled }))
  const classOptions = settings.classes.map(item => ({ value: String(item.id), label: item.name }))
  const [errors, setErrors] = useState<StudentFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  const [duplicates, setDuplicates] = useState<DuplicateStudentCandidate[] | null>(registrationReview?.candidates ?? null)
  const [duplicateName, setDuplicateName] = useState(registrationReview?.draft.name.trim())
  const hasDuplicateName = draft.name.trim() === duplicateName
  const contactFieldClassName = `[&>div]:rounded-ds-small ${studentToEdit ? '[&>div]:h-[46px] [&_input]:text-label1-semibold' : '[&>div]:h-[42px]'}`

  function update(field: keyof StudentDraft, value: string) {
    setDraft(previous => ({ ...previous, [field]: value }))
    setErrors(previous => previous[field] ? { ...previous, [field]: undefined } : previous)
    setServerError('')
  }

  async function submit() {
    if (busy.current) return
    const invalid = validateStudentDraft(draft, studentToEdit ? original : undefined)
    if (hasDuplicateName) invalid.name = duplicateNameError
    setErrors(invalid)
    const firstInvalid = (['name', 'gradeId', 'classId', 'studentPhone', 'guardianPhone'] as const).find(field => invalid[field])
    if (firstInvalid) {
      const refs = { name: nameRef, gradeId: gradeRef, classId: classRef, studentPhone: studentPhoneRef, guardianPhone: guardianPhoneRef }
      refs[firstInvalid].current?.focus()
      return
    }
    busy.current = true
    setIsSubmitting(true)
    setServerError('')
    try {
      const student = studentToEdit ? await updateStudent(studentToEdit.id, toStudentUpdateRequest(draft, original)) : await createStudent(toStudentCreateRequest(draft))
      onCreate(student)
    } catch (error) {
      const candidates = getDuplicateStudentCandidates(error)
      if (!studentToEdit && candidates !== null) {
        setDuplicates(candidates)
        setDuplicateName(draft.name.trim())
      } else {
        setServerError(error instanceof Error ? error.message : '학생 정보를 저장하지 못했어요. 다시 시도해 주세요.')
      }
    } finally {
      busy.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <Modal open onClose={onClose} closeDisabled={isSubmitting} labelledBy={headingId} variant={duplicates ? 'confirmation' : 'default'} title={studentToEdit ? '학생 정보 수정' : '학생 등록'}>
      {duplicates ? (
        <div className="px-ds-48">
          <div className="flex flex-col gap-ds-8 py-ds-32 text-center">
            <h2 id={headingId} className="text-h3 text-text-neutral-default">같은 이름의 학생이 있어요.</h2>
            <p className="text-body1-regular text-text-neutral-subtle">기존 학생을 확인하거나, 동명이인이면 별도로 등록해주세요.</p>
          </div>
          <div className="flex min-h-[192px] flex-col justify-center py-ds-12">
            {duplicates.length > 0 && <ul className="flex flex-col gap-ds-8">
              {duplicates.map(student => (
                <li key={student.id}>
                  <button type="button" onClick={() => onUseExisting(student, { draft, candidates: duplicates })} className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-ds-12 rounded-ds-medium bg-background-brand-weak p-ds-20 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus">
                    <span className="flex min-w-0 items-center gap-ds-12">
                      <span aria-hidden="true" className="flex size-ds-36 shrink-0 items-center justify-center rounded-ds-full bg-icon-brand-weak text-body1-medium text-icon-brand-strong">{Array.from(student.name.trim())[0]}</span>
                      <span className="break-all text-h3 text-text-neutral-default">{student.name}</span>
                    </span>
                    <span className="text-caption text-text-neutral-subtle">{formatStudentGrade(student.grade)} · {student.className || '반 미배정'}</span>
                    <span className="sr-only">학생 정보 보기</span>
                  </button>
                </li>
              ))}
            </ul>}
          </div>
          <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
            <ActionButton size="md" variant="secondary" className="min-w-0 flex-1" onClick={onClose}>등록 취소</ActionButton>
            <ActionButton size="md" autoFocus className="min-w-0 flex-1" onClick={() => setDuplicates(null)}>이름 수정</ActionButton>
          </div>
        </div>
      ) : <form aria-busy={isSubmitting} onSubmit={event => { event.preventDefault(); void submit() }} className="px-ds-48">
        <div className="flex flex-col gap-ds-16 py-ds-32">
          <div className="flex flex-col gap-ds-8">
            <FieldLabel required>이름</FieldLabel>
            <TextField ref={nameRef} label="학생 이름" aria-required="true" fullWidth autoFocus={!studentToEdit} readOnly={Boolean(studentToEdit)} title={studentToEdit ? '이름은 변경할 수 없어요.' : undefined} disabled={isSubmitting} state="default" clearable={false} maxLength={50} placeholder="학생 이름을 입력해주세요." value={draft.name} onValueChange={name => update('name', name)} error={hasDuplicateName ? duplicateNameError : errors.name} className={`[&>div]:rounded-ds-small ${studentToEdit ? '' : '[&>div]:h-[42px]'}`} />
          </div>
          <div className="grid grid-cols-2 gap-ds-16">
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel required>학년</FieldLabel>
              <Select ref={gradeRef} disabled={isSubmitting} label="학년 선택" aria-required="true" aria-invalid={Boolean(errors.gradeId)} aria-describedby={errors.gradeId ? `${headingId}-grade-error` : undefined} variant="filter" placeholder="학년 선택" emptyMessage="사용 중인 학년이 없어요. 학원 설정을 확인해주세요." options={gradeOptions} value={draft.gradeId} onValueChange={grade => update('gradeId', grade)} className={`min-w-full [&>button]:px-ds-12 ${errors.gradeId ? '[&>button]:border-border-accent-error' : ''}`} />
              {errors.gradeId && <p id={`${headingId}-grade-error`} role="alert" className="text-caption text-text-accent-red">{errors.gradeId}</p>}
            </div>
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel>반</FieldLabel>
              <Select ref={classRef} disabled={isSubmitting} label="반 선택" aria-invalid={Boolean(errors.classId)} aria-describedby={errors.classId ? `${headingId}-class-error` : undefined} variant="filter" placeholder="반 선택" options={[{ value: '', label: '반 미배정' }, ...classOptions]} value={draft.classId} onValueChange={value => update('classId', value)} className={`min-w-full [&>button]:px-ds-12 ${errors.classId ? '[&>button]:border-border-accent-error' : ''}`} />
              {errors.classId && <p id={`${headingId}-class-error`} role="alert" className="text-caption text-text-accent-red">{errors.classId}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-ds-16">
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel>학생 연락처</FieldLabel>
              <TextField ref={studentPhoneRef} label="학생 연락처" type="tel" fullWidth disabled={isSubmitting} state="default" clearable={false} maxLength={20} placeholder="010-0000-0000" value={draft.studentPhone} onValueChange={value => update('studentPhone', formatStudentPhone(value))} error={errors.studentPhone} className={contactFieldClassName} />
            </div>
            <div className="flex min-w-0 flex-col gap-ds-8">
              <FieldLabel>학부모 연락처</FieldLabel>
              <TextField ref={guardianPhoneRef} label="학부모 연락처" type="tel" fullWidth disabled={isSubmitting} state="default" clearable={false} maxLength={20} placeholder="010-0000-0000" value={draft.guardianPhone} onValueChange={value => update('guardianPhone', formatStudentPhone(value))} error={errors.guardianPhone} className={contactFieldClassName} />
            </div>
          </div>
          {serverError && <p role="alert" className="text-label2-medium text-text-accent-red">{serverError}</p>}
        </div>
        <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
          <ActionButton size="md" variant="secondary" disabled={isSubmitting} className="min-w-0 flex-1" onClick={onClose}>취소</ActionButton>
          <ActionButton size="md" type="submit" disabled={isSubmitting || hasDuplicateName} className="min-w-0 flex-1">{isSubmitting ? '저장 중…' : studentToEdit ? '변경 내용 저장하기' : '등록하기'}</ActionButton>
        </div>
      </form>}
    </Modal>
  )
}
