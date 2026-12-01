import type { AuthUser } from '../../types/auth'

export type AccountDraft = { name: string; academyName: string; currentPassword: string; newPassword: string; confirmPassword: string }
export type AccountErrors = Partial<Record<keyof AccountDraft, string>>

export function accountDraft(user: AuthUser): AccountDraft {
  return { name: user.name, academyName: user.academyName, currentPassword: '', newPassword: '', confirmPassword: '' }
}

export function validateAccount(draft: AccountDraft, changingPassword: boolean, canEditAcademy: boolean): AccountErrors {
  const errors: AccountErrors = {}
  if (!draft.name.trim() || draft.name.trim().length > 50) errors.name = '이름을 1~50자로 입력해주세요.'
  if (canEditAcademy && (!draft.academyName.trim() || draft.academyName.trim().length > 100)) errors.academyName = '학원명을 1~100자로 입력해주세요.'
  if (changingPassword) {
    if (!draft.currentPassword) errors.currentPassword = '현재 비밀번호를 입력해주세요.'
    if (!draft.newPassword) errors.newPassword = '새 비밀번호를 입력해주세요.'
    else if (draft.newPassword === draft.currentPassword) errors.newPassword = '현재 비밀번호와 다른 비밀번호를 입력해주세요.'
    else if (draft.newPassword.length < 8 || draft.newPassword.length > 20 || /\s/.test(draft.newPassword)
      || !/[A-Za-z]/.test(draft.newPassword) || !/[0-9]/.test(draft.newPassword) || !/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(draft.newPassword)) errors.newPassword = '영문·숫자·특수문자를 포함해 8~20자로 입력해주세요.'
    if (!draft.confirmPassword) errors.confirmPassword = '비밀번호를 다시 입력해주세요.'
    else if (draft.confirmPassword !== draft.newPassword) errors.confirmPassword = '새 비밀번호가 일치하지 않아요.'
  }
  return errors
}
