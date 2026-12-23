import { useState } from 'react'
import { useNavigate } from 'react-router'
import ActionButton from '../../../components/common/ActionButton'
import SuccessModal from '../../../components/common/SuccessModal'
import type { AcademySettings } from '../../../types/academy'
import type { DraftClass } from '../academyDraft'
import useAcademyEditor from '../useAcademyEditor'
import AcademyAddButton from './AcademyAddButton'
import AcademyClassDeleteModal from './AcademyClassDeleteModal'
import AcademyClassSettings from './AcademyClassSettings'
import AcademyGradeSettings from './AcademyGradeSettings'
import AcademyInlineName from './AcademyInlineName'

type Editor = { type: 'grade' } | { type: 'class'; item?: DraftClass }

export default function AcademySettingsEditor({ initial }: { initial: AcademySettings }) {
  const navigate = useNavigate()
  const form = useAcademyEditor(initial)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [deleting, setDeleting] = useState<DraftClass | null>(null)
  const goHome = () => navigate('/main')
  const closeEditor = () => setEditor(null)
  const editingClass = editor?.type === 'class' ? editor.item : undefined
  const saveUnavailable = form.saving || editor !== null

  function addGrade(name: string) {
    const key = crypto.randomUUID()
    form.edit(previous => ({ ...previous, grades: [...previous.grades, { key, name, group: 'CUSTOM', enabled: true }] }))
    closeEditor()
  }

  function saveClass(name: string) {
    const key = editingClass?.key ?? crypto.randomUUID()
    form.edit(previous => ({
      ...previous,
      classes: editingClass ? previous.classes.map(item => item.key === key ? { ...item, name } : item) : [...previous.classes, { key, name }],
    }))
    closeEditor()
  }

  return <>
    <section aria-labelledby="academy-heading" aria-busy={form.saving} className="flex flex-col gap-ds-48">
      <h1 id="academy-heading" className="text-h1 text-text-neutral-default">학원 설정</h1>
      <AcademyGradeSettings
        grades={form.draft.grades}
        disabled={form.saving}
        onToggle={key => form.edit(previous => ({ ...previous, grades: previous.grades.map(grade => grade.key === key ? { ...grade, enabled: !grade.enabled } : grade) }))}
        addControl={editor?.type === 'grade'
          ? <AcademyInlineName kind="grade" names={form.draft.grades.map(grade => grade.name)} onClose={closeEditor} onConfirm={addGrade} />
          : <AcademyAddButton label="학년 추가" disabled={form.saving} onClick={() => setEditor({ type: 'grade' })} />}
      />
      <AcademyClassSettings
        classes={form.draft.classes}
        disabled={form.saving}
        onEdit={item => setEditor({ type: 'class', item })}
        onDelete={setDeleting}
        addControl={editor?.type === 'class' && !editingClass
          ? <AcademyInlineName kind="class" names={form.draft.classes.map(item => item.name)} onClose={closeEditor} onConfirm={saveClass} />
          : <AcademyAddButton label="반 추가" disabled={form.saving} onClick={() => setEditor({ type: 'class' })} />}
        editingKey={editingClass?.key}
        editControl={editingClass && <AcademyInlineName kind="class" initialName={editingClass.name}
          names={form.draft.classes.filter(item => item.key !== editingClass.key).map(item => item.name)} onClose={closeEditor} onConfirm={saveClass} />}
      />
      <div className="flex flex-col items-end gap-ds-12">
        {form.error && <p role="alert" className="w-full text-body2-regular text-text-accent-red">{form.error}</p>}
        <div className="flex gap-ds-12">
          <ActionButton size="md" variant="secondary" className="font-medium!" disabled={form.saving} onClick={goHome}>취소</ActionButton>
          <ActionButton size="md" className={`font-medium! ${saveUnavailable ? '' : 'disabled:border-action-primary! disabled:bg-action-primary! disabled:text-text-neutral-inverse!'}`} disabled={saveUnavailable || !form.dirty} onClick={() => void form.save()}>{form.saving ? '저장 중…' : '변경 내용 저장'}</ActionButton>
        </div>
      </div>
    </section>
    {deleting && <AcademyClassDeleteModal name={deleting.name} onClose={() => setDeleting(null)} onConfirm={() => {
      form.edit(previous => ({ ...previous, classes: previous.classes.filter(item => item.key !== deleting.key) }))
      setDeleting(null)
    }} />}
    {form.completed && <SuccessModal title="학원 설정이 완료되었어요" description="메인 화면으로 이동할게요" onClose={goHome} />}
  </>
}
