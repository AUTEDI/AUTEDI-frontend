import ActionButton from '../common/ActionButton'

export default function WorksheetPdfFooter({ saving, error, onSave }: { saving: boolean; error: string; onSave: () => void }) {
  return <div className="flex shrink-0 flex-col gap-ds-8">
    {error && !saving && <p role="alert" className="text-right text-body2-regular text-text-accent-red">{error}</p>}
    <div className="flex flex-wrap items-center justify-end gap-ds-8">
      <p className="text-body2-regular text-text-neutral-muted">최종 저장된 첨삭이에요.</p>
      <ActionButton size="md" variant="secondary" onClick={onSave} disabled={saving}>
        {saving ? 'PDF 만드는 중…' : 'PDF 저장'}
      </ActionButton>
    </div>
  </div>
}
