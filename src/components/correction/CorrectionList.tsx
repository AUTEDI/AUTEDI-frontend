import type { Correction } from '../../types/correction'
import ActionButton from '../common/ActionButton'
import CorrectionListRow from './CorrectionListRow'

export type CorrectionListProps = {
  items: readonly Correction[]
  caption?: string
  emptyMessage?: string
  variant?: 'default' | 'home' | 'history'
  /** 처음 불러오는 중이면 목록 자리에 안내를 띄운다. */
  isLoading?: boolean
  /** 불러오기에 실패했을 때 문구. onReload가 있으면 다시 불러오기 버튼을 함께 보여준다. */
  error?: string
  onReload?: () => void
}

export default function CorrectionList({
  items,
  caption = '첨삭 이력 목록',
  emptyMessage = '첨삭 이력이 존재하지 않아요',
  variant = 'default',
  isLoading = false,
  error,
  onReload,
}: CorrectionListProps) {
  // Figma 홈 목록의 1024px 중 225px 비율을 넓은 화면에서도 유지한다.
  const columnClassName = variant === 'home' ? 'w-[calc(100%*225/1024)]' : 'w-[22%]'

  const message = isLoading ? '첨삭 이력을 불러오는 중이에요.' : error ? '' : emptyMessage

  return (
    <div className="flex flex-col gap-ds-12">
      {error && (
        <div className="flex flex-wrap items-center gap-ds-12">
          <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>
          {onReload && <ActionButton variant="secondary" onClick={onReload}>다시 불러오기</ActionButton>}
        </div>
      )}
      <div className="overflow-x-auto" aria-busy={isLoading}>
        <table className="w-full min-w-[1024px] table-fixed border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <colgroup>
            <col className={columnClassName} />
            <col className={columnClassName} />
            <col className={columnClassName} />
            <col className={columnClassName} />
            <col className={variant === 'home' ? undefined : 'w-[12%]'} />
          </colgroup>
          <thead>
            <tr className="h-ds-48 border-b border-border-neutral-default text-label3-semibold text-text-neutral-default">
              {['제목', '상태', '학생', '담당 선생님', '작성일'].map((label) => (
                <th key={label} scope="col" className={variant === 'default' ? 'p-0 py-ds-16 font-semibold' : 'p-0 font-semibold'}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!isLoading && items.length > 0 ? items.map((correction) => (
              <CorrectionListRow key={correction.id} correction={correction} showDocumentIcon={variant === 'history' || variant === 'home'} />
            )) : (
              <tr className={variant === 'default' ? 'h-ds-60' : 'h-[180px]'}>
                <td colSpan={5} className="p-0 text-center text-body2-regular text-text-neutral-subtle">
                  {isLoading ? <span role="status">{message}</span> : message}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
