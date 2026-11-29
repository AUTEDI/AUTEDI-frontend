import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { createStudentMemo, deleteStudentMemo, getStudentMemos } from '../../../apis/studentReports'
import editIcon from '../../../assets/students/edit.svg'
import addIcon from '../../../assets/students/add.svg'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import StudentFormModal from '../components/StudentFormModal'
import DeleteConfirmationModal from '../components/DeleteConfirmationModal'
import { formatStudentGrade, studentGradeOptions } from '../studentFilters'
import { studentListCache } from '../studentListCache'
import { useAuthStore } from '../../../stores/useAuthStore'
import type { StudentMemo } from '../../../types/student'
import { useStudentDetail } from './studentDetailContext'
import useStudentRequest from './useStudentRequest'

const memoDate = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).format(date)
}
function AddMemoModal({ studentId, onClose, onSaved }: { studentId: string; onClose: () => void; onSaved: () => void }) {
  const headingId = useId(), inputId = useId(), exitHeadingId = useId()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const cancelExitRef = useRef<HTMLButtonElement>(null)
  const selectionRef = useRef({ start: 0, end: 0 })
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    if (confirmExit) cancelExitRef.current?.focus()
    else {
      inputRef.current?.focus()
      inputRef.current?.setSelectionRange(selectionRef.current.start, selectionRef.current.end)
    }
  }, [confirmExit])

  function requestClose() {
    if (busy.current) return
    if (!content.trim()) { onClose(); return }
    selectionRef.current = { start: inputRef.current?.selectionStart ?? content.length, end: inputRef.current?.selectionEnd ?? content.length }
    setConfirmExit(true)
  }

  function continueWriting() { setConfirmExit(false) }

  async function save() {
    if (busy.current) return
    if (!content.trim()) { setError('메모 내용을 입력해주세요.'); return }
    if (content.trim().length > 1000) { setError('메모는 1,000자 이내로 입력해주세요.'); return }
    busy.current = true
    setSaving(true)
    setError('')
    try { await createStudentMemo(studentId, content); onSaved() }
    catch (error) { setError(error instanceof Error ? error.message : '메모를 저장하지 못했어요.') }
    finally { busy.current = false; setSaving(false) }
  }
  return <Modal open onClose={confirmExit ? continueWriting : requestClose} closeDisabled={saving} labelledBy={confirmExit ? exitHeadingId : headingId} title={confirmExit ? undefined : '메모 추가'} variant={confirmExit ? 'confirmation' : 'default'}>
    {confirmExit ? <div className="px-ds-48">
      <div className="flex flex-col gap-ds-8 py-ds-36 text-center">
        <h2 id={exitHeadingId} className="text-h3 text-text-neutral-default">아직 메모 저장이 완료되지 않았어요<br />이대로 나가시겠어요?</h2>
        <p className="text-body1-regular text-ds-gray-400">작성한 메모 내용은 저장되지 않아요</p>
      </div>
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
        <ActionButton size="md" className="min-w-0 flex-1" onClick={onClose}>나가기</ActionButton>
        <ActionButton ref={cancelExitRef} size="md" variant="secondary" className="min-w-0 flex-1" onClick={continueWriting}>취소</ActionButton>
      </div>
    </div> : <form className="px-ds-48" onSubmit={event => { event.preventDefault(); void save() }}>
      <div className="py-ds-20"><div className="flex h-[200px] flex-col rounded-ds-medium bg-background-neutral-weak p-ds-16"><label htmlFor={inputId} className="sr-only">지도 메모 내용</label><textarea ref={inputRef} id={inputId} autoFocus maxLength={1000} disabled={saving} value={content} onChange={event => { setContent(event.target.value); setError('') }} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : undefined} placeholder="선생님 코멘트를 입력해주세요." className="min-h-0 w-full flex-1 resize-none bg-transparent text-label1-medium text-text-neutral-default outline-none placeholder:text-ds-gray-400" /><p className="mt-ds-4 text-right text-label3-semibold text-ds-gray-400">{content.length}/1000</p></div>{error && <p id={`${inputId}-error`} role="alert" className="text-body2-regular text-text-accent-red">{error}</p>}</div>
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48"><ActionButton size="md" variant="secondary" disabled={saving} className="flex-1" onClick={requestClose}>취소</ActionButton><ActionButton size="md" type="submit" disabled={saving || !content.trim()} className="flex-1">{saving ? '저장 중…' : '추가하기'}</ActionButton></div>
    </form>}
  </Modal>
}

