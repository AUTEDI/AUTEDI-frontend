import TextField, { type TextFieldProps } from '../common/TextField'
import errorIcon from '../../assets/account/error.svg'

type Props = TextFieldProps & { requiredMark?: boolean; height?: 42 | 46 | 48 }
const heights = { 42: '[&>div]:h-[42px]', 46: '[&>div]:h-[46px]', 48: '[&>div]:h-ds-48' } as const

/** 계정 설정의 46px 입력창. 공통 입력 동작·비밀번호 표시 버튼을 재사용한다. */
export default function AccountTextField({ id, label, error, requiredMark = false, showLabel = false, height = 46, className = '', ...props }: Props) {
  const inputTypography = props.type === 'password' && error ? '[&_input]:text-label2-semibold' : '[&_input]:text-label1-semibold'
  const placeholderTypography = props.type === 'password' ? '[&_input]:placeholder:text-label2-semibold' : ''

  return <div className={`settings-field-typography flex min-w-0 flex-col gap-ds-8 ${props.fullWidth ? 'w-full' : ''}`}>
    {showLabel && <label htmlFor={id} className="text-body1-medium text-text-neutral-muted">{label}{requiredMark && <span className="text-text-brand-strong">*</span>}</label>}
    <TextField {...props} id={id} label={label} clearable={false} state="default" aria-invalid={Boolean(error)} aria-describedby={[props['aria-describedby'], error ? `${id}-error` : undefined].filter(Boolean).join(' ') || undefined} className={`${heights[height]} [&>div]:rounded-ds-small ${inputTypography} ${placeholderTypography} [&>div:focus-within]:outline-2 [&>div:focus-within]:outline-offset-2 [&>div:focus-within]:outline-border-brand-focus ${className}`} />
    {error && <p id={`${id}-error`} role="alert" className="-mt-ds-4 flex items-start gap-ds-4 text-caption text-text-accent-red"><span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={errorIcon} alt="" /></span>{error}</p>}
  </div>
}
