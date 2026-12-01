import { useId, useState } from 'react'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import AccountTextField from '../../../components/account/AccountTextField'
import { validateAcademyName } from '../academyDraft'

type Props = {
  kind: 'grade' | 'class'
  initialName?: string
  names: string[]
  onClose: () => void
  onConfirm: (name: string) => void
}

export default function AcademyNameModal({ kind, initialName, names, onClose, onConfirm }: Props) {
  const headingId = useId()
  const [name, setName] = useState(initialName ?? '')
  const [error, setError] = useState<string>()
  const label = kind === 'grade' ? '학년' : '반'
  const title = `${label} ${initialName === undefined ? '추가' : '편집'}`
  return <Modal open labelledBy={headingId} title={title} onClose={onClose}>
    <form noValidate className="px-ds-48" onSubmit={event => {
      event.preventDefault()
      const invalid = validateAcademyName(name, kind, names)
      setError(invalid)
      if (!invalid) onConfirm(name.trim())
    }}>
      <div className="py-ds-24">
        <AccountTextField id={`${headingId}-name`} label={`${label} 이름`} showLabel requiredMark required fullWidth autoFocus maxLength={kind === 'grade' ? 50 : 100} placeholder={`${label} 이름을 입력해주세요.`} value={name} error={error} onValueChange={value => { setName(value); setError(undefined) }} />
      </div>
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
        <ActionButton size="md" variant="secondary" className="min-w-0 flex-1" onClick={onClose}>취소</ActionButton>
        <ActionButton size="md" type="submit" className="min-w-0 flex-1">확인</ActionButton>
      </div>
    </form>
  </Modal>
}
