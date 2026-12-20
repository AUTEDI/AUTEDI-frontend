import { useOutletContext } from 'react-router'
import type { Student } from '../../../types/student'
export type StudentDetailContext = { student: Student; onStudentSaved: (student: Student) => void }
export function useStudentDetail() { return useOutletContext<StudentDetailContext>() }
