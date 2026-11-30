import { useCallback, useEffect, useRef, useState } from 'react'
import { getStudents } from '../../apis/students'
import { useAuthStore } from '../../stores/useAuthStore'
import type { AuthUser } from '../../types/auth'
import type { Student, StudentList, StudentSearchParams } from '../../types/student'
import { formatStudentGrade, toStudentSearchParams, type StudentFilters } from './studentFilters'
import { studentListCache } from './studentListCache'
import useAcademySettings from '../../hooks/useAcademySettings'

type Resource = { owner: AuthUser | null; key: string; query: string; list?: StudentList; error?: string }

export default function useStudents(filters: StudentFilters) {
  const settings = useAcademySettings()
  const user = useAuthStore(state => state.user)
  const [revision, setRevision] = useState(0)
  const queryKey = JSON.stringify(toStudentSearchParams(filters))
  const requestKey = JSON.stringify([toStudentSearchParams(filters), revision])
  const [resource, setResource] = useState<Resource>(() => ({ owner: user, key: '', query: queryKey, list: studentListCache.get(user, queryKey) }))
  const [more, setMore] = useState({ key: '', busy: false, error: '' })
  const [known, setKnown] = useState(() => ({ owner: user, grades: [] as string[], classes: [] as string[] }))
  const nextRequest = useRef<AbortController | null>(null)
  const sameOwner = resource.owner === user
  const settled = sameOwner && resource.key === requestKey
  const cached = studentListCache.get(user, queryKey)
  // 조회 중에는 같은 검색의 캐시나 직전 결과를 유지한다.
  const list = settled ? resource.list : cached ?? (sameOwner ? resource.list : undefined)
  const error = settled ? resource.error : undefined
  const isRefreshing = !settled && Boolean(list)
  const canLoadMore = settled && resource.query === queryKey && !error

  const rememberOptions = useCallback((students: Student[]) => {
    setKnown(previous => ({
      owner: user,
      grades: [...new Set([...(previous.owner === user ? previous.grades : []), ...students.map(student => student.grade)])],
      classes: [...new Set([...(previous.owner === user ? previous.classes : []), ...students.map(student => student.className).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'ko')),
    }))
  }, [user])

  useEffect(() => {
    const controller = new AbortController()
    const [params] = JSON.parse(requestKey) as [StudentSearchParams, number]
    const query = JSON.stringify(params)
    void getStudents(params, controller.signal).then(result => {
      if (controller.signal.aborted) return
      studentListCache.set(user, query, result)
      setResource({ owner: user, key: requestKey, query, list: result })
      setMore({ key: requestKey, busy: false, error: '' })
      rememberOptions(result.items)
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        const previousCached = studentListCache.get(user, query)
        setResource(previous => ({
          owner: user, key: requestKey,
          query: previousCached ? query : previous.owner === user ? previous.query : query,
          list: previousCached ?? (previous.owner === user ? previous.list : undefined),
          error: cause instanceof Error ? cause.message : '학생 목록을 불러오지 못했어요.',
        }))
        setMore({ key: requestKey, busy: false, error: '' })
      }
    })
    return () => {
      controller.abort()
      nextRequest.current?.abort()
      nextRequest.current = null
    }
  }, [requestKey, user, rememberOptions])

  async function loadMore() {
    if (!canLoadMore || !list?.hasNext || nextRequest.current) return
    const controller = new AbortController()
    nextRequest.current = controller
    setMore({ key: requestKey, busy: true, error: '' })
    try {
      const result = await getStudents(toStudentSearchParams(filters, list.page + 1), controller.signal)
      if (controller.signal.aborted) return
      setResource(previous => {
        if (previous.owner !== user || previous.key !== requestKey || !previous.list) return previous
        const items = [...new Map([...previous.list.items, ...result.items].map(student => [student.id, student])).values()]
        return { owner: user, key: requestKey, query: queryKey, list: { ...result, items } }
      })
      rememberOptions(result.items)
      setMore({ key: requestKey, busy: false, error: '' })
    } catch (cause) {
      if (!controller.signal.aborted) setMore({ key: requestKey, busy: false, error: cause instanceof Error ? cause.message : '다음 학생 목록을 불러오지 못했어요.' })
    } finally {
      if (nextRequest.current === controller) nextRequest.current = null
    }
  }

  const grades = [...new Set([...(known.owner === user ? known.grades : []), ...(list?.items.map(student => student.grade) ?? [])])]
  const classes = [...new Set([...(known.owner === user ? known.classes : []), ...(list?.items.map(student => student.className).filter(Boolean) ?? [])])]
  const configuredGrades = settings.data?.grades.filter(grade => grade.enabled).map(grade => grade.name) ?? []
  const gradeOptions = [...new Set([...configuredGrades, ...grades])].map(grade => ({ value: grade, label: formatStudentGrade(grade) }))
  const classOptions = [...new Set([...(settings.data?.classes.map(item => item.name) ?? []), ...classes])].sort((a, b) => a.localeCompare(b, 'ko')).map(className => ({ value: className, label: className }))

  return {
    list, error, isLoading: !settled && !list, isRefreshing, canLoadMore, gradeOptions, classOptions,
    optionsError: settings.error, reloadOptions: settings.reload,
    isLoadingMore: more.key === requestKey && more.busy,
    moreError: more.key === requestKey ? more.error : '',
    loadMore, reload: () => setRevision(previous => previous + 1),
    invalidate: () => studentListCache.invalidate(user),
  }
}
