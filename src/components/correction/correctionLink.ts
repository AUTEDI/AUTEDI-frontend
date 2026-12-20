import type { Correction } from '../../types/correction'

/** 검토 화면에 넘기는 state. resume이면 열 때 마지막 임시 저장본으로 되돌려 이어쓴다. */
export type ReviewLocationState = { resume?: boolean }

/**
 * 목록에서 학습지를 눌렀을 때 갈 곳.
 * 이어쓰기할 수 있는 임시 저장 학습지는 검토 화면에서 이어쓰고, 첨삭 완료 학습지는 검토 화면이 읽기 전용으로 연다.
 * 둘 다 아니면(준비 중이거나 연결된 학생이 삭제됨) 열 수 없다.
 */
export function correctionLink(correction: Correction): { to: string; state?: ReviewLocationState } | null {
  if (correction.canResume) return { to: `/corrections/review/${correction.id}`, state: { resume: true } }
  if (correction.status === 'completed' && correction.canView) return { to: `/corrections/review/${correction.id}` }
  return null
}
