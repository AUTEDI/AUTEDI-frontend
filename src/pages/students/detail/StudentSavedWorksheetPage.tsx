import { useParams } from 'react-router'
import SavedWorksheetView from '../../../components/correction/SavedWorksheetView'
import { useStudentDetail } from './studentDetailContext'

export default function StudentSavedWorksheetPage() {
  const { student } = useStudentDetail()
  const { worksheetId = '' } = useParams()
  return /^[1-9]\d*$/.test(worksheetId) && Number.isSafeInteger(Number(worksheetId)) ? <SavedWorksheetView key={worksheetId} scope={`student:${student.id}`} studentId={student.id} studentName={student.name} worksheetId={Number(worksheetId)} backTo={`/students/${student.id}/worksheets`} /> : <p role="alert" className="text-body1-medium text-text-accent-red">올바른 첨삭 결과물 주소가 아니에요.</p>
}
