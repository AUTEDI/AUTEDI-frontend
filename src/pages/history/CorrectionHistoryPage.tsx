import { useState } from 'react'
import { getAllRecentWorksheets } from '../../apis/worksheets'
import CorrectionList from '../../components/correction/CorrectionList'
import useScopedRequest from '../../hooks/useScopedRequest'
import HistoryFilterBar from './components/HistoryFilterBar'
import { DEFAULT_HISTORY_FILTERS, filterCorrectionHistory } from './historyFilters'

// 임시 저장은 내가 올린 것만, 첨삭 완료는 같은 기관 전체가 온다.
const loadHistory = (signal: AbortSignal) => getAllRecentWorksheets(signal)

export default function CorrectionHistoryPage() {
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState(DEFAULT_HISTORY_FILTERS)
  const { data, error, isLoading, reload } = useScopedRequest('history', 'recent-worksheets', loadHistory)
  const items = data ?? []
  const filteredItems = filterCorrectionHistory(items, filters)

  return (
    <div className="flex min-w-0 flex-col gap-ds-40 pt-ds-40 pr-[calc(clamp(90px,8.333vw,150px)+var(--spacing-48))] pb-ds-48 pl-ds-48 max-lg:px-ds-48 max-sm:px-ds-24">
      <div className="flex flex-wrap items-center gap-ds-12">
        <h1 className="text-h1 text-text-neutral-default">첨삭 이력</h1>
        {data && <span className="text-body1-medium text-text-neutral-muted">전체 {data.length}건</span>}
      </div>
      <HistoryFilterBar
        items={items}
        searchInput={searchInput}
        onSearchInputChange={(value) => {
          setSearchInput(value)
          if (!value) setFilters(previous => ({ ...previous, query: '' }))
        }}
        onSearch={() => setFilters(previous => ({ ...previous, query: searchInput }))}
        filters={filters}
        onFiltersChange={setFilters}
      />
      {data && <p role="status" className="sr-only">검색 결과 {filteredItems.length}건</p>}
      <CorrectionList
        items={filteredItems}
        variant="history"
        caption="첨삭 이력 검색 결과"
        emptyMessage={items.length ? '해당하는 첨삭 기록이 존재하지 않아요' : '저장한 첨삭 기록이 아직 없어요'}
        isLoading={isLoading}
        error={error}
        onReload={reload}
      />
    </div>
  )
}
