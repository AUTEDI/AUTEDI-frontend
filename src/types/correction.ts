export type CorrectionStatus = 'draft' | 'completed'

export type CorrectionPerson = {
  id: string
  name: string
}

/** 홈·첨삭 이력 목록의 한 줄. 임시 저장(draft)이나 첨삭 완료(completed)한 학습지다. */
export type Correction = {
  id: string
  title: string
  status: CorrectionStatus
  student: CorrectionPerson
  teacher: CorrectionPerson
  /** 마지막으로 저장(임시 저장·첨삭 완료)한 시각(ISO) */
  savedAt: string
  /** 저장본을 읽기 전용으로 볼 수 있는지 */
  canView: boolean
  /** 마지막 임시 저장본부터 이어서 고칠 수 있는지(내가 올린 임시 저장 학습지) */
  canResume: boolean
}

export type CorrectionPage = {
  items: Correction[]
  total: number
  page: number
  totalPages: number
  hasNext: boolean
}
