import { useState } from 'react'
import plusIcon from '../../../assets/design-system/student-add.svg'
import ActionButton from '../../../components/common/ActionButton'
import SearchBar from '../../../components/common/SearchBar'
import Select, { type SelectOption } from '../../../components/common/Select'
import { UNASSIGNED_CLASS, type StudentFilters } from '../studentFilters'

type StudentFilterBarProps = {
  searchInput: string
  onSearchInputChange: (value: string) => void
  onSearch: () => void
  filters: StudentFilters
  onFiltersChange: (filters: StudentFilters) => void
  onRegister: () => void
  gradeOptions: readonly SelectOption[]
  classOptions: readonly SelectOption[]
}

const CUSTOM_CLASS = '__custom_class_filter__'
const UNASSIGNED_CLASS_VALUE = '__unassigned__'
const CLASS_VALUE_PREFIX = 'class:'

export default function StudentFilterBar({ searchInput, onSearchInputChange, onSearch, filters, onFiltersChange, onRegister, gradeOptions, classOptions }: StudentFilterBarProps) {
  const [customClass, setCustomClass] = useState(false)
  const [classInput, setClassInput] = useState('')
  const visibleClasses = filters.className && !classOptions.some(option => option.value === filters.className)
    ? [...classOptions, { value: filters.className, label: filters.className }]
    : classOptions
  const classValue = filters.className === UNASSIGNED_CLASS
    ? UNASSIGNED_CLASS_VALUE
    : filters.className ? `${CLASS_VALUE_PREFIX}${filters.className}` : ''
  return (
    <div className="flex flex-wrap items-center justify-between gap-ds-24">
      <div className="w-[360px] max-w-full">
        <SearchBar label="학생 이름 검색" maxLength={50} placeholder="검색어를 입력해주세요" value={searchInput} onValueChange={onSearchInputChange} onSearch={onSearch} />
      </div>
      <div className="flex flex-wrap items-center gap-ds-24">
        <div role="group" aria-label="학생 목록 필터" className="flex items-center gap-ds-8">
          <Select variant="filter" label="학년" placeholder="전체 학년" className="[&>button]:pr-ds-12" options={[{ value: '', label: '전체 학년' }, ...gradeOptions]} value={filters.grade} onValueChange={grade => onFiltersChange({ ...filters, grade })} />
          <Select variant="filter" label="반" placeholder="전체 반" className="[&>button]:pr-ds-12" options={[{ value: '', label: '전체 반' }, { value: UNASSIGNED_CLASS_VALUE, label: '반 미배정' }, ...visibleClasses.map(option => ({ ...option, value: `${CLASS_VALUE_PREFIX}${option.value}` })), { value: CUSTOM_CLASS, label: '직접 입력' }]} value={customClass ? CUSTOM_CLASS : classValue} onValueChange={value => {
            setCustomClass(value === CUSTOM_CLASS)
            if (value !== CUSTOM_CLASS) onFiltersChange({ ...filters, className: value === UNASSIGNED_CLASS_VALUE ? UNASSIGNED_CLASS : value.slice(CLASS_VALUE_PREFIX.length) })
          }} />
        </div>
        <ActionButton size="md" className="gap-ds-8 px-ds-20 text-label2-semibold" onClick={onRegister}>
          <span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={plusIcon} alt="" /></span>
          학생 등록
        </ActionButton>
      </div>
      {customClass && <div className="w-full">
        <SearchBar label="반 이름으로 필터" maxLength={100} placeholder="반 이름을 정확히 입력해주세요" value={classInput} onValueChange={setClassInput} onSearch={() => onFiltersChange({ ...filters, className: classInput.trim() })} />
      </div>}
    </div>
  )
}
