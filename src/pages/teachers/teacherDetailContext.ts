import { useOutletContext } from 'react-router'
import type { Teacher } from '../../types/teacher'

export type TeacherDetailContext = { teacher: Teacher }
export const useTeacherDetail = () => useOutletContext<TeacherDetailContext>()
