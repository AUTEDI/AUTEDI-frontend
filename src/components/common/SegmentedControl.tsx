import { useId, useState } from 'react'

export type SegmentedControlOption<T extends string = string> = {
  value: T
  label: string
  disabled?: boolean
}

export type SegmentedControlProps<T extends string = string> = {
  /** 스크린리더용 그룹 이름 */
  label: string
  options?: readonly SegmentedControlOption<T>[]
  value?: T
  defaultValue?: T
  onValueChange?: (value: T) => void
  /** form 제출 시 사용할 이름 */
  name?: string
  disabled?: boolean
  /** true면 감싸는 칸의 폭을 다 채운다(기본은 디자인 폭 240px) */
  fullWidth?: boolean
  className?: string
}

const defaultOptions = [
  { value: 'standard', label: 'Standard' },
  { value: 'advanced', label: 'Advanced' },
] as const satisfies readonly SegmentedControlOption[]

export default function SegmentedControl<T extends string = string>({
  label,
  options = defaultOptions as unknown as readonly SegmentedControlOption<T>[],
  value,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) {
  const generatedName = useId()
  const groupName = name ?? generatedName
  const [internalValue, setInternalValue] = useState<T | undefined>(defaultValue ?? options[0]?.value)
  const selectedValue = value ?? internalValue

  function select(nextValue: T) {
    if (value === undefined) setInternalValue(nextValue)
    onValueChange?.(nextValue)
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`flex ${fullWidth ? 'w-full' : 'w-[240px]'} max-w-full items-center justify-center gap-ds-4 overflow-clip rounded-ds-medium border border-solid border-border-neutral-default bg-background-neutral-default p-ds-4 ${className}`}
    >
      {options.map(option => {
        const isSelected = option.value === selectedValue
        const isDisabled = disabled || option.disabled

        return (
          <label
            key={option.value}
            className={[
              // 가운데 정렬이라 넓을 때 모양은 같고, 폭이 줄어도 글자가 잘리지 않게 좌우 여백은 작게 둔다.
              'flex min-w-px flex-1 items-center justify-center overflow-clip px-ds-8 py-ds-8',
              'font-sans tracking-[var(--letter-spacing-normal)] whitespace-nowrap',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-border-brand-focus',
              isSelected
                ? 'rounded-ds-small bg-background-neutral-secondary text-label2-semibold text-text-neutral-inverse'
                : 'rounded-ds-medium bg-background-neutral-default text-label2-medium text-text-neutral-muted',
              isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            ].join(' ')}
          >
            <input
              type="radio"
              name={groupName}
              value={option.value}
              checked={isSelected}
              disabled={isDisabled}
              onChange={() => select(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        )
      })}
    </div>
  )
}
