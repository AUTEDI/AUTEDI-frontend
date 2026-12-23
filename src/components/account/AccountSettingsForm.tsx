import { useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { AuthUser } from '../../types/auth'
import useAccountSettings from '../../pages/account/useAccountSettings'
import ActionButton from '../common/ActionButton'
import AccountTextField from './AccountTextField'
import SuccessModal from '../common/SuccessModal'

export default function AccountSettingsForm({ user }: { user: AuthUser }) {
  const navigate = useNavigate()
  const form = useAccountSettings(user)
  const [passwordFormOpen, setPasswordFormOpen] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const academyRef = useRef<HTMLInputElement>(null)
  const currentPasswordRef = useRef<HTMLInputElement>(null)
  const newPasswordRef = useRef<HTMLInputElement>(null)
  const confirmPasswordRef = useRef<HTMLInputElement>(null)
  const goHome = useCallback(() => navigate('/main', { replace: true }), [navigate])
  const passwordFields = [
    { key: 'currentPassword', label: '현재 비밀번호', placeholder: '현재 비밀번호를 입력해주세요.', autoComplete: 'current-password' },
    { key: 'newPassword', label: '새 비밀번호', placeholder: '새 비밀번호를 입력해주세요.', autoComplete: 'new-password' },
    { key: 'confirmPassword', label: '새 비밀번호 확인', placeholder: '비밀번호를 다시 입력해주세요.', autoComplete: 'new-password' },
  ] as const

  return <>
    <form noValidate aria-labelledby="account-heading" aria-busy={form.saving} onSubmit={event => {
      event.preventDefault()
      void form.save(field => {
        const refs = { name: nameRef, academyName: academyRef, currentPassword: currentPasswordRef, newPassword: newPasswordRef, confirmPassword: confirmPasswordRef }
        refs[field].current?.focus()
      })
    }} className="mt-[58px] flex flex-1 flex-col">
      <div className="flex flex-col gap-ds-24">
        <AccountTextField ref={nameRef} id="account-name" name="name" label="이름" showLabel requiredMark required autoComplete="name" maxLength={50} fullWidth value={form.draft.name} onValueChange={value => form.change('name', value)} error={form.errors.name} disabled={form.saving} />
        <AccountTextField ref={academyRef} id="account-academy" label="학원명" showLabel requiredMark required maxLength={100} fullWidth value={form.draft.academyName} onValueChange={value => form.change('academyName', value)} error={form.errors.academyName} disabled={form.saving} readOnly={!form.canEditAcademy} title={!form.canEditAcademy ? '학원명은 원장만 변경할 수 있어요.' : undefined} className={!form.canEditAcademy ? '[&>div]:bg-background-neutral-weak [&_input]:text-text-neutral-subtle' : ''} />
        <AccountTextField id="account-email" name="username" label="이메일" showLabel requiredMark type="email" fullWidth value={user.email} readOnly autoComplete="username" title="이메일은 변경할 수 없어요." className="[&>div]:bg-background-neutral-weak [&_input]:text-text-neutral-subtle" />
        <section aria-labelledby="account-password-label" className="flex flex-col gap-ds-8">
          <h2 id="account-password-label" className="settings-field-typography text-body1-medium text-text-neutral-muted">비밀번호 설정</h2>
          {!passwordFormOpen ? <ActionButton size="md" variant="secondary" className="self-start font-medium!" disabled={form.saving} onClick={() => setPasswordFormOpen(true)}>비밀번호 변경</ActionButton> : <div className="flex flex-col gap-ds-24">
            {passwordFields.map((field, index) => <div key={field.key} className={`grid grid-cols-[minmax(0,1fr)_120px] items-start gap-ds-12 max-sm:grid-cols-1 ${index === 2 ? '-mt-ds-16' : ''}`}>
              <AccountTextField ref={field.key === 'currentPassword' ? currentPasswordRef : field.key === 'newPassword' ? newPasswordRef : confirmPasswordRef} id={`account-${field.key}`} name={field.key} label={field.label} type="password" height={index === 2 ? 46 : 42} autoComplete={field.autoComplete} autoFocus={index === 0} maxLength={index === 0 ? undefined : 20} placeholder={field.placeholder} value={form.draft[field.key]} onValueChange={value => form.change(field.key, value)} error={form.errors[field.key]} showPasswordToggle fullWidth required={form.changingPassword} disabled={form.saving} />
              <label htmlFor={`account-${field.key}`} className="settings-field-typography pt-ds-10 text-right text-body2-medium text-text-neutral-muted max-sm:sr-only">{field.label}</label>
            </div>)}
          </div>}
        </section>
      </div>
      <div className="mt-auto flex flex-col items-end gap-ds-12 pt-ds-40">
        {form.saveError && <p role="alert" className="w-full text-body2-regular text-text-accent-red">{form.saveError}</p>}
        <div className="flex gap-ds-12">
          <ActionButton size="md" variant="secondary" className="font-medium!" disabled={form.saving} onClick={goHome}>취소</ActionButton>
          <ActionButton size="md" type="submit" className="font-medium!" disabled={form.saving}>{form.saving ? '저장 중…' : '변경 내용 저장'}</ActionButton>
        </div>
      </div>
    </form>
    {form.completed && <SuccessModal title="계정 설정이 완료되었어요" description="메인 화면으로 이동할게요" onClose={goHome} />}
  </>
}
