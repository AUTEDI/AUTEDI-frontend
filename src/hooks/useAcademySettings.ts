import { getAcademySettings } from '../apis/academy'
import useScopedRequest from './useScopedRequest'

export default function useAcademySettings() {
  return useScopedRequest('academy', 'settings', getAcademySettings)
}
