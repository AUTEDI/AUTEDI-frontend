import type { AcademyGrade, AcademySettings } from '../../types/academy'

export type DraftGrade = Omit<AcademyGrade, 'id'> & { id?: number; key: string }
export type DraftClass = { id?: number; key: string; name: string }
export type AcademyDraft = { grades: DraftGrade[]; classes: DraftClass[] }

export function academyDraft(settings: AcademySettings): AcademyDraft {
  return {
    grades: settings.grades.map(grade => ({ ...grade, key: `grade-${grade.id}` })),
    classes: settings.classes.map(item => ({ ...item, key: `class-${item.id}` })),
  }
}

export function validateAcademyName(name: string, kind: 'grade' | 'class', names: string[]): string | undefined {
  const label = kind === 'grade' ? '학년' : '반'
  const max = kind === 'grade' ? 50 : 100
  if (!name.trim()) return `${label} 이름을 입력해주세요.`
  if (name.trim().length > max) return `${label} 이름을 ${max}자 이내로 입력해주세요.`
  if (names.some(existing => existing.trim() === name.trim())) return `이미 같은 이름의 ${label}이 있어요.`
}

export function hasAcademyChanges(saved: AcademySettings, draft: AcademyDraft): boolean {
  return saved.grades.length !== draft.grades.length || draft.grades.some(grade => {
    const original = saved.grades.find(item => item.id === grade.id)
    return !original || original.enabled !== grade.enabled
  }) || saved.classes.length !== draft.classes.length || draft.classes.some(item => saved.classes.find(original => original.id === item.id)?.name !== item.name)
}
