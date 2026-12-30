import { useId, useState } from 'react'
import checkIcon from '../../../assets/academy/check.svg'
import { validateAcademyName } from '../academyDraft'

type Props = {
  kind: 'grade' | 'class'
  initialName?: string
  names: string[]
  onClose: () => void
  onConfirm: (name: string) => void
}

export default function AcademyInlineName({ kind, initialName, names, onClose, onConfirm }: Props) {
  const errorId = useId()
  const [name, setName] = useState(initialName ?? '')
  const [error, setError] = useState<string>()
  const label = kind === 'grade' ? '학년' : '반'
  const editing = initialName !== undefined

  return <form noValidate className={`settings-field-typography ${editing ? 'min-w-0 flex-1' : 'w-full max-w-[240px]'}`}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
        event.preventDefault()
        onClose()
      }
    }}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget) && !error && (!name.trim() || name.trim() === initialName)) onClose()
    }}
    onSubmit={event => {
      event.preventDefault()
      const invalid = validateAcademyName(name, kind, names)
      setError(invalid)
      if (!invalid) onConfirm(name.trim())
    }}>
    <div className={editing ? 'flex min-h-ds-24 items-center gap-ds-20' : `flex h-[42px] items-center gap-ds-8 rounded-ds-small border px-ds-12 ${error ? 'border-border-accent-error' : 'border-border-neutral-default'}`}>
      <input autoFocus aria-label={`${label} 이름`} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} maxLength={kind === 'grade' ? 50 : 100}
        placeholder={editing ? `${label} 이름을 입력해주세요.` : `추가할 ${label}을 입력해주세요.`} value={name}
        onChange={event => { setName(event.target.value); setError(undefined) }}
        className={`min-w-0 flex-1 bg-transparent text-text-neutral-default placeholder:text-text-neutral-subtle focus:outline-none ${editing ? 'text-label1-semibold' : 'text-label2-semibold'}`} />
      <button type="submit" aria-label={`${label} ${editing ? '이름 저장' : '추가 확인'}`} className="flex min-h-ds-24 shrink-0 cursor-pointer items-center gap-ds-4 rounded-[4px] text-body2-medium text-text-neutral-subtle hover:text-text-neutral-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus">
        <span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={checkIcon} alt="" /></span>
        {editing && '저장'}
      </button>
    </div>
    {error && <p id={errorId} role="alert" className="mt-ds-4 text-caption text-text-accent-red">{error}</p>}
  </form>
}
