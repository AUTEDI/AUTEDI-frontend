import type { ReactNode } from 'react'
import { Link } from 'react-router'
import worksheetIcon from '../../assets/students/worksheet.svg'
import ActionButton from '../common/ActionButton'
import SearchBar from '../common/SearchBar'

export type WorksheetHistoryItem = {
  id: string
  title: string
  saveStatus: 'UNSAVED' | 'TEMP_SAVED' | 'COMPLETED'
  savedAt: string
  personName: string
  personTo?: string
  to?: string
}
type Props = {
  caption: string
  personLabel: string
  iconSrc?: string
  equalColumns?: boolean
  items: WorksheetHistoryItem[]
  input: string
  onInputChange: (value: string) => void
  onSearch: () => void
  filters: ReactNode
  isLoading: boolean
  isRefreshing: boolean
  error?: string
  onReload: () => void
  emptyMessage: string
  page?: { page: number; totalPages: number; hasNext: boolean }
  onPageChange: (page: number) => void
}

function savedDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** 학생·선생님 상세에서 공유하는 첨삭 목록, 검색창, 오류·페이지 상태. */
export default function WorksheetHistory({ caption, personLabel, iconSrc = worksheetIcon, equalColumns = false, items, input, onInputChange, onSearch, filters, isLoading, isRefreshing, error, onReload, emptyMessage, page, onPageChange }: Props) {
  return <section className="flex min-w-0 flex-col gap-ds-24" aria-label={caption} aria-busy={isLoading || isRefreshing}>
    <div className="flex flex-wrap items-center justify-between gap-ds-16">
      <SearchBar label={`${caption} 검색`} maxLength={255} value={input} onValueChange={onInputChange} onSearch={onSearch} />
      <div className="flex flex-wrap items-center gap-ds-8">{filters}</div>
    </div>
    {error && <div className="flex flex-wrap items-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={onReload}>다시 불러오기</ActionButton></div>}
    <p className="sr-only" role="status">{isRefreshing ? '조회 결과를 갱신하는 중이에요. 이전 결과를 표시하고 있어요.' : ''}</p>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] table-fixed border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <colgroup><col className={equalColumns ? 'w-1/4' : 'w-[35%]'} /><col /><col /><col className={equalColumns ? 'w-1/4' : 'w-[22%]'} /></colgroup>
        <thead><tr className="h-ds-48 border-b border-border-neutral-default text-label3-semibold text-text-neutral-default">{['제목', '상태', personLabel, '작성일'].map(label => <th key={label} scope="col" className="p-0 pr-ds-12">{label}</th>)}</tr></thead>
        <tbody>
          {isLoading ? <tr><td colSpan={4} className="h-[300px] text-center text-body2-regular text-text-neutral-subtle">첨삭 이력을 불러오는 중이에요.</td></tr>
            : items.length ? items.map(item => <tr key={item.id} className="h-ds-60 border-b border-border-neutral-weak text-caption text-text-neutral-muted hover:bg-background-neutral-weak">
              <td className="p-0 pr-ds-12">{item.to ? <Link to={item.to} className="flex items-center gap-ds-8 py-ds-16 text-body2-medium text-text-neutral-default hover:text-text-brand-strong"><span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center"><img src={iconSrc} alt="" /></span><span className="truncate" title={item.title}>{item.title || '제목 없는 첨삭'}</span></Link> : <span className="flex items-center gap-ds-8 text-body2-medium text-text-neutral-subtle" title="결과물을 준비 중이에요."><span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center"><img src={iconSrc} alt="" /></span><span className="truncate">{item.title || '제목 없는 첨삭'}</span></span>}</td>
              <td className="p-0 pr-ds-12">{item.saveStatus === 'COMPLETED' ? '첨삭 완료' : item.saveStatus === 'TEMP_SAVED' ? '임시 저장' : '저장 전'}</td>
              <td className="truncate p-0 pr-ds-12" title={item.personName}>{item.personTo ? <Link to={item.personTo} className="hover:text-text-brand-strong">{item.personName || '이름 없음'}</Link> : item.personName || '—'}</td>
              <td className="p-0"><time dateTime={item.savedAt}>{savedDate(item.savedAt)}</time></td>
            </tr>) : !error && <tr><td colSpan={4} className="h-[180px] text-center text-body2-regular text-text-neutral-subtle">{emptyMessage}</td></tr>}
        </tbody>
      </table>
    </div>
    {page && page.totalPages > 1 && <nav aria-label="첨삭 이력 페이지" className="flex items-center justify-end gap-ds-12"><ActionButton variant="secondary" disabled={page.page === 0 || isRefreshing || Boolean(error)} onClick={() => onPageChange(page.page - 1)}>이전</ActionButton><span className="text-label2-medium text-text-neutral-subtle">{page.page + 1}/{page.totalPages}</span><ActionButton variant="secondary" disabled={!page.hasNext || isRefreshing || Boolean(error)} onClick={() => onPageChange(page.page + 1)}>다음</ActionButton></nav>}
  </section>
}
