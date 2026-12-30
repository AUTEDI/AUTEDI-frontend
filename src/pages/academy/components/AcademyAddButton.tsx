import plusIcon from '../../../assets/academy/plus.svg'
import ActionButton from '../../../components/common/ActionButton'

export default function AcademyAddButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return <ActionButton size="md" variant="secondary" aria-label={label} disabled={disabled} onClick={onClick} className="shrink-0 gap-ds-4 px-ds-12! text-label2-medium!">
    <span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={plusIcon} alt="" /></span>
    추가
  </ActionButton>
}
