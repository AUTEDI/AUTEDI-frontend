import { useCallback, useState } from 'react'
import { getStudentWorksheets } from '../../../apis/studentReports'
import WorksheetHistory from '../../../components/correction/WorksheetHistory'
import Select from '../../../components/common/Select'
import { useStudentDetail } from './studentDetailContext'
import useStudentRequest from './useStudentRequest'

function dateRange(months: string): { from?: string; to?: string } {
  if (!months) return {}
  const to = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const [year, month, day] = to.split('-').map(Number)
  const start = new Date(Date.UTC(year, month - 1 - Number(months), 1))
  const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
  start.setUTCDate(Math.min(day, lastDay))
  return { from: start.toISOString().slice(0, 10), to }
}
export default function StudentWorksheetsPage() {
  const { student } = useStudentDetail()
  const [input, setInput] = useState(''), [keyword, setKeyword] = useState('')
  const [period, setPeriod] = useState(''), [page, setPage] = useState(0)
  const load = useCallback((signal: AbortSignal) => getStudentWorksheets(student.id, { ...(keyword ? { keyword } : {}), ...dateRange(period), page, size: 20 }, signal), [student.id, keyword, period, page])
  const { data, error, isLoading, isRefreshing, reload } = useStudentRequest(student.id, JSON.stringify([keyword, period, page]), load)
  return <WorksheetHistory caption={`${student.name} 학생의 첨삭 결과물`} personLabel="담당 선생님"
    items={(data?.items ?? []).map(item => ({ ...item, personName: item.teacherName || '담당자 없음', to: item.canResume ? `/corrections/review/${item.id}` : item.canView ? `/students/${student.id}/worksheets/${item.id}` : undefined }))}
    input={input} onInputChange={value => { setInput(value); if (!value) { setKeyword(''); setPage(0) } }} onSearch={() => { setKeyword(input.trim()); setPage(0) }}
    isLoading={isLoading} isRefreshing={isRefreshing} error={error} onReload={reload} page={data} onPageChange={setPage}
    emptyMessage={keyword || period ? '검색 조건에 맞는 첨삭 결과물이 없어요.' : '저장된 첨삭 결과물이 없어요.'}
    filters={<>
      <Select variant="filter" label="담당 선생님" placeholder="담당 선생님" disabled title="담당 선생님별 조회는 준비 중이에요." options={[]} />
      <Select variant="filter" label="작성일 기간" placeholder="작성일" options={[{ value: '', label: '전체 기간' }, { value: '1', label: '최근 1개월' }, { value: '3', label: '최근 3개월' }, { value: '6', label: '최근 6개월' }]} value={period} onValueChange={value => { setPeriod(value); setPage(0) }} />
    </>} />
}
