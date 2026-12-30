import {useQuery} from '@tanstack/react-query';
import {getOrganization} from '../../../services/organizationsService';
import {isValidUUID} from '../../../lib/utils';

// Only explicit absence is evidence. Neither a payout result nor a linked ID
// establishes whether a patient can currently pay by card.
export function useMissingConnect(enabled, actorId, profile) {
  const orgId = profile?.organization_id;
  const allowed = Boolean(enabled && isValidUUID(actorId) && isValidUUID(orgId) &&
    profile?.id === actorId && profile.role === 'org_admin' &&
    !profile.staff_departed_at && profile.is_active !== false);
  const query = useQuery({
    queryKey: ['card-setup', actorId, orgId],
    enabled: allowed,
    queryFn: async () => {
      const row = await getOrganization(orgId);
      return row?.id === orgId && row.is_active === true &&
        row.verification_status === 'verified' && row.stripe_account_id === null;
    },
    staleTime: 0,
    retry: false,
  });
  return allowed && !query.isFetching && !query.isError && query.data === true;
}
