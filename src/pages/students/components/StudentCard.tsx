import ManagementCard from '../../../components/common/ManagementCard'
import { prefetchStudent } from '../../../queries/prefetch'
import type { Student } from '../../../types/student'
import { formatStudentGrade } from '../studentFilters'

export default function StudentCard({ student }: { student: Student }) {
  return <ManagementCard name={student.name} to={`/students/${student.id}`} label={`${student.name} 학생 상세 보기`} onPrefetch={() => prefetchStudent(student.id)}
    description={<span className="truncate">{formatStudentGrade(student.grade)} · {student.className || '반 미배정'}</span>} />
}
