import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { getStudentWorksheets } from '../../../apis/studentReports'
import worksheetIcon from '../../../assets/students/worksheet.svg'
import ActionButton from '../../../components/common/ActionButton'
import SearchBar from '../../../components/common/SearchBar'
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
function savedDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

export default function StudentWorksheetsPage() {
  const { student } = useStudentDetail()
  const [input, setInput] = useState(''), [keyword, setKeyword] = useState('')
  const [period, setPeriod] = useState(''), [page, setPage] = useState(0)
  const load = useCallback((signal: AbortSignal) => getStudentWorksheets(student.id, { ...(keyword ? { keyword } : {}), ...dateRange(period), page, size: 20 }, signal), [student.id, keyword, period, page])
  const { data, error, isLoading, isRefreshing, reload } = useStudentRequest(student.id, JSON.stringify([keyword, period, page]), load)
  return <section className="flex min-w-0 flex-col gap-ds-24" aria-label="학생 첨삭 결과물" aria-busy={isLoading || isRefreshing}>
    <div className="flex flex-wrap items-center justify-between gap-ds-16">
      <SearchBar label="첨삭 결과물 제목 검색" maxLength={255} value={input} onValueChange={value => { setInput(value); if (!value) { setKeyword(''); setPage(0) } }} onSearch={() => { setKeyword(input.trim()); setPage(0) }} />
      <div className="flex items-center gap-ds-8">
        <Select variant="filter" label="담당 선생님" placeholder="담당 선생님" disabled title="담당 선생님별 조회는 준비 중이에요." options={[]} />
        <Select variant="filter" label="작성일 기간" placeholder="작성일" options={[{ value: '', label: '전체 기간' }, { value: '1', label: '최근 1개월' }, { value: '3', label: '최근 3개월' }, { value: '6', label: '최근 6개월' }]} value={period} onValueChange={value => { setPeriod(value); setPage(0) }} />
      </div>
    </div>
    {error && <div className="flex items-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>}
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] table-fixed border-collapse text-left">
        <caption className="sr-only">{student.name} 학생의 첨삭 결과물</caption>
        <colgroup><col className="w-[35%]" /><col /><col /><col className="w-[22%]" /></colgroup>
        <thead><tr className="h-ds-48 border-b border-border-neutral-default text-label3-semibold text-text-neutral-default">{['제목', '상태', '담당 선생님', '작성일'].map(label => <th key={label} scope="col" className="p-0 pr-ds-12">{label}</th>)}</tr></thead>
        <tbody>
          {isLoading ? <tr><td colSpan={4} className="h-[300px] bg-background-neutral-weak text-center text-body2-regular text-text-neutral-subtle">첨삭 결과물을 불러오는 중이에요.</td></tr>
            : data?.items.length ? data.items.map(item => <tr key={item.id} className="h-ds-60 border-b border-border-neutral-weak text-caption text-text-neutral-muted hover:bg-background-neutral-weak">
              <td className="p-0 pr-ds-12">{item.canView ? <Link to={`/students/${student.id}/worksheets/${item.id}`} className="flex items-center gap-ds-8 py-ds-16 text-body2-medium text-text-neutral-default hover:text-text-brand-strong"><span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center"><img src={worksheetIcon} alt="" /></span><span className="truncate" title={item.title}>{item.title || '제목 없는 첨삭'}</span></Link> : <span className="flex items-center gap-ds-8 text-body2-medium text-text-neutral-subtle" title="결과물을 준비 중이에요."><span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center"><img src={worksheetIcon} alt="" /></span><span className="truncate">{item.title || '제목 없는 첨삭'}</span></span>}</td>
              <td className="p-0 pr-ds-12">{item.saveStatus === 'COMPLETED' ? '첨삭 완료' : item.saveStatus === 'TEMP_SAVED' ? '임시 저장' : '저장 전'}</td><td className="truncate p-0 pr-ds-12" title={item.teacherName}>{item.teacherName || '담당자 없음'}</td><td className="p-0"><time dateTime={item.savedAt}>{savedDate(item.savedAt)}</time></td>
            </tr>) : !error && <tr><td colSpan={4} className="h-[180px] text-center text-body2-regular text-text-neutral-subtle">{keyword || period ? '검색 조건에 맞는 첨삭 결과물이 없어요.' : '저장된 첨삭 결과물이 없어요.'}</td></tr>}
        </tbody>
      </table>
    </div>
    {data && data.totalPages > 1 && <div className="flex items-center justify-end gap-ds-12"><ActionButton variant="secondary" disabled={page === 0 || isRefreshing || Boolean(error)} onClick={() => setPage(value => value - 1)}>이전</ActionButton><span className="text-label2-medium text-text-neutral-subtle">{data.page + 1}/{data.totalPages}</span><ActionButton variant="secondary" disabled={!data.hasNext || isRefreshing || Boolean(error)} onClick={() => setPage(value => value + 1)}>다음</ActionButton></div>}
  </section>
}
