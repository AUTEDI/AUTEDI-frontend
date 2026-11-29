import { useEffect, useId, useRef, useState } from 'react'
import { inviteTeacher, updateTeacher } from '../../../apis/teachers'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import TextField from '../../../components/common/TextField'
import type { Teacher, TeacherInvitation } from '../../../types/teacher'
import useTeacherMutation from '../useTeacherMutation'

type Props = { onClose: () => void } & (
  { mode: 'invite'; onInvited: (invitation: TeacherInvitation) => void; teacher?: never; onSaved?: never }
  | { mode: 'edit'; teacher: Teacher; onSaved: (teacher: Teacher) => void; onInvited?: never }
)
type Errors = { name?: string; email?: string; phoneNumber?: string }

export default function TeacherFormModal(props: Props) {
  const headingId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState({ name: props.teacher?.name ?? '', email: props.teacher?.email ?? '', phoneNumber: props.teacher?.phoneNumber ?? '' })
  const [errors, setErrors] = useState<Errors>({})
  const { run, busy, error, clearError } = useTeacherMutation()
  const editing = props.mode === 'edit'
  useEffect(() => { nameRef.current?.focus() }, [])

  function change(field: keyof typeof draft, value: string) {
    setDraft(previous => ({ ...previous, [field]: value }))
    setErrors(previous => ({ ...previous, [field]: undefined }))
    clearError()
  }
  function submit() {
    if (busy) return
    const name = draft.name.trim(), email = draft.email.trim(), phoneNumber = draft.phoneNumber.trim()
    const invalid: Errors = {}
    if (!name || name.length > 50) invalid.name = '이름을 1~50자로 입력해주세요.'
    if (!editing && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid.email = '올바른 이메일 주소를 입력해주세요.'
    if (editing && phoneNumber && !/^[0-9+-]{7,20}$/.test(phoneNumber)) invalid.phoneNumber = '연락처는 숫자·하이픈·+를 사용해 7~20자로 입력해주세요.'
    setErrors(invalid)
    const first = (['name', 'email', 'phoneNumber'] as const).find(field => invalid[field])
    if (first) { ({ name: nameRef, email: emailRef, phoneNumber: phoneRef })[first].current?.focus(); return }
    if (props.mode === 'edit') {
      const { teacher, onSaved } = props
      void run(signal => updateTeacher(teacher.id, { name, phoneNumber }, signal), onSaved)
    } else void run(signal => inviteTeacher({ name, email }, signal), props.onInvited)
  }
  const fields = [
    { key: 'name', label: '이름', required: true, placeholder: '선생님 이름을 입력해주세요.', ref: nameRef, maxLength: 50 },
    { key: 'email', label: '이메일', required: true, placeholder: '이메일 주소를 입력해주세요.', ref: emailRef, maxLength: 254 },
    ...(editing ? [{ key: 'phoneNumber', label: '연락처', required: false, placeholder: '연락처를 입력해주세요.', ref: phoneRef, maxLength: 20 }] : []),
  ] as const

  return <Modal open onClose={props.onClose} closeDisabled={busy} labelledBy={headingId} title={editing ? '선생님 정보 수정' : '선생님 초대'}>
    <form noValidate aria-busy={busy} className="px-ds-48" onSubmit={event => { event.preventDefault(); submit() }}>
      <div className="flex flex-col gap-ds-16 py-ds-32">
        {fields.map(field => {
          const key = field.key as keyof typeof draft
          return <div key={key} className="flex flex-col gap-ds-8">
            <p aria-hidden="true" className="text-label2-semibold text-text-neutral-default">{field.label}{field.required && <span className="text-text-brand-strong">*</span>}</p>
            <TextField ref={field.ref} label={field.label} aria-required={field.required} type={key === 'email' ? 'email' : key === 'phoneNumber' ? 'tel' : 'text'} value={draft[key]} onValueChange={value => change(key, value)}
              readOnly={editing && key === 'email'} title={editing && key === 'email' ? '이메일은 변경할 수 없어요.' : undefined} autoFocus={key === 'name'} disabled={busy}
              fullWidth state="default" clearable={false} maxLength={field.maxLength} placeholder={field.placeholder} error={errors[key]} className="[&>div]:rounded-ds-small" />
          </div>
        })}
        {error && <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>}
      </div>
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
        <ActionButton size="md" variant="secondary" disabled={busy} className="min-w-0 flex-1" onClick={props.onClose}>취소</ActionButton>
        <ActionButton size="md" type="submit" disabled={busy} className="min-w-0 flex-1">{busy ? '처리 중…' : editing ? '변경 내용 저장' : '초대 메일 전송하기'}</ActionButton>
      </div>
    </form>
  </Modal>
}
