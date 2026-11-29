import { useCallback, useState } from 'react'
import { getTeacherWorksheets } from '../../apis/teachers'
import worksheetIcon from '../../assets/teachers/worksheet.svg'
import Select from '../../components/common/Select'
import WorksheetHistory from '../../components/correction/WorksheetHistory'
import useScopedRequest from '../../hooks/useScopedRequest'
import { useTeacherDetail } from './teacherDetailContext'

function monthOptions() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit' }).formatToParts(new Date())
  const year = Number(parts.find(part => part.type === 'year')!.value), month = Number(parts.find(part => part.type === 'month')!.value)
  return [{ value: '', label: '전체 기간' }, ...Array.from({ length: 24 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - index, 1))
    return { value: date.toISOString().slice(0, 7), label: `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월` }
  })]
}

export default function TeacherWorksheets() {
  const { teacher } = useTeacherDetail()
  const [input, setInput] = useState(''), [keyword, setKeyword] = useState('')
  const [month, setMonth] = useState(''), [page, setPage] = useState(0)
  const load = useCallback((signal: AbortSignal) => getTeacherWorksheets(teacher.id, { ...(keyword ? { keyword } : {}), ...(month ? { month } : {}), page, size: 20 }, signal), [teacher.id, keyword, month, page])
  const { data, error, isLoading, isRefreshing, reload } = useScopedRequest(`teacher:${teacher.id}`, JSON.stringify(['worksheets', keyword, month, page]), load)
  return <div className="flex min-w-0 flex-col gap-ds-24">
    <div className="flex items-center gap-ds-10"><h2 className="text-h2 text-text-neutral-default">첨삭 이력</h2>{data && <p className="text-label2-medium text-text-neutral-muted">총 {data.total}건</p>}</div>
    <WorksheetHistory caption={`${teacher.name} 선생님의 첨삭 이력`} personLabel="학생" iconSrc={worksheetIcon} equalColumns
      items={(data?.items ?? []).map(item => ({ ...item, savedAt: item.firstSavedAt, personName: item.studentName || '학생 미지정', personTo: item.studentId && !item.studentDeleted ? `/students/${item.studentId}` : undefined, to: item.saveStatus !== 'UNSAVED' ? `/teachers/${teacher.id}/worksheets/${item.id}` : undefined }))}
      input={input} onInputChange={value => { setInput(value); if (!value) { setKeyword(''); setPage(0) } }} onSearch={() => { setKeyword(input.trim()); setPage(0) }}
      isLoading={isLoading} isRefreshing={isRefreshing} error={error} onReload={reload} page={data} onPageChange={setPage}
      emptyMessage={keyword || month ? '검색 조건에 맞는 첨삭 이력이 없어요.' : '아직 저장된 첨삭 이력이 없어요.'}
      filters={<>
        <Select variant="filter" label="첨삭 상태" placeholder="상태" disabled title="상태별 조회는 준비 중이에요." emptyMessage="" options={[]} />
        <Select variant="filter" label="학생" placeholder="학생" disabled title="학생별 필터는 준비 중이에요. 검색창에서 학생 이름으로 검색할 수 있어요." emptyMessage="" options={[]} />
        <Select variant="filter" label="작성월" placeholder="작성일" value={month} options={monthOptions()} onValueChange={value => { setMonth(value); setPage(0) }} />
      </>} />
  </div>
}
