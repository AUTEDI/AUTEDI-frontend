import type { ReactNode } from 'react'
import checkedIcon from '../../../assets/academy/grade-checked.svg'
import uncheckedIcon from '../../../assets/academy/grade-unchecked.svg'
import type { DraftGrade } from '../academyDraft'

type Props = { grades: DraftGrade[]; disabled: boolean; onToggle: (key: string) => void; addControl: ReactNode }

export default function AcademyGradeSettings({ grades, disabled, onToggle, addControl }: Props) {
  return <section aria-labelledby="academy-grades-heading" className="flex flex-col gap-ds-24">
    <div className="flex flex-wrap items-center justify-between gap-ds-12">
      <h2 id="academy-grades-heading" className="text-h3 text-text-neutral-default">학년 설정</h2>
      {addControl}
    </div>
    <div className="settings-field-typography">
      {([{ group: 'ELEMENTARY', label: '초등' }, { group: 'MIDDLE', label: '중등' }, { group: 'CUSTOM', label: '그외' }] as const).map(({ group, label }) => (
        <div key={group} role="group" aria-labelledby={'academy-grade-' + group} className="flex items-center justify-between gap-ds-12 border-b border-border-neutral-weak py-ds-24 max-sm:items-start">
          <span id={'academy-grade-' + group} className="shrink-0 text-label1-semibold text-text-neutral-default">{label}</span>
          <div className="flex min-w-0 flex-wrap justify-end gap-x-ds-24 gap-y-ds-8">
            {grades.filter(grade => grade.group === group).map(grade => (
              <label key={grade.key} className={`flex max-w-full items-center gap-ds-4 text-label2-medium ${grade.enabled ? 'text-text-neutral-default' : 'text-text-neutral-muted'} ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                <input type="checkbox" checked={grade.enabled} disabled={disabled} onChange={() => onToggle(grade.key)} className="peer sr-only" />
                <img src={grade.enabled ? checkedIcon : uncheckedIcon} alt="" className="shrink-0 rounded-[4px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-border-brand-focus" />
                <span className="min-w-0 break-all">{grade.name}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  </section>
}
