import { queryOptions } from '@tanstack/react-query'
import { getStudents } from '../../../apis/students'
import { ApiError } from '../../../apis/client'
import { queryClient } from '../../../queries/queryClient'
import { PAGE_SIZE as LIST_PAGE_SIZE, queryKeys, studentListQuery } from '../../../queries/queries'
import type { Student } from '../../../types/student'

/** 학생 선택 칸에서 쓰는 학생 정보 */
export type StudentOption = Pick<Student, 'id' | 'name' | 'grade' | 'className'>

export type StudentDirectory = {
  items: StudentOption[]
  /** 학원 학생을 모두 받았는지. 너무 많아 다 받지 못했으면 서버 검색을 쓴다. */
  complete: boolean
}

const PAGE_SIZE = 100
/** 이보다 많으면 미리 다 받지 않고 서버 검색으로 찾는다. */
const MAX_STUDENTS = 1000

const toOption = ({ id, name, grade, className }: StudentOption): StudentOption => ({ id, name, grade, className })

async function fetchAll(signal: AbortSignal): Promise<StudentDirectory> {
  let size = PAGE_SIZE
  const items: StudentOption[] = []
  for (let page = 0; items.length < MAX_STUDENTS; page += 1) {
    let list
    try {
      list = await getStudents({ page, size }, signal)
    } catch (error) {
      // 서버가 큰 페이지 크기를 받지 않으면 목록 화면과 같은 크기로 다시 받는다.
      if (page === 0 && size !== LIST_PAGE_SIZE && error instanceof ApiError && error.status === 400) {
        size = LIST_PAGE_SIZE
        page = -1
        continue
      }
      throw error
    }
    items.push(...list.items.map(toOption))
    if (!list.hasNext) return { items, complete: true }
  }
  return { items, complete: false }
}

/** 학생 관리 화면에서 이미 받은 전체 목록(조건 없음)이 한 번에 다 들어 있으면 그것을 먼저 쓴다. */
function fromStudentList(): StudentDirectory | undefined {
  const listKey = studentListQuery({ page: 0, size: LIST_PAGE_SIZE }).queryKey
  // 학생을 등록·수정해 무효화된 목록은 이전 정보이므로 쓰지 않고 새로 받는다.
  if (queryClient.getQueryState(listKey)?.isInvalidated) return undefined
  const pages = queryClient.getQueryData(listKey)?.pages
  if (!pages?.length || pages.at(-1)!.hasNext) return undefined
  return { items: pages.flatMap(page => page.items).map(toOption), complete: true }
}

/**
 * 학생 선택 칸이 미리 받아 두는 학원 학생 전체 목록.
 * 학생 목록과 같은 캐시(queryKeys.students 아래)에 있어 학생을 등록·수정하면 함께 새로 받는다.
 */
export const studentDirectoryQuery = () => queryOptions({
  queryKey: queryKeys.studentDirectory,
  queryFn: ({ signal }) => fetchAll(signal),
  initialData: fromStudentList,
  initialDataUpdatedAt: () => queryClient.getQueryState(studentListQuery({ page: 0, size: LIST_PAGE_SIZE }).queryKey)?.dataUpdatedAt,
})

/** 받아 둔 목록에 없어 서버에서 이름으로 찾는다. 찾은 학생은 받아 둔 목록에도 넣어 다음부터 바로 찾게 한다. */
export const studentSearchQuery = (keyword: string) => queryOptions({
  queryKey: queryKeys.studentSearch(keyword),
  queryFn: async ({ signal }) => {
    const { items } = await getStudents({ keyword, page: 0, size: LIST_PAGE_SIZE }, signal)
    const found = items.map(toOption)
    const key = queryKeys.studentDirectory
    const directory = queryClient.getQueryData<StudentDirectory>(key)
    if (directory && found.length) {
      const known = new Set(directory.items.map(student => student.id))
      const added = found.filter(student => !known.has(student.id))
      // 받은 시각은 그대로 두어, 원래 목록이 오래되면 새로 받게 한다.
      if (added.length) queryClient.setQueryData(key, { ...directory, items: [...directory.items, ...added] }, { updatedAt: queryClient.getQueryState(key)?.dataUpdatedAt })
    }
    return found
  },
})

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
