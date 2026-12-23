import { Link } from 'react-router'
import worksheetIcon from '../../assets/students/worksheet.svg'
import type { Correction, CorrectionPerson, CorrectionStatus } from '../../types/correction'
import { correctionLink } from './correctionLink'

const statusLabels: Record<CorrectionStatus, string> = {
  draft: '임시 저장',
  completed: '첨삭 완료',
}

const dateFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })

/** 저장 시각을 2026.11.14로 보여준다. 서버는 시간대 없이 한국 시각을 보내므로 그때는 날짜 부분을 그대로 쓴다. */
function savedDate(value: string) {
  const local = /^(\d{4})-(\d{2})-(\d{2})(T[^Z+]*)?$/.exec(value)
  if (local && !/[+-]\d{2}:?\d{2}$/.test(value.slice(10))) return `${local[1]}.${local[2]}.${local[3]}`
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const parts = Object.fromEntries(dateFormat.formatToParts(date).map(part => [part.type, part.value]))
  return `${parts.year}.${parts.month}.${parts.day}`
}

function PersonCell({ person }: { person: CorrectionPerson }) {
  if (!person.name) return <span className="pr-ds-12">—</span>
  const initial = Array.from(person.name.trim())[0]?.toUpperCase() ?? '?'

  return (
    <div className="flex min-w-0 items-center gap-ds-8 pr-ds-12">
      <span
        aria-hidden="true"
        className="flex size-[28px] shrink-0 items-center justify-center rounded-ds-full bg-ds-blue-100 text-label3-medium text-icon-brand-strong"
      >
        {initial}
      </span>
      <span className="truncate" title={person.name}>{person.name}</span>
    </div>
  )
}

export default function CorrectionListRow({ correction, showDocumentIcon = false }: { correction: Correction; showDocumentIcon?: boolean }) {
  const link = correctionLink(correction)
  const title = correction.title || '제목 없는 첨삭'
  const titleContent = showDocumentIcon ? (
    <span className="flex items-center gap-ds-8">
      <img src={worksheetIcon} alt="" className="size-[28px] shrink-0" />
      <span className="truncate">{title}</span>
    </span>
  ) : title

  return (
    <tr className="h-ds-60 border-b border-border-neutral-weak text-caption text-text-neutral-muted hover:bg-background-neutral-weak">
      <td className="p-0 pr-ds-12 text-body2-medium text-text-neutral-default">
        {link ? (
          <Link
            to={link.to}
            state={link.state}
            className="block truncate rounded-ds-small hover:text-text-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus"
            title={correction.status === 'draft' ? `${title} 이어서 첨삭하기` : `${title} 첨삭 결과 보기`}
          >
            {titleContent}
          </Link>
        ) : (
          <span className="block truncate text-text-neutral-subtle" title="아직 열 수 없는 학습지예요.">{titleContent}</span>
        )}
      </td>
      <td className="p-0">{statusLabels[correction.status]}</td>
      <td className="p-0"><PersonCell person={correction.student} /></td>
      <td className="p-0"><PersonCell person={correction.teacher} /></td>
      <td className="whitespace-nowrap p-0">
        <time dateTime={correction.savedAt}>{savedDate(correction.savedAt)}</time>
      </td>
    </tr>
  )
}
