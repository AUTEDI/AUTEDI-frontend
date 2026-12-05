import { academySettingsQuery } from '../queries/queries'
import useApiQuery from '../queries/useApiQuery'

export default function useAcademySettings() {
  return useApiQuery(academySettingsQuery())
}
