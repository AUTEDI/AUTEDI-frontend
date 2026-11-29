import type { StudentList } from '../../types/student'

/** 로그인 사용자 객체별 메모리 캐시. 새 로그인에는 공유하지 않고 브라우저 저장소에도 기록하지 않는다. */
export function createStudentListCache(limit = 20) {
  const sessions = new WeakMap<object, Map<string, StudentList>>()
  return {
    get(owner: object | null, query: string): StudentList | undefined {
      return owner ? sessions.get(owner)?.get(query) : undefined
    },
    set(owner: object | null, query: string, list: StudentList) {
      if (!owner) return
      const entries = sessions.get(owner) ?? new Map<string, StudentList>()
      entries.delete(query)
      entries.set(query, list)
      if (entries.size > limit) entries.delete(entries.keys().next().value!)
      sessions.set(owner, entries)
    },
    invalidate(owner: object | null) {
      if (owner) sessions.delete(owner)
    },
  }
}

export const studentListCache = createStudentListCache()
