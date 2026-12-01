import { useCallback, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router'
import { deleteStudent, getStudent } from '../../../apis/students'
import backIcon from '../../../assets/students/back.svg'
import plusIcon from '../../../assets/design-system/student-add.svg'
import ActionButton from '../../../components/common/ActionButton'
import { useAuthStore } from '../../../stores/useAuthStore'
import type { Student } from '../../../types/student'
import DeleteConfirmationModal from '../components/DeleteConfirmationModal'
import { studentListCache } from '../studentListCache'
import useStudentRequest from './useStudentRequest'
import type { StudentDetailContext } from './studentDetailContext'

export default function StudentDetailPage() {
  const { studentId = '' } = useParams()
  const validId = /^[1-9]\d*$/.test(studentId) && Number.isSafeInteger(Number(studentId))
  const load = useCallback((signal: AbortSignal) => getStudent(studentId, signal), [studentId])
  // 잘못된 주소는 요청을 보내지 않고 아래 안내만 표시한다.
  return validId ? <StudentDetailContent key={studentId} studentId={studentId} load={load} /> : <div className="p-ds-48"><p className="mb-ds-16 text-body1-medium">올바른 학생 주소가 아니에요.</p><Link to="/students" className="text-text-brand-strong">학생 목록으로 돌아가기</Link></div>
}

function StudentDetailContent({ studentId, load }: { studentId: string; load: (signal: AbortSignal) => Promise<Student> }) {
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const canDeleteStudent = user?.role === 'DIRECTOR'
  const [deleteOpen, setDeleteOpen] = useState(false)
  const { data: student, error, isLoading, reload, updateData } = useStudentRequest(studentId, 'profile', load)
  const tabs = [{ to: `/students/${studentId}`, label: '성장 리포트', end: true }, { to: `/students/${studentId}/worksheets`, label: '첨삭 결과물' }, { to: `/students/${studentId}/info`, label: '학생 정보' }]
  return (
    <div className="flex min-h-full min-w-0 flex-col gap-ds-40 bg-background-neutral-default py-ds-40 pr-[calc(120px+var(--spacing-48))] pl-ds-48 max-xl:pr-ds-48 max-sm:px-ds-24">
      <Link to="/students" className="flex w-fit items-center gap-ds-8 rounded-[4px] text-label1-medium text-ds-gray-500 hover:text-text-neutral-default focus-visible:text-text-neutral-default focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus">
        <span aria-hidden="true" className="size-ds-16 shrink-0 -scale-x-100 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${backIcon}")` }} />학생 목록
      </Link>
      {isLoading ? <p role="status" className="py-ds-48 text-center text-body2-regular text-text-neutral-subtle">학생 정보를 불러오는 중이에요.</p> : !student ? (
        <div className="flex flex-col items-start gap-ds-16"><p role="alert" className="text-body1-medium text-text-accent-red">{error || '학생을 찾을 수 없어요.'}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>
      ) : <>
        <header>
          <div className="flex items-center gap-ds-12 py-ds-20">
            <span aria-hidden="true" className="flex size-ds-36 shrink-0 items-center justify-center rounded-ds-full bg-ds-blue-100 text-body1-medium text-icon-brand-strong">{Array.from(student.name)[0]}</span>
            <h1 className="min-w-0 break-words text-h1 text-text-neutral-default">{student.name} 학생</h1>
          </div>
          <div className="flex flex-wrap items-end justify-between border-b border-border-neutral-default">
            <nav aria-label="학생 상세 메뉴" className="flex min-w-0">
              {tabs.map(tab => <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => `-mb-px flex h-[65px] items-center whitespace-nowrap border-b-2 px-ds-16 text-label2-semibold ${isActive ? 'border-border-brand-default text-text-brand-strong' : 'border-transparent text-text-neutral-subtle hover:text-text-neutral-default'}`}>{tab.label}</NavLink>)}
            </nav>
            <div className="flex gap-ds-16 py-ds-12">
              {canDeleteStudent && <ActionButton size="md" variant="secondary" onClick={() => setDeleteOpen(true)}>퇴원 처리</ActionButton>}
              <Link to="/corrections" state={{ student: { id: student.id, name: student.name } }} className="flex h-[42px] items-center gap-ds-8 rounded-ds-small bg-action-primary px-ds-20 text-label2-semibold text-text-neutral-inverse hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus"><span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={plusIcon} alt="" /></span>새 첨삭</Link>
            </div>
          </div>
        </header>
        <Outlet context={{ student, onStudentSaved: updateData } satisfies StudentDetailContext} />
        {deleteOpen && canDeleteStudent && <DeleteConfirmationModal title={`${student.name} 학생을 퇴원 처리하시겠어요?`} confirmLabel="퇴원 처리" onClose={() => setDeleteOpen(false)}
          onDelete={async signal => {
            if (useAuthStore.getState().user !== user || user?.role !== 'DIRECTOR') throw new Error('학생 삭제는 원장만 할 수 있어요.')
            await deleteStudent(studentId, signal)
          }}
          onDeleted={() => {
            studentListCache.invalidate(user)
            navigate('/students', { replace: true })
          }}>
          <p>기존 첨삭·메모·인사이트는 보존돼요.</p>
        </DeleteConfirmationModal>}
      </>}
    </div>
  )
}
