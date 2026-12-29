import closeIcon from '../../../assets/design-system/thumbnail-close-selected.svg'
import plusIcon from '../../../assets/qr-upload/plus.svg'

/** 고른 사진 한 장. url은 미리보기용 blob 주소이고 사진마다 달라서 구분값으로도 쓴다. */
export type Photo = { file: File; url: string }

export type PhotoStripProps = {
  title: string
  photos: readonly Photo[]
  selectedUrl: string
  onSelect: (url: string) => void
  /** 넘기면 사진마다 번호 대신 삭제 버튼을 보여준다. */
  onRemove?: (url: string) => void
  /** 넘기면 끝에 + 칸을 보여준다. */
  onAdd?: () => void
  disabled?: boolean
}

/** 화면 아래의 작은 사진 목록 */
export default function PhotoStrip({ title, photos, selectedUrl, onSelect, onRemove, onAdd, disabled = false }: PhotoStripProps) {
  return (
    <section className="flex shrink-0 flex-col gap-ds-12 py-ds-12">
      <h2 className="text-label1-medium text-text-neutral-default">{title}</h2>
      <ul className="flex gap-ds-8 overflow-x-auto">
        {photos.map(({ url }, index) => {
          const selected = url === selectedUrl
          return (
            <li key={url} className="relative h-[80px] w-[60px] shrink-0">
              <button
                type="button"
                aria-label={`${index + 1}번 사진 보기`}
                aria-current={selected ? 'true' : undefined}
                disabled={disabled}
                onClick={() => onSelect(url)}
                className={`block size-full overflow-hidden rounded-ds-small border border-solid ${selected ? 'border-border-neutral-strong' : 'border-border-neutral-weak'}`}
              >
                <img src={url} alt="" className="block size-full object-cover" />
              </button>
              {onRemove ? (
                // 아이콘은 12px이지만 손가락으로 누르기 쉽게 누르는 영역은 넓게 둔다.
                <button
                  type="button"
                  aria-label={`${index + 1}번 사진 삭제`}
                  disabled={disabled}
                  onClick={() => onRemove(url)}
                  className="absolute top-0 right-0 flex size-[28px] items-start justify-end pt-[6px] pr-[6px]"
                >
                  <span className="flex size-[12px] items-center justify-center rounded-[4px] bg-background-neutral-default">
                    <img src={closeIcon} alt="" width={7.75} height={7.75} />
                  </span>
                </button>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[6px] right-[6px] flex size-[16px] items-center justify-center rounded-ds-full border-[0.636px] border-solid border-border-neutral-weak bg-action-primary text-caption text-text-neutral-inverse"
                >
                  {index + 1}
                </span>
              )}
            </li>
          )
        })}
        {onAdd && (
          <li className="h-[80px] w-[60px] shrink-0">
            <button
              type="button"
              aria-label="사진 추가"
              disabled={disabled}
              onClick={onAdd}
              className="flex size-full items-center justify-center rounded-ds-small border border-solid border-border-neutral-disabled bg-background-neutral-subtle"
            >
              <img src={plusIcon} alt="" width={24} height={24} />
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}
