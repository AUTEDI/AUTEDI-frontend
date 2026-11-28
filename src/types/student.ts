export type Student = {
  id: string
  name: string
  grade: string
  className: string
  studentPhone: string
  guardianPhone: string
}

export type StudentDraft = Omit<Student, 'id'>

export type StudentCreateRequest = {
  name: string
  grade: string
  className?: string
  studentPhone: string
  guardianPhone: string
  confirmDuplicate: boolean
}

export type StudentSearchParams = {
  keyword?: string
  grade?: string
  className?: string
  unassigned?: boolean
  page: number
  size: number
}

export type StudentList = {
  items: Student[]
  total: number
  page: number
  size: number
  totalPages: number
  hasNext: boolean
}

export type DuplicateStudentCandidate = Pick<Student, 'id' | 'name' | 'grade' | 'className'>
