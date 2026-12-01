export type SignupDraft = { name: string; password: string; confirmPassword: string }
export type SignupErrors = Partial<Record<keyof SignupDraft, string>>

export function validateSignup(draft: SignupDraft): SignupErrors {
  const errors: SignupErrors = {}
  if (!draft.name.trim() || draft.name.trim().length > 50) errors.name = '이름을 1~50자로 입력해주세요.'
  if (!draft.password) errors.password = '비밀번호를 입력해주세요.'
  else if (draft.password.length < 8 || draft.password.length > 20 || /\s/.test(draft.password)
    || !/[A-Za-z]/.test(draft.password) || !/[0-9]/.test(draft.password) || !/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(draft.password)) errors.password = '영문·숫자·특수문자를 포함해 8~20자로 입력해주세요.'
  if (!draft.confirmPassword) errors.confirmPassword = '비밀번호를 다시 입력해주세요.'
  else if (draft.password !== draft.confirmPassword) errors.confirmPassword = '비밀번호가 일치하지 않아요.'
  return errors
}
