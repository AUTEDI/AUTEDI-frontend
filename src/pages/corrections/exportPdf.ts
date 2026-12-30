const READY_TIMEOUT_MS = 20000
const READY_SELECTOR = '[data-export-photo]'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// PDF 라이브러리는 PDF가 필요할 때만 받는다. 같은 import는 한 번만 받으므로 미리 불러 둘 수 있다.
const loadLibraries = () => Promise.all([import('html-to-image'), import('jspdf')])

/**
 * PDF 라이브러리 파일을 받지 못했을 때의 에러. 화면을 열어 둔 사이 새로 배포돼 파일 이름이 바뀌었거나 인터넷이 끊기면 난다.
 * 브라우저의 영어 에러 대신 새로고침을 안내하려고 구분한다.
 */
export class PdfLibraryLoadError extends Error {}

/** 검토 화면에 들어올 때 PDF 라이브러리를 미리 받아 둔다(실패해도 PDF를 만들 때 다시 받는다). */
export function preloadPdfLibraries() {
  loadLibraries().catch(() => {})
}

/** root 안의 학습지 사진(첨삭 표시 포함)이 모두 다 그려질 때까지 기다린다. */
async function waitForPhotos(root: HTMLElement, count: number, signal?: AbortSignal) {
  const started = Date.now()
  for (;;) {
    signal?.throwIfAborted()
    const photos = [...root.querySelectorAll<HTMLElement>(READY_SELECTOR)]
    if (photos.length === count && photos.every((photo) => photo.dataset.ready === 'true')) return photos
    if (Date.now() - started > READY_TIMEOUT_MS) throw new Error('학습지 사진을 불러오지 못해 PDF를 만들 수 없어요.')
    await sleep(100)
  }
}

type ToCanvas = (typeof import('html-to-image'))['toCanvas']

// 화면보다 2배 촘촘하게 떠서 인쇄해도 글씨가 흐려지지 않게 한다.
const PIXEL_RATIO = 2

/**
 * 한 페이지(사진 + 첨삭 표시)를 캔버스로 뜬다.
 * html-to-image는 사진을 SVG 안에 넣어 그리는데, Safari 등에서는 그 안의 큰 사진이 그려지지 않고 빠져
 * 첨삭 표시만 남는다. 그래서 사진은 캔버스에 직접 그리고, 첨삭 표시만 html-to-image로 떠서 위에 겹친다.
 */
async function capturePage(toCanvas: ToCanvas, photo: HTMLElement) {
  const image = photo.querySelector('img')
  const overlay = await toCanvas(photo, { pixelRatio: PIXEL_RATIO, filter: (node) => node !== image })
  const canvas = document.createElement('canvas')
  canvas.width = overlay.width
  canvas.height = overlay.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('PDF를 만들 수 없어요. 다시 시도해 주세요.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)

  if (image) {
    await image.decode().catch(() => {})
    const area = photo.getBoundingClientRect()
    const box = image.getBoundingClientRect()
    const scaleX = canvas.width / (area.width || 1)
    const scaleY = canvas.height / (area.height || 1)
    context.drawImage(image, (box.left - area.left) * scaleX, (box.top - area.top) * scaleY, box.width * scaleX, box.height * scaleY)
  }
  context.drawImage(overlay, 0, 0)
  return canvas
}

/** root 안에 페이지별로 그려 둔 학습지(첨삭 표시 포함)를 이미지로 떠서 A4 PDF 파일로 만든다. */
export async function buildPdf(root: HTMLElement, pageCount: number, signal?: AbortSignal): Promise<Blob> {
  const [{ toCanvas }, { jsPDF }] = await loadLibraries().catch((cause: unknown) => {
    throw new PdfLibraryLoadError('PDF 저장에 필요한 파일을 불러오지 못했어요.', { cause })
  })
  const photos = await waitForPhotos(root, pageCount, signal)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 10

  for (const [index, photo] of photos.entries()) {
    signal?.throwIfAborted()
    const canvas = await capturePage(toCanvas, photo)
    signal?.throwIfAborted()
    // 비율을 지키며 여백 안에 가장 크게 넣는다.
    const scale = Math.min((pageWidth - margin * 2) / canvas.width, (pageHeight - margin * 2) / canvas.height)
    const width = canvas.width * scale
    const height = canvas.height * scale
    if (index > 0) pdf.addPage()
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pageWidth - width) / 2, (pageHeight - height) / 2, width, height)
  }
  return pdf.output('blob')
}

/** 만들어 둔 PDF를 내려받는다. 파일 이름은 학습지 파일 이름에서 확장자만 바꾼다. */
export function downloadPdf(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${fileName.replace(/\.[^.]+$/, '') || '첨삭 결과'}.pdf`
  link.click()
  URL.revokeObjectURL(url)
}
