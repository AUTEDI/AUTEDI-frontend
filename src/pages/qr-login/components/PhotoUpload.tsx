import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ApiError } from '../../../apis/client'
import { createWorksheet, replaceWorksheetFile } from '../../../apis/worksheets'
import closeIcon from '../../../assets/design-system/modal-close.svg'
import uploadIcon from '../../../assets/design-system/upload.svg'
import backIcon from '../../../assets/qr-upload/back.svg'
import ActionButton from '../../../components/common/ActionButton'
import { useAuthStore } from '../../../stores/useAuthStore'
import { PHOTO_TYPES, photoError } from '../../../utils/photo'
import MobileHeader from './MobileHeader'
import PhotoSourceMenu from './PhotoSourceMenu'
import PhotoStrip, { type Photo } from './PhotoStrip'

// shortcut: 노트북이 휴대폰 학습지에서 사진을 한 장만 받아올 수 있어 한 장으로 막아 둔다, 여러 장을 받는 게 확인되면 늘린다.
const MAX_PHOTOS = 1

export type PhotoUploadProps = {
  /** 사진을 바꿀 학습지. null이면 새 학습지를 만든다. */
  worksheetId: number | null
  onDone: () => void
  /** 이 QR로는 더 올릴 수 없을 때 */
  onEnded: (error: unknown) => void
}

