import { useState } from 'react'
import plusIcon from '../../assets/design-system/student-add.svg'
import invitationInfo from '../../assets/teachers/invitation-info.svg'
import ActionButton from '../../components/common/ActionButton'
import ManagementCard from '../../components/common/ManagementCard'
import SuccessModal from '../../components/common/SuccessModal'
import SearchBar from '../../components/common/SearchBar'
import { invalidateTeacherLists } from '../../queries/invalidate'
import { prefetchTeacher } from '../../queries/prefetch'
import { PAGE_SIZE, teacherListQuery } from '../../queries/queries'
import useApiQuery from '../../queries/useApiQuery'
import TeacherFormModal from './components/TeacherFormModal'

export default function TeachersPage() {
  const [input, setInput] = useState(''), [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const { data, error, isLoading, isRefreshing, reload } = useApiQuery(teacherListQuery({ ...(keyword ? { keyword } : {}), page, size: PAGE_SIZE }))
  return <div className="flex min-h-full min-w-0 flex-col gap-ds-40 bg-background-neutral-default pt-ds-40 pr-[calc(120px+var(--spacing-48))] pb-ds-48 pl-ds-48 max-xl:pr-ds-48 max-sm:px-ds-24">
    <header className="flex items-center gap-ds-12"><h1 className="text-h1 text-text-neutral-default">선생님 관리</h1>{data && <p className="text-body1-medium text-text-neutral-muted">총 {data.total}명</p>}</header>
    <div className="flex flex-wrap items-center justify-between gap-ds-16">
      <SearchBar label="선생님 이름·이메일 검색" className="w-[360px]!" value={input} maxLength={254} onValueChange={value => { setInput(value); if (!value) { setKeyword(''); setPage(0) } }} onSearch={() => { setKeyword(input.trim()); setPage(0) }} />
      <ActionButton size="md" className="gap-ds-8 px-ds-20! text-label2-semibold!" onClick={() => setInviteOpen(true)}><span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={plusIcon} alt="" /></span>선생님 초대</ActionButton>
    </div>
    <section aria-label="선생님 조회 결과" aria-busy={isLoading || isRefreshing}>
      {error && <div className="mb-ds-16 flex flex-wrap items-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>}
      {isLoading ? <p role="status" className="py-ds-48 text-center text-body2-regular text-text-neutral-subtle">선생님 목록을 불러오는 중이에요.</p>
        : data?.items.length ? <ul className="grid grid-cols-3 gap-x-ds-16 gap-y-ds-24 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {data.items.map(item => <li key={item.teacherId ? `teacher:${item.teacherId}` : `invitation:${item.invitationId}`} className="min-w-0">
            <ManagementCard name={item.name || item.email} to={item.registered && item.teacherId ? `/teachers/${item.teacherId}` : undefined} label={`${item.name || item.email} 선생님 상세 보기`} muted={item.status === 'RESIGNED'} onPrefetch={item.registered && item.teacherId ? () => prefetchTeacher(String(item.teacherId)) : undefined} descriptionClassName="text-text-neutral-muted"
              description={<>{item.status === 'INVITED' && <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={invitationInfo} alt="" /></span>}<span className="truncate">{item.status === 'ACTIVE' ? '가입 완료' : item.status === 'RESIGNED' ? '퇴사' : '가입 대기'}</span></>} />
          </li>)}
        </ul> : !error && <p className="py-ds-48 text-center text-body2-regular text-text-neutral-subtle">{keyword ? '검색 조건에 맞는 선생님이 없어요.' : '아직 등록된 선생님이 없어요.'}</p>}
      <p role="status" className="sr-only">{isRefreshing ? '선생님 목록을 갱신하는 중이에요.' : ''}</p>
      {data && data.totalPages > 1 && <nav aria-label="선생님 목록 페이지" className="mt-ds-24 flex items-center justify-end gap-ds-12"><ActionButton variant="secondary" disabled={data.page === 0 || isRefreshing || Boolean(error)} onClick={() => setPage(data.page - 1)}>이전</ActionButton><span className="text-label2-medium text-text-neutral-subtle">{data.page + 1}/{data.totalPages}</span><ActionButton variant="secondary" disabled={!data.hasNext || isRefreshing || Boolean(error)} onClick={() => setPage(data.page + 1)}>다음</ActionButton></nav>}
    </section>
    {inviteOpen && <TeacherFormModal mode="invite" onClose={() => setInviteOpen(false)} onInvited={invitation => {
      setInviteOpen(false); setNotice(`${invitation.email}로 초대 메일을 보냈어요.`)
      setInput(''); setKeyword(''); setPage(0); invalidateTeacherLists()
    }} />}
    {notice && <SuccessModal title={notice} description="초대 링크는 24시간 동안 유효해요." onClose={() => setNotice('')} />}
  </div>
}
