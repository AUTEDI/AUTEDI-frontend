import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import NoticeModal from '../../components/common/NoticeModal'
import ActionButton from '../../components/common/ActionButton'
import type { Student } from '../../types/student'
import StudentCard from './components/StudentCard'
import StudentFilterBar from './components/StudentFilterBar'
import StudentFormModal from './components/StudentFormModal'
import { UNASSIGNED_CLASS, type StudentFilters } from './studentFilters'
import { clearStudentRegistrationReturn, useStudentRegistrationReturn } from './studentRegistrationReturn'
import useStudents from './useStudents'

const initialFilters: StudentFilters = { query: '', grade: '', className: '' }

export default function StudentsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const registrationReturn = useStudentRegistrationReturn(({ entry }) =>
    entry && (entry.listKey === location.key || entry.listKey === location.state?.registrationReturnKey) ? entry : null,
  )
  const [searchInput, setSearchInput] = useState(registrationReturn?.searchInput ?? '')
  const [filters, setFilters] = useState(registrationReturn?.filters ?? initialFilters)
  const [registerOpen, setRegisterOpen] = useState(Boolean(registrationReturn))
  const [notice, setNotice] = useState('')
  const [filterVersion, setFilterVersion] = useState(0)
  const { list, error, isLoading, isRefreshing, canLoadMore, gradeOptions, classOptions, optionsError, reloadOptions, isLoadingMore, moreError, loadMore, reload, invalidate } = useStudents(filters)

  function showStudent(name: string) {
    setSearchInput(name)
    setFilters({ ...initialFilters, query: name })
    closeRegistration()
    setFilterVersion(previous => previous + 1)
  }

  function closeRegistration() {
    clearStudentRegistrationReturn()
    setRegisterOpen(false)
  }

  function registered(student: Student) {
    invalidate()
    showStudent(student.name)
    setNotice(`${student.name} 학생을 등록했어요.`)
  }

  return (
    <div className="flex min-h-full min-w-0 flex-col gap-ds-40 bg-background-neutral-default pt-ds-40 pr-[calc(120px+var(--spacing-48))] pb-ds-48 pl-ds-48 max-xl:pr-ds-48 max-sm:px-ds-24">
      <header className="flex items-center gap-ds-12">
        <h1 className="text-h1 text-text-neutral-default">학생 관리</h1>
        <div className="min-w-[72px]">
          {list && <p className="text-body1-medium text-text-neutral-muted">총 {list.total}명</p>}
        </div>
      </header>
      <StudentFilterBar
        key={filterVersion}
        searchInput={searchInput}
        onSearchInputChange={value => {
          setSearchInput(value)
          if (!value) setFilters({ ...filters, query: '' })
        }}
        onSearch={() => setFilters({ ...filters, query: searchInput })}
        filters={filters}
        onFiltersChange={setFilters}
        gradeOptions={gradeOptions}
        classOptions={classOptions}
        onRegister={() => { clearStudentRegistrationReturn(); setRegisterOpen(true) }}
      />
      {optionsError && <div className="flex flex-wrap items-center gap-ds-12"><p role="alert" className="text-label2-medium text-text-accent-red">{optionsError}</p><ActionButton variant="secondary" onClick={reloadOptions}>학년·반 다시 불러오기</ActionButton></div>}
      <section aria-label="학생 조회 결과" aria-busy={isLoading || isRefreshing || isLoadingMore}>
        {isLoading ? (
          <p role="status" className="py-ds-48 text-center text-body2-regular text-text-neutral-subtle">학생 목록을 불러오는 중이에요.</p>
        ) : error && !list ? (
          <div className="flex flex-col items-center gap-ds-16 py-ds-48">
            <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>
            <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>
          </div>
        ) : (
          <>
            {error && <div className="mb-ds-16 flex flex-wrap items-center gap-ds-12">
              <p role="alert" className="text-label2-medium text-text-accent-red">{error} 이전 조회 결과를 표시하고 있어요.</p>
              <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>
            </div>}
            <p role="status" className="sr-only">{isRefreshing ? '학생 목록을 갱신하는 중이에요. 이전 조회 결과를 표시하고 있어요.' : list ? `검색 결과 ${list.total}명 중 ${list.items.length}명을 표시해요.` : ''}</p>
            {list && list.items.length ? (<>
              <ul aria-label="학생 목록" className="grid grid-cols-3 gap-x-ds-16 gap-y-ds-24 max-lg:grid-cols-2 max-sm:grid-cols-1">
                {list.items.map(student => <li key={student.id} className="min-w-0"><StudentCard student={student} /></li>)}
              </ul>
              {list.hasNext && <div className="mt-ds-24 flex flex-col items-center gap-ds-12">
                {moreError && <p role="alert" className="text-label2-medium text-text-accent-red">{moreError}</p>}
                <ActionButton size="md" variant="secondary" disabled={isLoadingMore || !canLoadMore} onClick={() => void loadMore()}>{isLoadingMore ? '불러오는 중…' : moreError ? '다시 불러오기' : `더 보기 (${list.items.length}/${list.total})`}</ActionButton>
              </div>}
            </>) : <p className="flex min-h-[180px] items-center justify-center text-body2-regular text-text-neutral-subtle">{filters.query.trim() || filters.grade || filters.className || filters.className === UNASSIGNED_CLASS ? '검색 조건에 맞는 학생이 없어요.' : '아직 등록된 학생이 없어요.'}</p>}
          </>
        )}
      </section>
      {registerOpen && <StudentFormModal
        registrationReview={registrationReturn ?? undefined}
        onClose={closeRegistration} onCreate={registered}
        onUseExisting={(student, review) => {
          const registrationReturnKey = location.key
          useStudentRegistrationReturn.setState({ entry: { ...review, listKey: registrationReturnKey, searchInput, filters } })
          navigate(`/students/${student.id}`, { state: { registrationReturnKey } })
        }}
      />}
      {notice && <NoticeModal title={notice} onClose={() => setNotice('')} />}
    </div>
  )
}
