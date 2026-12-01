import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { signup } from '../../apis/auth'
import ActionButton from '../../components/common/ActionButton'
import TextField from '../../components/common/TextField'
import type { InvitationInfo } from '../../types/auth'
import { validateSignup, type SignupDraft, type SignupErrors } from './signupValidation'

const fieldClasses = '[&_input]:font-medium [&>div]:rounded-ds-small [&>div:focus-within]:outline-2 [&>div:focus-within]:outline-offset-2 [&>div:focus-within]:outline-border-brand-focus'
const fields = [
  { key: 'name', label: '이름', type: 'text', autoComplete: 'name', placeholder: '이름을 입력해주세요.', maxLength: 50 },
  { key: 'password', label: '비밀번호', type: 'password', autoComplete: 'new-password', placeholder: '영문·숫자·특수문자 포함 8~20자', maxLength: 20 },
  { key: 'confirmPassword', label: '비밀번호 확인', type: 'password', autoComplete: 'new-password', placeholder: '비밀번호를 다시 입력해주세요.', maxLength: 20 },
] as const

export default function SignupForm({ token, invitation }: { token: string; invitation: InvitationInfo }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<SignupDraft>({ name: invitation.name, password: '', confirmPassword: '' })
  const [errors, setErrors] = useState<SignupErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  function change(field: keyof SignupDraft, value: string) {
    if (controllerRef.current) return
    setDraft(previous => ({ ...previous, [field]: value }))
    setErrors(previous => ({ ...previous, [field]: undefined }))
    setSubmitError('')
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (controllerRef.current) return
    const invalid = validateSignup(draft)
    setErrors(invalid)
    setSubmitError('')
    const first = fields.find(field => invalid[field.key])?.key
    if (first) {
      const refs = { name: nameRef, password: passwordRef, confirmPassword: confirmRef }
      refs[first].current?.focus()
      return
    }
    const controller = new AbortController()
    controllerRef.current = controller
    setSubmitting(true)
    try {
      // 이메일은 URL이나 편집 가능한 값이 아니라, 검증된 초대 응답에서만 가져온다.
      const result = await signup({ token, email: invitation.email, name: draft.name, password: draft.password }, controller.signal)
      if (!controller.signal.aborted) navigate('/', { replace: true, state: { signupCompleted: true, signupEmail: result.email } })
    } catch (error) {
      if (!controller.signal.aborted) setSubmitError(error instanceof Error ? error.message : '회원가입을 완료하지 못했어요. 다시 시도해주세요.')
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  return <form noValidate aria-labelledby="signup-heading" aria-busy={submitting} onSubmit={submit} className="flex flex-col gap-ds-48">
    <div className="flex flex-col gap-ds-20">
      <div className="flex flex-col gap-ds-10">
        <label id="signup-email-label" htmlFor="signup-email" className="text-body1-semibold text-text-neutral-muted">이메일</label>
        <TextField id="signup-email" name="email" label="이메일" aria-labelledby="signup-email-label" type="email" value={invitation.email} readOnly autoComplete="username" clearable={false} title="초대받은 이메일은 변경할 수 없어요." state="default" fullWidth className={`${fieldClasses} [&>div]:bg-background-neutral-weak`} />
      </div>
      {fields.map(field => <div key={field.key} className="flex flex-col gap-ds-10">
        <label id={`signup-${field.key}-label`} htmlFor={`signup-${field.key}`} className="text-body2-semibold text-text-neutral-muted">{field.label}</label>
        <TextField ref={field.key === 'name' ? nameRef : field.key === 'password' ? passwordRef : confirmRef} id={`signup-${field.key}`} name={field.key} label={field.label} aria-labelledby={`signup-${field.key}-label`} type={field.type} autoComplete={field.autoComplete} autoFocus={field.key === 'name' ? !invitation.name : field.key === 'password' && Boolean(invitation.name)} required maxLength={field.maxLength} placeholder={field.placeholder} value={draft[field.key]} onValueChange={value => change(field.key, value)} error={errors[field.key]} disabled={submitting} clearable={false} showPasswordToggle={field.type === 'password'} state="default" fullWidth className={fieldClasses} />
      </div>)}
    </div>
    <div className="flex flex-col gap-ds-12">
      <ActionButton type="submit" size="lg" disabled={submitting} className="w-full">{submitting ? '가입 중…' : '회원가입'}</ActionButton>
      {submitError && <p role="alert" className="text-center text-caption text-text-accent-red">{submitError}</p>}
    </div>
  </form>
}
