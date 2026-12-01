import type { Correction } from '../../../apis/review'
import arrowIcon from '../../../assets/design-system/tool-arrow.svg'
import ActionButton from '../../../components/common/ActionButton'
import { CorrectionSummary } from './CorrectionCard'

export type DeletedCorrectionsPanelProps = {
  /** null이면 아직 불러오는 중 */
  corrections: readonly Correction[] | null
  loadError: string
  actionError: string
  busyId: number | null
  onBack: () => void
  onRestore: (correction: Correction) => void
  /** 최종 저장한 학습지면 복원 버튼을 숨긴다. */
  readOnly?: boolean
}

/** AI 첨삭 탭의 삭제된 항목 화면: 지운 첨삭의 원문을 보고 하나씩 복원한다. 영구 삭제는 없다. */
export default function DeletedCorrectionsPanel({ corrections, loadError, actionError, busyId, onBack, onRestore, readOnly = false }: DeletedCorrectionsPanelProps) {
  return (
    <div className="flex flex-col gap-ds-16">
      <div className="flex flex-col gap-ds-8">
        <h2 className="flex items-center gap-ds-12">
          <button
            type="button"
            onClick={onBack}
            aria-label="AI 첨삭 목록으로 돌아가기"
            className="flex size-ds-16 shrink-0 items-center justify-center rounded-ds-small hover:opacity-70"
          >
            <img src={arrowIcon} alt="" width={11.75} height={10.44} className="-scale-x-100" />
          </button>
          <span className="text-h3 text-text-neutral-default">삭제된 항목</span>
          {corrections && <span className="text-h3 text-text-neutral-muted">{corrections.length}개</span>}
        </h2>
        <p className="text-body2-medium text-text-neutral-muted">삭제한 첨삭을 확인하고 복원할 수 있어요.</p>
      </div>

      {(loadError || actionError) && (
        <p role="alert" className="text-body2-regular text-text-accent-red">
          {loadError || actionError}
        </p>
      )}

      {corrections === null ? (
        !loadError && <p className="text-body2-regular text-text-neutral-subtle">불러오는 중이에요.</p>
      ) : corrections.length === 0 ? (
        <p className="text-body2-regular text-text-neutral-subtle">삭제된 첨삭이 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-ds-10">
          {corrections.map((correction) => (
            <li
              key={correction.id}
              className="flex flex-col gap-ds-20 rounded-ds-medium border border-solid border-border-neutral-default bg-background-neutral-default px-ds-16 pt-ds-12 pb-ds-16"
            >
              <div className="flex w-full items-center gap-ds-16">
                <CorrectionSummary correction={correction} />
              </div>
              <div className="flex flex-col gap-ds-4 rounded-ds-medium border border-solid border-border-neutral-weak bg-background-neutral-weak px-ds-16 py-ds-12">
                <p className="text-label3-semibold text-text-neutral-subtle">원문</p>
                <p className="text-body1-regular text-ds-gray-600">{correction.originalText}</p>
              </div>
              {!readOnly && (
                <div className="flex justify-end">
                  <ActionButton size="sm" variant="neutral" disabled={busyId === correction.id} onClick={() => onRestore(correction)}>
                    복원
                  </ActionButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
