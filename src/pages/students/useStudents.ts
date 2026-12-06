import { useInfiniteQuery } from '@tanstack/react-query'
import { useState } from 'react'
import useAcademySettings from '../../hooks/useAcademySettings'
import { invalidateStudentLists } from '../../queries/invalidate'
import { studentListQuery } from '../../queries/queries'
import { errorMessage } from '../../queries/useApiQuery'
import type { StudentList } from '../../types/student'
import { formatStudentGrade, toStudentSearchParams, type StudentFilters } from './studentFilters'

const merge = (values: string[], next: string[]) => [...new Set([...values, ...next])]

export default function useStudents(filters: StudentFilters) {
  const settings = useAcademySettings()
  const query = useInfiniteQuery(studentListQuery(toStudentSearchParams(filters)))
  const { data, isFetching, isPlaceholderData, isFetchingNextPage, isFetchNextPageError, hasNextPage } = query

  // 받은 페이지를 이어 붙이고, 페이지 사이에 학생이 추가·삭제돼 겹친 항목은 한 번만 보여준다.
  const pages = data?.pages
  const last = pages?.at(-1)
  const list: StudentList | undefined = pages && last
    ? { ...last, items: [...new Map(pages.flatMap(page => page.items).map(student => [student.id, student])).values()] }
    : undefined

  // 학년·반 필터 선택지는 지금까지 본 학생들의 값도 모아 둔다(설정에서 빠졌지만 학생에게 남은 값).
  // 새 페이지 묶음을 받았을 때만 렌더링 중에 한 번 반영한다(React 권장 패턴, effect 없이).
  const [known, setKnown] = useState<{ pages?: unknown; grades: string[]; classes: string[] }>({ grades: [], classes: [] })
  if (pages && list && known.pages !== pages) {
    setKnown(previous => ({
      pages,
      grades: merge(previous.grades, list.items.map(student => student.grade)),
      classes: merge(previous.classes, list.items.map(student => student.className).filter(Boolean)),
    }))
  }

  const fetchFailed = query.isError && !isFetching
  const firstPageFailed = fetchFailed && !isFetchNextPageError
  const configuredGrades = settings.data?.grades.filter(grade => grade.enabled).map(grade => grade.name) ?? []
  const gradeOptions = merge(configuredGrades, known.grades).map(grade => ({ value: grade, label: formatStudentGrade(grade) }))
  const classOptions = merge(settings.data?.classes.map(item => item.name) ?? [], known.classes).sort((a, b) => a.localeCompare(b, 'ko')).map(className => ({ value: className, label: className }))

  return {
    list,
    error: firstPageFailed ? errorMessage(query.error, '학생 목록을 불러오지 못했어요.') : undefined,
    isLoading: !list && !firstPageFailed,
    // 조건을 바꿔 이전 결과를 보여주는 중이거나, 실패 뒤 다시 불러오는 중
    isRefreshing: Boolean(list) && (isPlaceholderData || (isFetching && !isFetchingNextPage && query.isError)),
    canLoadMore: Boolean(list) && !isPlaceholderData && !firstPageFailed,
    gradeOptions, classOptions,
    optionsError: settings.error, reloadOptions: settings.reload,
    isLoadingMore: isFetchingNextPage,
    moreError: fetchFailed && isFetchNextPageError ? errorMessage(query.error, '다음 학생 목록을 불러오지 못했어요.') : '',
    loadMore: async () => {
      if (!hasNextPage || isFetching || isPlaceholderData) return
      await query.fetchNextPage()
    },
    reload: () => { void query.refetch() },
    invalidate: invalidateStudentLists,
  }
}
