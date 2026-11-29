export type TeacherStatus = 'ACTIVE' | 'INVITED' | 'RESIGNED'
export type TeacherAccountStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED' | 'RESIGNED'

export type Teacher = {
  id: string
  name: string
  email: string
  phoneNumber: string
  hireDate: string
  status: TeacherAccountStatus
}

export type TeacherListItem = Omit<Teacher, 'id' | 'status'> & {
  teacherId: string | null
  invitationId: string | null
  registered: boolean
  status: TeacherStatus
  monthlyCorrectionCount: number
  expiresAt: string
}

export type TeacherPage<T> = { items: T[]; total: number; page: number; size: number; totalPages: number; hasNext: boolean }
export type TeacherSearch = { keyword?: string; status?: TeacherStatus; page: number; size: number }
export type TeacherUpdate = { name?: string; phoneNumber?: string; hireDate?: string }
export type TeacherInvitation = { invitationId: string; name: string; email: string; expiresAt: string }
export type TeacherWorksheet = {
  id: string
  title: string
  studentId: string | null
  studentName: string
  studentDeleted: boolean
  saveStatus: 'UNSAVED' | 'TEMP_SAVED' | 'COMPLETED'
  firstSavedAt: string
  lastSavedAt: string
}
