import { getStudents } from '../../../apis/students'
import { ApiError } from '../../../apis/client'
import type { Student } from '../../../types/student'

/** 학생 선택 칸에서 쓰는 학생 정보 */
export type StudentOption = Pick<Student, 'id' | 'name' | 'grade' | 'className'>

export type StudentDirectory = {
  items: StudentOption[]
  /** 학원 학생을 모두 받았는지. 너무 많아 다 받지 못했으면 서버 검색을 쓴다. */
  complete: boolean
  loadedAt: number
}

const PAGE_SIZE = 100
const FALLBACK_PAGE_SIZE = 20
/** 이보다 많으면 미리 다 받지 않고 서버 검색으로 찾는다. */
const MAX_STUDENTS = 1000
/** 이 시간이 지난 목록은 보여주면서 뒤에서 새로 받는다. */
const FRESH_MS = 30_000

type Entry = { data?: StudentDirectory; loading?: Promise<StudentDirectory> }

/** 로그인 사용자 객체별 메모리 캐시. 새 로그인과 공유하지 않고 브라우저 저장소에도 남기지 않는다. */
const entries = new WeakMap<object, Entry>()

async function fetchAll(): Promise<StudentDirectory> {
  let size = PAGE_SIZE
  const items: StudentOption[] = []
  for (let page = 0; items.length < MAX_STUDENTS; page += 1) {
    let list
    try {
      list = await getStudents({ page, size })
    } catch (error) {
      // 서버가 큰 페이지 크기를 받지 않으면 목록 화면과 같은 크기로 다시 받는다.
      if (page === 0 && size !== FALLBACK_PAGE_SIZE && error instanceof ApiError && error.status === 400) {
        size = FALLBACK_PAGE_SIZE
        page = -1
        continue
      }
      throw error
    }
    items.push(...list.items.map(({ id, name, grade, className }) => ({ id, name, grade, className })))
    if (!list.hasNext) return { items, complete: true, loadedAt: Date.now() }
  }
  return { items, complete: false, loadedAt: Date.now() }
}

/** 지금 가진 학생 목록. 없으면 undefined. */
export function peekStudentDirectory(owner: object | null): StudentDirectory | undefined {
  return owner ? entries.get(owner)?.data : undefined
}

/** 서버 검색으로 새로 찾은 학생을 받아 둔 목록에 더한다. 목록이 없으면 그대로 둔다. */
export function addToStudentDirectory(owner: object | null, students: StudentOption[]): StudentDirectory | undefined {
  const entry = owner ? entries.get(owner) : undefined
  if (!entry?.data) return undefined
  const known = new Set(entry.data.items.map(student => student.id))
  const added = students.filter(student => !known.has(student.id)).map(({ id, name, grade, className }) => ({ id, name, grade, className }))
  if (added.length) entry.data = { ...entry.data, items: [...entry.data.items, ...added] }
  return entry.data
}

/** 학생 목록을 받아 둔다. 같은 사용자가 동시에 불러도 요청은 한 번만 보낸다. */
export function loadStudentDirectory(owner: object | null): Promise<StudentDirectory> {
  if (!owner) return Promise.reject(new ApiError('로그인이 필요해요.'))
  const entry = entries.get(owner) ?? {}
  entries.set(owner, entry)
  if (entry.data && Date.now() - entry.data.loadedAt < FRESH_MS) return Promise.resolve(entry.data)
  entry.loading ??= fetchAll()
    .then(data => {
      entry.data = data
      return data
    })
    .finally(() => {
      entry.loading = undefined
    })
  return entry.loading
}

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
const SPLIT: Record<string, [string, string]> = {
  'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'],
}

function syllable(char: string | undefined) {
  const code = char ? char.charCodeAt(0) - 0xac00 : -1
  if (code < 0 || code > 11171) return null
  return { cho: CHO[Math.floor(code / 588)], jung: Math.floor((code % 588) / 28), jong: JONG[code % 28] }
}

/** 검색어 한 글자가 이름 한 글자(필요하면 다음 글자까지)와 맞는지 본다. */
function charMatches(query: string, name: string, next: string | undefined, last: boolean): boolean {
  if (query === name) return true
  const target = syllable(name)
  if (!target) return false
  // 초성만 입력했을 때: ㄱㅁㅈ → 김민준
  if (CHO.includes(query)) return target.cho === query
  // 마지막 글자는 아직 조합 중일 수 있다: 김미 → 김민준, 김믽 → 김민준, 김민 → 김미나
  const typed = syllable(query)
  if (!last || !typed || typed.cho !== target.cho || typed.jung !== target.jung) return false
  if (!typed.jong) return true
  if (typed.jong === target.jong) return true
  const following = syllable(next)
  if (!target.jong) return following?.cho === typed.jong
  const parts = SPLIT[typed.jong]
  return Boolean(parts && parts[0] === target.jong && following?.cho === parts[1])
}

/** 이름에서 검색어가 시작하는 위치. 없으면 -1. */
function matchIndex(name: string, keyword: string): number {
  const chars = [...name.toLowerCase()]
  const query = [...keyword.toLowerCase()]
  for (let start = 0; start + query.length <= chars.length; start += 1) {
    if (query.every((char, index) => charMatches(char, chars[start + index], chars[start + index + 1], index === query.length - 1))) return start
  }
  return -1
}

/** 받아 둔 목록에서 이름으로 찾는다. 이름 앞부분이 맞는 학생을 먼저 보여준다. */
export function filterStudents(items: StudentOption[], keyword: string, limit = 20): StudentOption[] {
  const query = keyword.replace(/\s+/g, '')
  if (!query) return []
  return items
    .map(student => ({ student, at: matchIndex(student.name.replace(/\s+/g, ''), query) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => Number(a.at > 0) - Number(b.at > 0) || a.student.name.localeCompare(b.student.name, 'ko'))
    .slice(0, limit)
    .map(({ student }) => student)
}
