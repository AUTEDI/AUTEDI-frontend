import { useEffect, useEffectEvent, useRef, useState } from 'react'

export const ZOOM_MIN = 1
export const ZOOM_MAX = 2
const boundedZoom = (zoom: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom))

/** 핀치는 확대하고, 확대된 캔버스의 일반 스크롤은 사진 이동으로 처리한다. */
export default function useCanvasZoom(onPan?: (deltaX: number, deltaY: number, zoom: number) => boolean) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const pan = useEffectEvent((deltaX: number, deltaY: number) => {
    if (zoom <= 1 || !onPan) return false
    return onPan(deltaX, deltaY, zoom)
  })

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    let gestureActive = false
    let previousScale = 1

    function wheel(event: WheelEvent) {
      if (event.defaultPrevented) return
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport!.clientHeight : 1
      if (!event.ctrlKey) {
        const deltaX = Number.isFinite(event.deltaX) ? event.deltaX * unit : 0
        const deltaY = Number.isFinite(event.deltaY) ? event.deltaY * unit : 0
        if (!gestureActive && (deltaX || deltaY) && pan(deltaX, deltaY)) event.preventDefault()
        return
      }
      // Chrome·Firefox의 트랙패드 핀치는 ctrlKey가 켜진 wheel로 전달된다.
      event.preventDefault()
      if (gestureActive || !Number.isFinite(event.deltaY)) return
      setZoom(current => boundedZoom(current * Math.exp(-event.deltaY * unit * 0.01)))
    }

    // Safari는 별도의 gesture 이벤트로 배율을 전달한다.
    function gestureStart(event: Event) {
      event.preventDefault()
      gestureActive = true
      previousScale = 1
    }
    function gestureChange(event: Event) {
      event.preventDefault()
      const scale = (event as Event & { scale?: number }).scale
      if (!gestureActive || typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) return
      const factor = scale / previousScale
      previousScale = scale
      setZoom(current => boundedZoom(current * factor))
    }
    function gestureEnd(event: Event) {
      event.preventDefault()
      gestureActive = false
    }

    // React의 passive wheel 리스너 대신 네이티브 리스너로 브라우저 확대를 막는다.
    viewport.addEventListener('wheel', wheel, { passive: false })
    viewport.addEventListener('gesturestart', gestureStart, { passive: false })
    viewport.addEventListener('gesturechange', gestureChange, { passive: false })
    viewport.addEventListener('gestureend', gestureEnd, { passive: false })
    return () => {
      viewport.removeEventListener('wheel', wheel)
      viewport.removeEventListener('gesturestart', gestureStart)
      viewport.removeEventListener('gesturechange', gestureChange)
      viewport.removeEventListener('gestureend', gestureEnd)
    }
  }, [])

  return { viewportRef, zoom, setZoom }
}
