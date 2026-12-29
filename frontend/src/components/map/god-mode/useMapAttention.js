import {useEffect,useState} from 'react';

// Local presentation only. Reset on actor/scope or private-mode transitions.
export function useMapAttention({user,profile,roleKind,demo,privateLocationView,network}) {
  const scope = JSON.stringify([user?.id,profile?.id,roleKind,profile?.organization_id,
    profile?.hospital_ids,profile?.organization_scope?.facilityIds,demo]);
  const [activeScope,setActiveScope] = useState(null);
  const available = !privateLocationView && network?.requestsReady===true
    && ['admin','org_admin','dispatcher'].includes(roleKind);
  useEffect(()=>{setActiveScope(null);},[scope,available]);
  return {
    attentionOnly:available && activeScope===scope,
    setAttentionOnly:enabled=>setActiveScope(enabled&&available?scope:null),
  };
}