export default function StudentInfoPage() {
  const { student, onStudentSaved } = useStudentDetail()
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const [editing, setEditing] = useState(false), [addingMemo, setAddingMemo] = useState(false)
  const [deletingMemo, setDeletingMemo] = useState<StudentMemo | null>(null)
  const [page, setPage] = useState(0), [notice, setNotice] = useState('')
  const load = useCallback((signal: AbortSignal) => getStudentMemos(student.id, page, signal), [student.id, page])
  const { data: memos, error, isLoading, isRefreshing, reload, updateData } = useStudentRequest(student.id, `memos:${page}`, load)
  // 서버의 canDelete는 같은 학원 원장 또는 작성자인지 판정한 결과다. 이름으로 작성자를 추측하지 않는다.
  const canDeleteSelectedMemo = Boolean(user && deletingMemo && memos?.items.some(memo => memo.id === deletingMemo.id && memo.canDelete))
  const gradeOptions = studentGradeOptions.some(option => option.value === student.grade) ? studentGradeOptions : [...studentGradeOptions, { value: student.grade, label: formatStudentGrade(student.grade) }]
  const fields = [{ label: '학년', value: formatStudentGrade(student.grade) }, { label: '수강반', value: student.className || '반 미배정' }, { label: '학생 연락처', value: student.studentPhone || '미등록' }, { label: '보호자 연락처', value: student.guardianPhone || '미등록' }]
  return <>
    {notice && <p role="status" className="text-label2-medium text-text-brand-strong">{notice}</p>}
    <div className="grid min-h-[507px] grid-cols-[400px_minmax(0,1fr)] gap-ds-40 max-lg:grid-cols-1">
      <section aria-label="학생 기본 정보" className="flex flex-col gap-ds-36 rounded-ds-large border border-border-neutral-weak px-ds-24 py-ds-20">
        <div className="flex items-center justify-between gap-ds-16"><h2 className="text-h3 text-text-neutral-default">기본 정보</h2><button type="button" onClick={() => { setNotice(''); setEditing(true) }} className="flex cursor-pointer items-center gap-ds-4 text-label2-medium text-text-neutral-muted hover:text-text-neutral-subtle"><span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={editIcon} alt="" /></span>편집</button></div>
        <dl className="flex flex-col gap-ds-36">{fields.map(field => <div key={field.label} className="flex flex-col gap-ds-8"><dt className="text-label1-medium text-text-neutral-muted">{field.label}</dt><dd className="break-words text-label1-semibold text-text-neutral-default">{field.value}</dd></div>)}</dl>
      </section>
      <section aria-label="지도 메모" aria-busy={isLoading || isRefreshing} className="flex min-w-0 flex-col gap-ds-24 rounded-ds-large border border-border-neutral-weak px-ds-24 py-ds-20">
        <div className="flex items-center justify-between gap-ds-16"><h2 className="text-h3 text-text-neutral-default">지도 메모</h2><button type="button" onClick={() => { setNotice(''); setAddingMemo(true) }} className="flex cursor-pointer items-center gap-ds-4 text-label2-medium text-text-neutral-muted hover:text-text-neutral-subtle"><span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={addIcon} alt="" /></span>추가</button></div>
        {error && <div className="flex items-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>}
        {isLoading ? <p role="status" className="text-body2-regular text-text-neutral-subtle">메모를 불러오는 중이에요.</p> : memos?.items.length ? <ul className="flex max-h-[600px] flex-col gap-ds-12 overflow-y-auto">{memos.items.map(memo => <li key={memo.id} className="rounded-ds-medium bg-background-neutral-weak px-ds-16 py-ds-20">
          <p className="whitespace-pre-wrap break-words text-label1-medium text-text-neutral-default">{memo.content}</p>
          <div className="mt-ds-4 flex items-center justify-between gap-ds-12">
            <p className="text-label2-medium text-text-neutral-muted">{memo.authorName} · <time dateTime={memo.createdAt}>{memoDate(memo.createdAt)}</time></p>
            {user && memo.canDelete && <button type="button" aria-label={`${memo.authorName}의 지도 메모 삭제`} disabled={isRefreshing || Boolean(error)} onClick={() => { setNotice(''); setDeletingMemo(memo) }} className="shrink-0 cursor-pointer rounded-ds-small text-label2-medium text-text-neutral-muted hover:text-text-accent-red focus-visible:outline-2 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50">삭제</button>}
          </div>
        </li>)}</ul> : !error && <p className="py-ds-32 text-center text-body2-regular text-text-neutral-subtle">등록된 지도 메모가 없어요.</p>}
        {memos && memos.totalPages > 1 && <div className="mt-auto flex items-center justify-end gap-ds-12"><ActionButton variant="secondary" disabled={page === 0 || isRefreshing || Boolean(error)} onClick={() => setPage(value => value - 1)}>이전</ActionButton><span className="text-label2-medium text-text-neutral-subtle">{memos.page + 1}/{memos.totalPages}</span><ActionButton variant="secondary" disabled={!memos.hasNext || isRefreshing || Boolean(error)} onClick={() => setPage(value => value + 1)}>다음</ActionButton></div>}
      </section>
    </div>
    {editing && <StudentFormModal studentToEdit={student} onClose={() => setEditing(false)} gradeOptions={gradeOptions} classOptions={student.className ? [{ value: student.className, label: student.className }] : []} onUseExisting={candidate => navigate(`/students/${candidate.id}/info`)} onCreate={saved => { onStudentSaved(saved); studentListCache.invalidate(useAuthStore.getState().user); setEditing(false); setNotice('학생 정보를 저장했어요.') }} />}
    {addingMemo && <AddMemoModal studentId={student.id} onClose={() => setAddingMemo(false)} onSaved={() => { setAddingMemo(false); setPage(0); reload(); setNotice('지도 메모를 저장했어요.') }} />}
    {deletingMemo && canDeleteSelectedMemo && <DeleteConfirmationModal title="지도 메모를 삭제하시겠어요?" onClose={() => setDeletingMemo(null)}
      onDelete={async signal => {
        if (useAuthStore.getState().user !== user || !canDeleteSelectedMemo) throw new Error('이 메모를 삭제할 권한이 없어요.')
        await deleteStudentMemo(student.id, deletingMemo.id, signal)
      }}
      onDeleted={() => {
        if (memos) {
          const total = Math.max(0, memos.total - 1)
          const totalPages = Math.ceil(total / memos.size)
          updateData({ ...memos, items: memos.items.filter(memo => memo.id !== deletingMemo.id), total, totalPages, hasNext: page + 1 < totalPages })
          if (memos.items.length === 1 && page > 0) setPage(value => value - 1)
        }
        setDeletingMemo(null)
        setNotice('지도 메모를 삭제했어요.')
        reload()
      }}>
      <p>삭제한 메모는 복원할 수 없어요.</p>
    </DeleteConfirmationModal>}
  </>
}
