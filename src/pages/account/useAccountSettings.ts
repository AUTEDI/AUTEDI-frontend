import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { updateAcademyName } from '../../apis/academy'
import { ApiError } from '../../apis/client'
import { changeMyPassword, updateMyName } from '../../apis/users'
import { queryClient } from '../../queries/queryClient'
import { queryKeys } from '../../queries/queries'
import { useAuthStore } from '../../stores/useAuthStore'
import type { AuthUser } from '../../types/auth'
import { accountDraft, validateAccount, type AccountDraft, type AccountErrors } from './accountValidation'

export default function useAccountSettings(user: AuthUser) {
  const navigate = useNavigate()
  const [original, setOriginal] = useState(user)
  const [draft, setDraft] = useState(() => accountDraft(user))
  const changingPassword = Boolean(draft.currentPassword || draft.newPassword || draft.confirmPassword)
  const [errors, setErrors] = useState<AccountErrors>({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [completed, setCompleted] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)
  const canEditAcademy = original.role === 'DIRECTOR'

  // 캐시된 프로필로 먼저 열린 뒤 새 응답이 오면, 아무것도 입력하지 않은 상태일 때만 폼을 새 값으로 맞춘다.
  const [received, setReceived] = useState(user)
  if (user !== received) {
    setReceived(user)
    const pristine = Object.entries(accountDraft(original)).every(([field, value]) => draft[field as keyof AccountDraft] === value)
    if (pristine && !saving) {
      setOriginal(user)
      setDraft(accountDraft(user))
    }
  }

  useEffect(() => () => { controllerRef.current?.abort() }, [])

  function change(field: keyof AccountDraft, value: string) {
    if (saving || (field === 'academyName' && !canEditAcademy)) return
    setDraft(previous => ({ ...previous, [field]: value }))
    const next = { ...draft, [field]: value }
    setErrors(previous => ({ ...previous, [field]: undefined,
      ...(!next.currentPassword && !next.newPassword && !next.confirmPassword ? { currentPassword: undefined, newPassword: undefined, confirmPassword: undefined } : {}),
    }))
    setSaveError('')
  }

  async function save(onInvalid?: (field: keyof AccountDraft) => void) {
    if (controllerRef.current) return
    const invalid = validateAccount(draft, changingPassword, canEditAcademy)
    setErrors(invalid)
    const first = (['name', 'academyName', 'currentPassword', 'newPassword', 'confirmPassword'] as const).find(field => invalid[field])
    if (first) { onInvalid?.(first); return }
    const owner = useAuthStore.getState().user
    if (!owner || owner.userId !== original.userId || owner.academyId !== original.academyId) return
    const controller = new AbortController()
    controllerRef.current = controller
    const active = () => !controller.signal.aborted && useAuthStore.getState().user === owner
    let savedUser = original
    let savingPassword = false
    let passwordChanged = false
    const savedFields: string[] = []
    setSaving(true)
    setSaveError('')
    // 진행 중인 프로필 조회가 저장 도중 로그인 정보를 바꾸거나 저장한 이름을 이전 값으로 되돌리지 않게 한다.
    await queryClient.cancelQueries({ queryKey: queryKeys.accountProfile })

    function commitProfile() {
      useAuthStore.setState({ user: savedUser })
      // 다음에 계정 화면을 열 때 캐시된 이전 이름이 보이지 않게 맞춰 둔다.
      queryClient.setQueryData(queryKeys.accountProfile, savedUser)
      setOriginal(savedUser)
    }

    function requireLogin(accountSaveError?: string) {
      setDraft(accountDraft(savedUser))
      useAuthStore.getState().clearSession()
      navigate('/', { replace: true, state: { passwordChanged: true, accountSaveError } })
    }

    try {
      // 현재 비밀번호가 틀리면 다른 정보도 저장하지 않는다. 변경 후에도 Access Token은 만료 전까지 유효하다.
      if (changingPassword) {
        savingPassword = true
        await changeMyPassword({ currentPassword: draft.currentPassword, newPassword: draft.newPassword }, controller.signal)
        if (!active()) return
        savingPassword = false
        passwordChanged = true
      }
      if (draft.name.trim() !== original.name) {
        const profile = await updateMyName(draft.name, controller.signal)
        if (!active()) return
        if (profile.userId !== original.userId || profile.academyId !== original.academyId) throw new Error('저장한 계정 정보를 확인할 수 없어요. 다시 불러와 주세요.')
        savedUser = profile
        savedFields.push('이름')
      }
      if (canEditAcademy && draft.academyName.trim() !== original.academyName) {
        if (!active()) return
        const academy = await updateAcademyName(draft.academyName, controller.signal)
        if (!active()) return
        if (academy.academyId !== original.academyId) throw new Error('저장한 학원 정보를 확인할 수 없어요. 다시 불러와 주세요.')
        savedUser = { ...savedUser, academyName: academy.name }
        savedFields.push('학원명')
      }
      if (!active()) return
      if (passwordChanged) {
        requireLogin()
        return
      }
      commitProfile()
      setDraft(accountDraft(savedUser))
      setCompleted(true)
    } catch (error) {
      if (!active()) return
      const message = error instanceof Error ? error.message : '계정 설정을 저장하지 못했어요. 다시 시도해주세요.'
      // 비밀번호 변경은 되돌릴 수 없으므로, 이후 저장이 실패해도 새 비밀번호로 재로그인하도록 안내한다.
      if (passwordChanged) {
        requireLogin(`${savedFields.length ? `${savedFields.join('·')}은 저장했어요. ` : ''}나머지 계정 정보를 저장하지 못했어요. 다시 로그인한 뒤 확인해주세요. ${message}`)
        return
      }
      // API가 각각 저장되므로 앞 단계의 성공은 유지하고, 실패한 변경은 입력값을 남겨 재시도한다.
      if (savedFields.length) commitProfile()
      if (savingPassword && error instanceof ApiError && error.code === 'AUTH_010') {
        setErrors(previous => ({ ...previous, currentPassword: '비밀번호를 확인해주세요' }))
        setSaveError(savedFields.length ? `${savedFields.join('·')}은 저장했어요.` : '')
        onInvalid?.('currentPassword')
        return
      }
      setSaveError(savedFields.length ? `${savedFields.join('·')}은 저장했어요. ${message}` : message)
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  return { draft, errors, change, save, saving, saveError, completed, changingPassword, canEditAcademy }
}
