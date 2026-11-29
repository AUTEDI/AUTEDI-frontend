import type { ComponentPropsWithRef } from 'react'

export type GNBProps = Omit<ComponentPropsWithRef<'header'>, 'children'> & {
  academyName?: string
  userName?: string
}

/** 이름의 첫 글자. 한자 확장·이모지처럼 두 코드 단위로 된 글자도 반으로 자르지 않게 문자소(보이는 글자) 단위로 자른다. */
function firstCharacter(name: string) {
  const trimmed = name.trim()
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(trimmed)[Symbol.iterator]().next().value?.segment ?? ''
  }
  return Array.from(trimmed)[0] ?? ''
}

export default function GNB({
  academyName = '학원명',
  userName = '접속자명',
  className = '',
  'aria-label': ariaLabel = '사용자 정보',
  ...props
}: GNBProps) {
  return (
    <header
      {...props}
      aria-label={ariaLabel}
      className={`sticky top-0 z-20 flex h-ds-60 w-full shrink-0 items-center justify-end border-b border-solid border-border-neutral-weak bg-background-neutral-default px-ds-32 font-sans ${className}`}
    >
      <div className="flex min-w-0 max-w-full items-center gap-ds-8">
        {/* 사용자 아바타: 이름 첫 글자 */}
        <span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center overflow-clip rounded-ds-full bg-ds-gray-200 text-caption text-ds-gray-800">
          {firstCharacter(userName)}
        </span>
        <p className="flex min-w-0 items-center gap-ds-4 text-label2-medium text-text-neutral-muted">
          <span className="min-w-0 truncate" title={academyName}>
            <span className="sr-only">학원: </span>
            {academyName}
          </span>
          <span aria-hidden="true" className="shrink-0 text-text-neutral-subtle">|</span>
          <span className="min-w-0 truncate" title={userName}>
            <span className="sr-only">접속자: </span>
            {userName}
          </span>
        </p>
      </div>
    </header>
  )
}
