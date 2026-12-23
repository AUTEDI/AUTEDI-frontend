import { useCallback, useState } from 'react'
import { Link, Outlet, useNavigate, useParams } from 'react-router'
import backIcon from '../../assets/students/back.svg'
import ActionButton from '../../components/common/ActionButton'
import SuccessModal from '../../components/common/SuccessModal'
import { invalidateTeacherLists } from '../../queries/invalidate'
import { teacherProfileQuery } from '../../queries/queries'
import useApiQuery from '../../queries/useApiQuery'
import TeacherFormModal from './components/TeacherFormModal'
import TeacherResignModal from './components/TeacherResignModal'
import type { TeacherDetailContext } from './teacherDetailContext'

export default function TeacherDetailPage() {
  const { teacherId = '' } = useParams()
  return /^[1-9]\d*$/.test(teacherId) && Number.isSafeInteger(Number(teacherId)) ? <TeacherDetailContent key={teacherId} teacherId={teacherId} />
    : <div className="flex flex-col gap-ds-16 p-ds-48"><p className="text-body1-medium text-text-neutral-default">올바른 선생님 주소가 아니에요.</p><Link to="/teachers" className="text-text-brand-strong">선생님 목록으로 돌아가기</Link></div>
}

function TeacherDetailContent({ teacherId }: { teacherId: string }) {
  const navigate = useNavigate()
  const [modal, setModal] = useState<'edit' | 'resign' | 'saved' | 'resigned' | null>(null)
  const { data: teacher, error, isLoading, reload, updateData } = useApiQuery(teacherProfileQuery(teacherId))
  const closeSuccess = useCallback(() => {
    if (modal === 'resigned') navigate('/teachers', { replace: true })
    else setModal(null)
  }, [modal, navigate])
  return <div className="flex min-h-full min-w-0 flex-col gap-ds-40 bg-background-neutral-default pt-ds-40 pr-[calc(120px+var(--spacing-48))] pb-ds-48 pl-ds-48 max-xl:pr-ds-48 max-sm:px-ds-24">
    <Link to="/teachers" className="flex w-fit items-center gap-ds-8 rounded-[4px] text-label1-medium text-ds-gray-500 hover:text-text-neutral-default focus-visible:text-text-neutral-default focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus"><span aria-hidden="true" className="size-ds-16 shrink-0 -scale-x-100 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${backIcon}")` }} />선생님 목록</Link>
    {error && <div className="flex flex-wrap items-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>}
    {isLoading ? <p role="status" className="py-ds-48 text-center text-body2-regular text-text-neutral-subtle">선생님 정보를 불러오는 중이에요.</p> : teacher && <>
      <header className="flex flex-col gap-[20px]">
        <div className="flex items-center gap-ds-12"><span aria-hidden="true" className="flex size-ds-36 shrink-0 items-center justify-center rounded-ds-full bg-icon-brand-weak text-body1-medium text-icon-brand-strong">{Array.from(teacher.name.trim())[0]?.toUpperCase()}</span><h1 className="min-w-0 break-words text-h1 text-text-neutral-default">{teacher.name}</h1>{teacher.status === 'RESIGNED' && <span className="text-label2-medium text-text-neutral-muted">퇴사</span>}</div>
        <div className="flex flex-wrap items-center gap-x-ds-24 border-b border-border-neutral-weak max-sm:pb-ds-24">
          <dl className="grid min-w-0 flex-1 grid-cols-3 gap-ds-24 py-ds-24 max-md:min-w-full max-sm:grid-cols-1">
            {[['이메일', teacher.email], ['연락처', teacher.phoneNumber || '—'], ['입사일', teacher.hireDate ? teacher.hireDate.replaceAll('-', '. ') : '—']].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-label3-medium text-text-neutral-muted">{label}</dt><dd className="truncate text-body1-medium text-text-neutral-subtle" title={value}>{value}</dd></div>)}
          </dl>
          <div className="flex shrink-0 gap-ds-16"><ActionButton size="md" variant="secondary" onClick={() => setModal('edit')}>정보 수정</ActionButton><ActionButton size="md" variant="secondary" disabled={teacher.status === 'RESIGNED'} onClick={() => setModal('resign')}>{teacher.status === 'RESIGNED' ? '퇴사 처리 완료' : '퇴사 처리'}</ActionButton></div>
        </div>
      </header>
      <Outlet context={{ teacher } satisfies TeacherDetailContext} />
      {modal === 'edit' && <TeacherFormModal mode="edit" teacher={teacher} onClose={() => setModal(null)} onSaved={value => { updateData(value); invalidateTeacherLists(); setModal('saved') }} />}
      {modal === 'resign' && teacher.status !== 'RESIGNED' && <TeacherResignModal teacher={teacher} onClose={() => setModal(null)} onResigned={() => { updateData({ ...teacher, status: 'RESIGNED' }); invalidateTeacherLists(); setModal('resigned') }} />}
      {modal === 'saved' && <SuccessModal title="선생님 정보 수정이 완료되었어요" onClose={closeSuccess} />}
      {modal === 'resigned' && <SuccessModal title="퇴사 처리가 완료되었어요" description="선생님 관리 화면으로 이동할게요" onClose={closeSuccess} />}
    </>}
  </div>
}
