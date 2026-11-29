import { Link } from 'react-router'
import type { Student } from '../../../types/student'
import { formatStudentGrade } from '../studentFilters'

export default function StudentCard({ student }: { student: Student }) {
  return (
    <Link to={`/students/${student.id}`} aria-label={`${student.name} 학생 상세 보기`} className="group flex min-w-0 items-center gap-ds-20 overflow-hidden rounded-ds-large border border-border-neutral-weak bg-background-neutral-weak p-ds-20 hover:bg-background-neutral-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus">
      <span aria-hidden="true" className="flex size-ds-48 shrink-0 items-center justify-center rounded-ds-full bg-ds-blue-100 text-h3 text-icon-brand-strong group-hover:bg-icon-brand-muted">
        {Array.from(student.name.trim())[0] ?? '?'}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-ds-4">
        <h2 className="truncate text-h3 text-text-neutral-default" title={student.name}>{student.name}</h2>
        <p className="truncate text-label2-medium text-text-neutral-subtle">
          {formatStudentGrade(student.grade)} · {student.className || '반 미배정'}
        </p>
      </div>
    </Link>
  )
}
