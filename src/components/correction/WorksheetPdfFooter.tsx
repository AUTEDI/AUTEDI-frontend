import ActionButton from '../common/ActionButton'
import PdfReloadNotice from '../../pages/corrections/components/PdfReloadNotice'

export default function WorksheetPdfFooter({ saving, error, needsReload, onSave }: { saving: boolean; error: string; needsReload?: boolean; onSave: () => void }) {
  return <div className="flex shrink-0 flex-col gap-ds-8">
    {!saving && (needsReload ? <PdfReloadNotice className="items-end text-right" />
      : error && <p role="alert" className="text-right text-body2-regular text-text-accent-red">{error}</p>)}
    <div className="flex flex-wrap items-center justify-end gap-ds-8">
      <p className="text-body2-regular text-text-neutral-muted">최종 저장된 첨삭이에요.</p>
      <ActionButton size="md" variant="secondary" onClick={onSave} disabled={saving}>
        {saving ? 'PDF 만드는 중…' : 'PDF 저장'}
      </ActionButton>
    </div>
  </div>
}
