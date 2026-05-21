import { useAuth } from '@/lib/AuthContext';
import { getStateLaws } from '@/lib/stateLaws';

/**
 * Returns the current user's selected state code and the corresponding law config.
 * Falls back to Colorado (CO) if not set.
 */
export function useUserState() {
  const { user } = useAuth();
  const stateCode = user?.landlord_state || 'CO';
  const laws = getStateLaws(stateCode);
  return { stateCode, laws, isSet: !!user?.landlord_state };
}