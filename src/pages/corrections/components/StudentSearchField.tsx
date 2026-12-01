import { useEffect, useId, useState } from 'react'
import { getStudents } from '../../../apis/students'
import errorIcon from '../../../assets/design-system/004b0.svg'
import checkIcon from '../../../assets/design-system/filter-check.svg'
import searchIcon from '../../../assets/design-system/search-default.svg'
import type { Student } from '../../../types/student'

/** 학생 선택 칸에서 쓰는 학생 정보 */
export type StudentOption = Pick<Student, 'id' | 'name' | 'grade' | 'className'>

export type StudentSearchFieldProps = {
  label: string
  /** 고른 학생. 이름을 다시 고치면 선택이 풀린다. */
  value: StudentOption | null
  onValueChange: (student: StudentOption | null) => void
  error?: string
}

const SEARCH_DELAY_MS = 250

/** 학생 이름을 입력하면 우리 학원 학생을 찾아 아래 목록에서 고르게 한다. */
export default function StudentSearchField({ label, value, onValueChange, error }: StudentSearchFieldProps) {
  const id = useId()
  const listId = `${id}-list`
  const errorId = `${id}-error`
  const [query, setQuery] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  // 검색 결과는 그 결과를 받은 검색어와 함께 둔다. 검색어가 바뀌면 새 결과가 올 때까지 이전 결과를 보여주거나 고르지 않는다.
  const [found, setFound] = useState<{ keyword: string; items: StudentOption[]; failed: boolean }>({ keyword: '', items: [], failed: false })
  const [active, setActive] = useState(0)
  const keyword = query.trim()
  const current = found.keyword === keyword
  const results = current ? found.items : []
  const status: 'loading' | 'error' | 'idle' = !current ? 'loading' : found.failed ? 'error' : 'idle'

  // 입력이 잠시 멈추면 검색한다. 이미 고른 학생 이름 그대로면 다시 찾지 않는다.
  useEffect(() => {
    if (!open || !keyword || keyword === value?.name) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      getStudents({ keyword, page: 0, size: 20 }, controller.signal)
        .then(({ items }) => {
          setFound({ keyword, items, failed: false })
          setActive(0)
        })
        .catch(() => {
          if (!controller.signal.aborted) setFound({ keyword, items: [], failed: true })
        })
    }, SEARCH_DELAY_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [keyword, open, value?.name])

  const choose = (student: StudentOption) => {
    onValueChange(student)
    setQuery(student.name)
    setOpen(false)
  }
  const showList = open && keyword.length > 0 && keyword !== value?.name

  return (
    <div className="relative flex w-[240px] max-w-full flex-col gap-ds-4">
      <label htmlFor={id} className="sr-only">{label}</label>
      <div
        className={`flex h-ds-40 items-center gap-ds-8 rounded-ds-small border border-solid bg-background-neutral-default px-ds-12 ${
          error ? 'border-border-accent-error' : 'border-border-neutral-default focus-within:border-border-neutral-disabled'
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
              setActive((index) => Math.min(index + 1, results.length - 1))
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
