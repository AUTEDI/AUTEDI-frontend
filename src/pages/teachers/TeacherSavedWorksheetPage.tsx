import { useParams } from 'react-router'
import SavedWorksheetView from '../../components/correction/SavedWorksheetView'
import { useTeacherDetail } from './teacherDetailContext'

export default function TeacherSavedWorksheetPage() {
  const { teacher } = useTeacherDetail()
  const { worksheetId = '' } = useParams()
  return /^[1-9]\d*$/.test(worksheetId) && Number.isSafeInteger(Number(worksheetId)) ? <SavedWorksheetView key={worksheetId} scope={`teacher:${teacher.id}`} worksheetId={Number(worksheetId)} backTo={`/teachers/${teacher.id}`} /> : <p role="alert" className="text-body1-medium text-text-accent-red">올바른 첨삭 결과물 주소가 아니에요.</p>
}
