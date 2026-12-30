import type { ReactNode } from 'react'
import editIcon from '../../../assets/academy/edit.svg'
import trashIcon from '../../../assets/academy/trash.svg'
import type { DraftClass } from '../academyDraft'

const actionClass = 'flex shrink-0 cursor-pointer items-center gap-ds-4 rounded-[4px] text-body2-medium text-text-neutral-subtle hover:text-text-neutral-default focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50'
type Props = {
  classes: DraftClass[]
  disabled: boolean
  onEdit: (item: DraftClass) => void
  onDelete: (item: DraftClass) => void
  addControl: ReactNode
  editingKey?: string
  editControl?: ReactNode
}

export default function AcademyClassSettings({ classes, disabled, onEdit, onDelete, addControl, editingKey, editControl }: Props) {
  return <section aria-labelledby="academy-classes-heading" className="flex flex-col gap-ds-24">
    <div className="flex flex-wrap items-center justify-between gap-ds-12">
      <h2 id="academy-classes-heading" className="text-h3 text-text-neutral-default">반 설정</h2>
      {addControl}
    </div>
    <div className="settings-field-typography">
      {classes.map(item => <div key={item.key} className="flex items-center gap-ds-20 border-b border-border-neutral-weak py-ds-24 max-sm:gap-ds-12">
        {item.key === editingKey ? editControl : <>
          <p className="min-w-0 flex-1 break-words text-label1-semibold text-text-neutral-default">{item.name}</p>
          <button type="button" disabled={disabled} aria-label={`${item.name} 편집`} onClick={() => onEdit(item)} className={actionClass}>
            <span aria-hidden="true" className="relative size-ds-16 shrink-0"><img src={editIcon} alt="" className="absolute top-[2.875px] left-[1.875px] max-w-none" /></span>편집
          </button>
          <button type="button" disabled={disabled} aria-label={`${item.name} 삭제`} onClick={() => onDelete(item)} className={actionClass}><img src={trashIcon} alt="" aria-hidden="true" className="shrink-0" />삭제</button>
        </>}
      </div>)}
    </div>
  </section>
}
