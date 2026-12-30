import { useLocation, useSearchParams } from 'react-router'
import { useStudentDetail } from './studentDetailContext'
import GrowthComparison from './GrowthComparison'
import GrowthHistory from './GrowthHistory'
import StudentInsights from './StudentInsights'

export default function StudentGrowthPage() {
  const { student } = useStudentDetail()
  const { state } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  if (searchParams.get('view') === 'chart') {
    return <GrowthHistory key={student.id} studentId={student.id} onBack={() => setSearchParams({}, { state })} />
  }
  return <div key={student.id} className="grid grid-cols-[minmax(0,428fr)_minmax(0,560fr)] gap-ds-36 max-xl:grid-cols-1">
    <StudentInsights studentId={student.id} />
    <GrowthComparison studentId={student.id} />
  </div>
}
