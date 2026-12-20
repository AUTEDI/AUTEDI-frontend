export type AcademyGrade = { id: number; name: string; group: 'ELEMENTARY' | 'MIDDLE' | 'CUSTOM'; enabled: boolean }
export type AcademyClass = { id: number; name: string }
export type AcademySettings = { academyId: number; grades: AcademyGrade[]; classes: AcademyClass[] }
