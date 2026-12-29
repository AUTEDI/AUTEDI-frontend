import { useEffect, useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import errorIcon from '../../../assets/design-system/004b0.svg'
import checkIcon from '../../../assets/design-system/filter-check.svg'
import searchIcon from '../../../assets/design-system/search-default.svg'
import { filterStudents, studentDirectoryQuery, studentSearchQuery, type StudentOption } from './studentDirectory'

export type { StudentOption } from './studentDirectory'

export type StudentSearchFieldProps = {
  label: string
  /** 고른 학생. 이름을 다시 고치면 선택이 풀린다. */
  value: StudentOption | null
  onValueChange: (student: StudentOption | null) => void
  error?: string
}

/** 받아 둔 목록에서 못 찾았을 때 쓰는 서버 검색 대기 시간 */
const SEARCH_DELAY_MS = 150

/**
 * 학생 이름을 입력하면 우리 학원 학생을 찾아 아래 목록에서 고르게 한다.
 * 화면을 열 때 학원 학생 목록을 미리 받아 두고(앱 전체 조회 캐시), 입력할 때마다 서버를 부르지 않고 바로 거른다.
 * 받아 둔 목록에 없거나(화면을 연 뒤 추가된 학생 등), 목록을 아직 못 받았거나, 학생이 너무 많으면 서버 검색으로 찾는다.
 */
export default function StudentSearchField({ label, value, onValueChange, error }: StudentSearchFieldProps) {
  const id = useId()
  const listId = `${id}-list`
  const errorId = `${id}-error`
  const [query, setQuery] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const keyword = query.trim()
  // 목록을 못 받아도 입력할 때 서버 검색으로 찾을 수 있으므로 실패는 따로 보여주지 않는다.
  const directory = useQuery(studentDirectoryQuery())
  const local = directory.data?.complete ? directory.data : undefined
  const localResults = local ? filterStudents(local.items, keyword) : []
  // 받아 둔 목록에서 찾으면 바로 보여주고, 못 찾았을 때만 입력이 잠시 멈추면 서버에 한 번 더 물어본다.
  const needServer = localResults.length === 0
  const wantServer = needServer && open && Boolean(keyword) && keyword !== value?.name
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    if (!wantServer) return
    const timer = setTimeout(() => setDebounced(keyword), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [keyword, wantServer])
  const search = useQuery({ ...studentSearchQuery(keyword), enabled: wantServer && debounced === keyword })
  // 검색 결과는 그 검색어의 결과일 때만 보여주거나 고른다.
  const settled = debounced === keyword && !search.isFetching && (search.isSuccess || search.isError)
  const current = !needServer || settled
  const results = !needServer ? localResults : current ? search.data ?? [] : []
  // 받아 둔 목록이 있으면 추가 서버 검색이 실패해도 오류 대신 '일치하는 학생이 없어요'로 보여준다.
  const status: 'loading' | 'error' | 'idle' = !current ? 'loading' : !local && search.isError ? 'error' : 'idle'

  const choose = (student: StudentOption) => {
    onValueChange(student)
    setQuery(student.name)
    setOpen(false)
  }
  const showList = open && keyword.length > 0 && keyword !== value?.name

  return (
    <div className="relative flex w-full flex-col gap-ds-4">
      <label htmlFor={id} className="sr-only">{label}</label>
      <div
        className={`flex h-ds-40 items-center gap-ds-8 rounded-ds-small border border-solid bg-background-neutral-default px-ds-12 ${
          error ? 'border-border-accent-error' : 'border-border-neutral-default focus-within:border-border-neutral-disabled not-focus-within:hover:border-border-brand-default'
        }`}
      >
        <input
          id={id}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${results[active].id}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          value={query}
          placeholder="학생 이름을 입력해주세요."
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
            if (value) onValueChange(null)
          }}
          onFocus={() => setOpen(true)}
          // 목록 항목을 누르는 동안 닫히지 않도록 항목은 mousedown에서 기본 동작을 막는다.
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (!showList || event.nativeEvent.isComposing) return
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setActive((index) => Math.max(0, Math.min(index + 1, results.length - 1)))
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActive((index) => Math.max(index - 1, 0))
            } else if (event.key === 'Enter' && results[active]) {
              event.preventDefault()
              choose(results[active])
            } else if (event.key === 'Escape') {
              setOpen(false)
            }
          }}
          className="min-w-0 flex-1 bg-transparent font-sans text-label2-semibold text-text-neutral-default outline-none placeholder:text-text-neutral-subtle"
        />
        <img src={searchIcon} alt="" width={16} height={16} className="shrink-0" />
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${label} 검색 결과`}
          className="absolute top-[48px] left-0 z-10 flex w-full flex-col overflow-clip rounded-ds-medium border border-solid border-border-neutral-weak bg-background-neutral-default"
        >
          {status === 'loading' && results.length === 0 ? (
            <li className="px-ds-12 py-ds-10 text-label3-medium text-text-neutral-subtle">찾는 중이에요.</li>
          ) : status === 'error' ? (
            <li className="px-ds-12 py-ds-10 text-label3-medium text-text-accent-red">학생을 찾지 못했어요. 다시 입력해 주세요.</li>
          ) : results.length === 0 ? (
            <li className="px-ds-12 py-ds-10 text-label3-medium text-text-neutral-subtle">일치하는 학생이 없어요.</li>
          ) : (
            results.map((student, index) => {
              const highlighted = index === active
              return (
                <li
                  key={student.id}
                  id={`${listId}-${student.id}`}
                  role="option"
                  aria-selected={highlighted}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(student)}
                  className={`flex cursor-pointer items-center justify-between px-ds-12 py-ds-10 text-label3-medium ${
                    highlighted ? 'bg-background-neutral-weak text-text-neutral-default' : 'bg-background-neutral-default text-text-neutral-muted'
                  }`}
                >
                  <span>
                    {student.name}
                    {(student.grade || student.className) && (
                      <span className="ml-ds-4 text-text-neutral-subtle">{[student.grade, student.className].filter(Boolean).join(' ')}</span>
                    )}
                  </span>
                  {highlighted && (
                    <span aria-hidden="true" className="flex size-ds-16 items-center justify-center">
                      <img src={checkIcon} alt="" width={11.75} height={8.75} />
                    </span>
                  )}
                </li>
              )
            })
          )}
        </ul>
      )}

      {error && (
        <p id={errorId} role="alert" className="flex items-start gap-ds-4 font-sans text-[length:var(--unit-10)] leading-[var(--line-height-18)] text-text-accent-red">
          <img src={errorIcon} width="12" height="12" alt="" className="mt-[3px] shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
