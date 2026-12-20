import plusIcon from '../../../assets/academy/plus.svg'
import minusIcon from '../../../assets/academy/minus.svg'
import ActionButton from '../../../components/common/ActionButton'
import type { DraftGrade } from '../academyDraft'

type Props = { grades: DraftGrade[]; disabled: boolean; onToggle: (key: string) => void; onAdd: () => void }
export default function AcademyGradeSettings({ grades, disabled, onToggle, onAdd }: Props) {
  return <section aria-labelledby="academy-grades-heading" className="flex flex-col gap-ds-24">
    <h2 id="academy-grades-heading" className="text-h3 text-text-neutral-default">학년 설정</h2>
    <div className="flex flex-col gap-ds-20">
      {([{ group: 'ELEMENTARY', label: '초등' }, { group: 'MIDDLE', label: '중등' }, { group: 'CUSTOM', label: '그외' }] as const).map(({ group, label }) => <div key={group} className="flex items-start gap-ds-20">
        <span className="shrink-0 pt-[7px] text-label1-medium text-text-neutral-muted">{label}</span>
        <div className="flex min-w-0 flex-wrap gap-ds-8">
          {grades.filter(grade => grade.group === group).map(grade => <ActionButton key={grade.key} variant={grade.enabled ? 'neutral' : 'secondary'} disabled={disabled} aria-pressed={grade.enabled} onClick={() => onToggle(grade.key)} className="h-[38px]! max-w-full gap-ds-4! px-ds-12! py-ds-8! text-label2-semibold">
            <span className="truncate" title={grade.name}>{grade.name}</span>
            <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={grade.enabled ? minusIcon : plusIcon} alt="" className="max-w-none" /></span>
          </ActionButton>)}
          {group === 'CUSTOM' && <ActionButton variant="secondary" disabled={disabled} onClick={onAdd} className="h-[38px]! gap-ds-4! px-ds-12! py-ds-8! text-label2-semibold">학년 추가<span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={plusIcon} alt="" className="max-w-none" /></span></ActionButton>}
        </div>
      </div>)}
    </div>
  </section>
}
