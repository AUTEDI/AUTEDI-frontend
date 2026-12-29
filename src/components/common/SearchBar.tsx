import { useId } from 'react'
import errorIcon from '../../assets/design-system/004b0.svg'
import searchDefault from '../../assets/design-system/search-default.svg'
import searchActive from '../../assets/design-system/search-active.svg'

export type SearchBarProps = {
  value: string
  onValueChange: (value: string) => void
  onSearch: () => void
  label?: string
  placeholder?: string
  className?: string
  maxLength?: number
  /** 있으면 빨간 테두리와 함께 검색창 아래에 보여준다. */
  error?: string
  disabled?: boolean
}

export default function SearchBar({
  value,
  onValueChange,
  onSearch,
  label = '검색',
  placeholder = '검색어를 입력해주세요.',
  className = '',
  maxLength,
  error,
  disabled = false,
}: SearchBarProps) {
  const id = useId()
  const errorId = `${id}-error`
  const showError = Boolean(error) && !disabled
  const activeIcon = Boolean(value) || showError
  const stateClasses = disabled
    ? 'border-border-neutral-disabled bg-background-neutral-disabled'
    : showError
      ? 'border-border-accent-error bg-background-neutral-default'
      : `bg-background-neutral-default focus-within:border-border-neutral-disabled not-focus-within:hover:border-border-brand-default ${value ? 'border-border-neutral-disabled' : 'border-border-neutral-default'}`

  return (
    <form
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        if (!disabled) onSearch()
      }}
      className={`flex w-[400px] max-w-full flex-col gap-ds-4 ${className}`}
    >
      <div className={`group flex h-ds-40 items-center gap-ds-8 rounded-ds-small border border-solid px-ds-12 ${stateClasses}`}>
        <label htmlFor={id} className="sr-only">{label}</label>
        <input
          id={id}
          type="search"
          maxLength={maxLength}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? errorId : undefined}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault()
          }}
          className="min-w-0 flex-1 appearance-none bg-transparent font-sans text-label2-semibold text-text-neutral-default caret-text-brand-strong outline-none placeholder:text-text-neutral-subtle disabled:cursor-not-allowed disabled:text-text-neutral-subtle [&::-webkit-search-cancel-button]:hidden"
        />
        {!disabled && (
          <button
            type="submit"
            aria-label="검색 실행"
            className="flex size-ds-16 shrink-0 cursor-pointer items-center justify-center rounded-ds-small focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus"
          >
            <img src={activeIcon ? searchActive : searchDefault} alt="" className={activeIcon ? '' : 'group-hover:hidden'} />
            {!activeIcon && <img src={searchActive} alt="" className="hidden group-hover:block" />}
          </button>
        )}
      </div>
      {showError && (
        <p id={errorId} role="alert" className="flex items-start gap-ds-4 font-sans text-[length:var(--unit-10)] leading-[var(--line-height-18)] text-text-accent-red">
          <img src={errorIcon} width="12" height="12" alt="" className="mt-[3px] shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </form>
  )
}