/** 휴대폰: 사진을 찍거나 보관함에서 골라 확인하고 올리는 화면 */
export default function PhotoUpload({ worksheetId, onDone, onEnded }: PhotoUploadProps) {
  const academyName = useAuthStore((state) => state.user?.academyName)
  const cameraRef = useRef<HTMLInputElement>(null)
  const albumRef = useRef<HTMLInputElement>(null)
  // 올릴 사진과, 카메라로 찍고 아직 확인을 누르지 않은 사진
  const [photos, setPhotos] = useState<Photo[]>([])
  const [shots, setShots] = useState<Photo[]>([])
  const [selectedUrl, setSelectedUrl] = useState('')
  const [retaking, setRetaking] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState('')
  // 올린 비율(0~1). null이면 올리는 중이 아니다.
  const [progress, setProgress] = useState<number | null>(null)
  const uploading = progress !== null

  // 사진 교체용 QR은 학습지 사진 한 장만 바꿀 수 있다.
  const maxPhotos = worksheetId === null ? MAX_PHOTOS : 1
  const room = maxPhotos - photos.length - shots.length
  const reviewingShots = shots.length > 0
  const visible = reviewingShots ? shots : photos
  // 지운 사진을 보고 있었다면 첫 사진을 보여준다.
  const current = visible.find(({ url }) => url === selectedUrl) ?? visible[0]

  // 화면을 떠날 때 미리보기용 주소를 해제한다.
  const allRef = useRef<Photo[]>([])
  useEffect(() => {
    allRef.current = [...photos, ...shots]
  }, [photos, shots])
  useEffect(() => () => allRef.current.forEach(({ url }) => URL.revokeObjectURL(url)), [])

  /** 고른 파일을 확인해 사진으로 바꾼다. 올릴 수 없는 파일이 있으면 안내하고 null을 돌려준다. */
  function readPhotos(event: ChangeEvent<HTMLInputElement>, limit: number): Photo[] | null {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return null
    const problem = files.map(photoError).find(Boolean) ?? (files.length > limit ? `사진은 최대 ${maxPhotos}장까지 올릴 수 있어요.` : '')
    setError(problem)
    return problem ? null : files.map((file) => ({ file, url: URL.createObjectURL(file) }))
  }

  function openCamera(retake: boolean) {
    setMenuOpen(false)
    setRetaking(retake)
    cameraRef.current?.click()
  }

  function openAlbum() {
    setMenuOpen(false)
    albumRef.current?.click()
  }

  function addShot(event: ChangeEvent<HTMLInputElement>) {
    const shot = readPhotos(event, 1)?.[0]
    if (!shot) return
    if (retaking && current) {
      URL.revokeObjectURL(current.url)
      setShots(shots.map((item) => (item === current ? shot : item)))
    } else setShots([...shots, shot])
    setSelectedUrl(shot.url)
  }

  function addFromAlbum(event: ChangeEvent<HTMLInputElement>) {
    const added = readPhotos(event, room)
    if (!added) return
    setPhotos([...photos, ...added])
    setSelectedUrl(added[0].url)
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url)
    setError('')
    const without = (items: Photo[]) => items.filter((item) => item.url !== url)
    setPhotos(without)
    setShots(without)
  }

  function discardShots() {
    shots.forEach(({ url }) => URL.revokeObjectURL(url))
    setShots([])
    setError('')
  }

  function confirmShots() {
    setPhotos([...photos, ...shots])
    setShots([])
    setError('')
  }

  async function upload() {
    if (photos.length === 0 || uploading) return
    setMenuOpen(false)
    setProgress(0)
    setError('')
    try {
      // 첫 사진용 QR이면 새 학습지를 만들고, 사진 교체용 QR이면 그 학습지의 사진을 바꾼다.
      if (worksheetId === null) await createWorksheet(photos.map(({ file }) => file), undefined, setProgress)
      else await replaceWorksheetFile(worksheetId, photos[0].file, setProgress)
      onDone()
    } catch (uploadError) {
      // QR을 다 썼거나(QR_006) 세션이 정리됐으면(QR_002) 새 QR이 필요하다. 나머지는 같은 QR로 다시 올릴 수 있다.
      const code = uploadError instanceof ApiError ? uploadError.code : undefined
      if (code === 'QR_006' || code === 'QR_002') onEnded(uploadError)
      else setError(uploadError instanceof Error ? uploadError.message : '사진을 올리지 못했어요. 다시 시도해 주세요.')
      setProgress(null)
    }
  }

  const menu = (className: string) =>
    menuOpen && <PhotoSourceMenu onCamera={() => openCamera(false)} onAlbum={openAlbum} onClose={() => setMenuOpen(false)} className={className} />

  const errorMessage = error && (
    <p role="alert" className="shrink-0 text-center text-body2-regular text-text-accent-red">
      {error}
    </p>
  )

  return (
    <>
      {/* capture를 주면 보관함을 거치지 않고 휴대폰 카메라가 바로 열린다. 권한 안내와 촬영 화면은 휴대폰이 보여준다. */}
      <input ref={cameraRef} type="file" accept={PHOTO_TYPES.join(',')} capture="environment" hidden onChange={addShot} />
      <input ref={albumRef} type="file" accept={PHOTO_TYPES.join(',')} multiple={room > 1} hidden onChange={addFromAlbum} />

      {reviewingShots ? (
        <header className="flex h-[62px] shrink-0 items-center gap-ds-8 px-ds-20">
          <button type="button" aria-label="뒤로" onClick={discardShots} className="flex size-[24px] shrink-0 items-center justify-center">
            <img src={backIcon} alt="" width={24} height={24} />
          </button>
          <h1 className="min-w-0 flex-1 text-h3 text-text-neutral-default">카메라</h1>
          <ActionButton onClick={confirmShots}>확인</ActionButton>
        </header>
      ) : (
        <MobileHeader academyName={academyName} avatar={photos.length > 0} />
      )}

      {current ? (
        <main className="flex min-h-0 flex-1 flex-col px-ds-20">
          <div className="flex min-h-0 flex-1 flex-col gap-ds-20">
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-ds-medium border-[1.78px] border-solid border-border-neutral-weak">
              <img src={current.url} alt={`${visible.indexOf(current) + 1}번 사진`} className="absolute inset-0 size-full object-contain" />
              {!reviewingShots && (
                <button
                  type="button"
                  aria-label="보고 있는 사진 삭제"
                  disabled={uploading}
                  onClick={() => removePhoto(current.url)}
                  className="absolute top-[14px] right-[14px] flex size-[40px] items-center justify-center rounded-ds-full bg-background-neutral-default/80"
                >
                  <img src={closeIcon} alt="" />
                </button>
              )}
            </div>
            {errorMessage}
            {reviewingShots ? (
              <ActionButton size="lg" variant="secondary" className="h-[50px]! w-full" onClick={() => openCamera(true)}>
                다시 찍기
              </ActionButton>
            ) : (
              <ActionButton size="lg" className="h-[50px]! w-full" disabled={uploading} onClick={upload}>
                {progress === null ? '업로드하기' : `올리는 중... ${Math.round(progress * 100)}%`}
              </ActionButton>
            )}
          </div>
          <div className="relative shrink-0">
            <PhotoStrip
              title={`${visible.length}장 ${reviewingShots ? '촬영됨' : '선택됨'}`}
              photos={visible}
              selectedUrl={current.url}
              onSelect={setSelectedUrl}
              onRemove={reviewingShots ? removePhoto : undefined}
              onAdd={room > 0 ? () => (reviewingShots ? openCamera(false) : setMenuOpen(true)) : undefined}
              disabled={uploading}
            />
            {menu('right-[36px] bottom-[106px]')}
          </div>
        </main>
      ) : (
        <main className="flex min-h-0 flex-1 flex-col items-center px-ds-40 pb-ds-48 text-center">
          {/* 안내는 남은 높이의 가운데, 버튼은 화면 아래에 둔다. */}
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <img src={uploadIcon} alt="" width={48} height={48} />
            <h1 className="mt-ds-32 text-h3 text-text-neutral-default">사진을 올려주세요</h1>
            <p className="mt-ds-8 text-body2-regular text-text-neutral-muted">학습지를 촬영하거나 사진을 선택하세요.</p>
            {error && <div className="mt-ds-8">{errorMessage}</div>}
          </div>
          <div className="relative w-full max-w-[280px] shrink-0">
            <ActionButton size="lg" className="h-[44px]! w-full" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
              사진 업로드하기
            </ActionButton>
            {menu('bottom-[38px] left-1/2 -translate-x-1/2')}
          </div>
        </main>
      )}
    </>
  )
}
