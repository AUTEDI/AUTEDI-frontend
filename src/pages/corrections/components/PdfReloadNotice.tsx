import ActionButton from '../../../components/common/ActionButton'

/**
 * PDF 저장에 필요한 파일을 받지 못했을 때의 안내와 새로고침 버튼.
 * 대부분 화면을 열어 둔 사이 새로 배포돼서 난다. 완료된 첨삭에서만 보여준다.
 */
export default function PdfReloadNotice({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-ds-12 ${className}`}>
      <p role="alert" className="text-body2-regular text-text-accent-red">
        새 버전이 나왔어요.
      </p>
      <ActionButton variant="secondary" onClick={() => window.location.reload()}>
        새로고침
      </ActionButton>
    </div>
  )
}
