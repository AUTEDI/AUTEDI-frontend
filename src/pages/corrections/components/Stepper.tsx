import { Fragment } from 'react'
import { SIDE_PANEL_WIDTH_CLASS } from './correctionSizes'

const STEPS = ['파일 업로드', '파일 확인', 'AI 첨삭 생성', '첨삭 검토'] as const

export type StepperProps = {
  /** 현재 단계 (1부터 시작) */
  current: 1 | 2 | 3 | 4
  className?: string
}

/** AI 첨삭 흐름의 4단계 표시 */
export default function Stepper({ current, className = '' }: StepperProps) {
  return (
    // 폭은 오른쪽 패널과 같다. 라벨은 동그라미(36px)보다 넓어 양옆으로 넘치므로, 첫·마지막 라벨 글자 끝이
    // 이 상자 끝에 오도록 넘치는 만큼(라벨 폭 - 36px의 절반)만 안쪽 여백을 둔다. em은 라벨 글자 크기다.
    // 라벨 폭: '파일 업로드' 약 4.56em, '첨삭 검토' 약 3.7em(Pretendard). 단계 이름을 바꾸면 이 값도 같이 바꾼다.
    <div className={`flex max-w-full flex-col gap-ds-8 pr-[calc((3.7em-36px)/2)] pl-[calc((4.56em-36px)/2)] font-sans text-label3-medium ${SIDE_PANEL_WIDTH_CLASS} ${className}`}>
      <div aria-hidden="true" className="flex w-full items-center">
        {STEPS.map((step, index) => {
          const active = index + 1 === current
          return (
            <Fragment key={step}>
              {index > 0 && <span className="h-0 min-w-px flex-1 border-t border-dashed border-border-neutral-default" />}
              <span
                className={`flex shrink-0 rounded-ds-full p-ds-4 ${active ? 'bg-ds-gray-300' : 'bg-background-neutral-weak'}`}
              >
                <span
                  className={`flex size-[28px] items-center justify-center rounded-ds-full text-text-neutral-inverse ${
                    active ? 'bg-ds-gray-400 text-label3-semibold' : 'bg-background-neutral-subtle text-label3-medium'
                  }`}
                >
                  {index + 1}
                </span>
              </span>
            </Fragment>
          )
        })}
      </div>
      <ol aria-label="AI 첨삭 단계" className="flex w-full items-center justify-between">
        {STEPS.map((step, index) => {
          const active = index + 1 === current
          return (
            <li
              key={step}
              aria-current={active ? 'step' : undefined}
              // 라벨 칸은 동그라미(36px) 폭에 맞추고 글자는 양옆으로 넘치게 둬서 동그라미 가운데에 맞춘다.
              className={`flex w-[36px] justify-center whitespace-nowrap ${
                active ? 'text-label3-semibold text-ds-gray-700' : 'text-label3-medium text-text-neutral-muted'
              }`}
            >
              {step}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
