import { useState } from 'react'
import { useNavigate } from 'react-router'
import ActionButton from '../../../components/common/ActionButton'
import AccountSavedModal from '../../../components/account/AccountSavedModal'
import type { AcademySettings } from '../../../types/academy'
import type { DraftClass } from '../academyDraft'
import useAcademyEditor from '../useAcademyEditor'
import AcademyGradeSettings from './AcademyGradeSettings'
import AcademyClassSettings from './AcademyClassSettings'
import AcademyNameModal from './AcademyNameModal'
import AcademyClassDeleteModal from './AcademyClassDeleteModal'

type Dialog = { type: 'grade' } | { type: 'class'; item?: DraftClass } | { type: 'delete'; item: DraftClass }

export default function AcademySettingsEditor({ initial }: { initial: AcademySettings }) {
  const navigate = useNavigate()
  const form = useAcademyEditor(initial)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const goHome = () => navigate('/main')

  return <>
    <form noValidate aria-labelledby="academy-heading" aria-busy={form.saving} onSubmit={event => { event.preventDefault(); void form.save() }} className="flex min-h-[max(760px,calc(100dvh-140px))] flex-col justify-between gap-[53px]">
      <h1 id="academy-heading" className="text-h1 text-text-neutral-default">학원 설정</h1>
      <AcademyGradeSettings grades={form.draft.grades} disabled={form.saving} onAdd={() => setDialog({ type: 'grade' })} onToggle={key => form.edit(previous => ({ ...previous, grades: previous.grades.map(grade => grade.key === key ? { ...grade, enabled: !grade.enabled } : grade) }))} />
      <AcademyClassSettings classes={form.draft.classes} disabled={form.saving} onAdd={() => setDialog({ type: 'class' })} onEdit={item => setDialog({ type: 'class', item })} onDelete={item => setDialog({ type: 'delete', item })} />
      <div className="flex flex-col items-end gap-ds-12">
        {form.error && <p role="alert" className="w-full text-body2-regular text-text-accent-red">{form.error}</p>}
        <div className="flex gap-ds-12">
          <ActionButton size="md" variant="secondary" disabled={form.saving} onClick={goHome}>취소</ActionButton>
          <ActionButton size="md" type="submit" disabled={form.saving || !form.dirty}>{form.saving ? '저장 중…' : '변경 내용 저장'}</ActionButton>
        </div>
      </div>
    </form>
    {dialog?.type === 'grade' && <AcademyNameModal kind="grade" names={form.draft.grades.map(grade => grade.name)} onClose={() => setDialog(null)} onConfirm={name => {
      const key = crypto.randomUUID()
      form.edit(previous => ({ ...previous, grades: [...previous.grades, { key, name, group: 'CUSTOM', enabled: true }] }))
      setDialog(null)
    }} />}
    {dialog?.type === 'class' && <AcademyNameModal kind="class" initialName={dialog.item?.name} names={form.draft.classes.filter(item => item.key !== dialog.item?.key).map(item => item.name)} onClose={() => setDialog(null)} onConfirm={name => {
      const item = dialog.item
      const key = item?.key ?? crypto.randomUUID()
      form.edit(previous => ({ ...previous, classes: item ? previous.classes.map(row => row.key === item.key ? { ...row, name } : row) : [...previous.classes, { key, name }] }))
      setDialog(null)
    }} />}
    {dialog?.type === 'delete' && <AcademyClassDeleteModal name={dialog.item.name} onClose={() => setDialog(null)} onConfirm={() => {
      form.edit(previous => ({ ...previous, classes: previous.classes.filter(item => item.key !== dialog.item.key) }))
      setDialog(null)
    }} />}
    {form.completed && <AccountSavedModal title="학원 설정이 완료되었어요" onClose={goHome} />}
  </>
}
