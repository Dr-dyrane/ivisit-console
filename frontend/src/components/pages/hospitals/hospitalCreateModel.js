export const canPreviewHospitalCreate = (demo, profile) => Boolean(demo && profile?.role === 'org_admin' &&
  profile.is_active === true && ['complete', 'completed'].includes(profile.onboarding_status) && profile.organization_id &&
  profile.organization_scope?.state === 'ready' && profile.organization_scope?.verificationStatus === 'verified' &&
  (!profile.organization_scope.organizationId||profile.organization_scope.organizationId===profile.organization_id));

export const candidateAction = (row, orgId) => row?.retired_at ? 'unavailable' : ['existing','claim','unavailable'].includes(row?.action) ? row.action : row?.organization_id === orgId ? 'existing'
  : row?.organization_id || row?.verified || row?.dispatch_eligible || row?.retired_at ? 'unavailable' : 'claim';

export const validCoordinates = (lat, lon) => [lat,lon].every(v=>(typeof v==='number'||typeof v==='string')&&String(v).trim()!=='') &&
  Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 180;

export const validEvidence = file => Boolean(file && ['application/pdf','image/jpeg','image/png'].includes(file.type) && file.size > 0 && file.size <= 10485760);

export const buildHospitalCreateCommand = ({orgId,candidate,name,address,lat,lon,documents=[]}) => ({
  p_organization_id:orgId,p_existing_facility_id:candidate?.id || null,
  p_name:candidate?null:name.trim(),p_address:candidate?null:address.trim(),
  p_latitude:candidate?null:Number(lat),p_longitude:candidate?null:Number(lon),p_documents:documents,
});

// A resolved result belongs only to its committed query and the visible draft.
// Old requests may finish after rapid typing; never show those rows or permit registration.
export const getHospitalCreateSearchState = (draft,committed,result) => {
 const key=String(draft||'').trim();
 if(key.length<2)return {status:'idle',rows:[]};
 if(key!==String(committed||'').trim()||result?.key!==key)return {status:'loading',rows:[]};
 if(result.error)return {status:'error',rows:[]};
 return {status:'ready',rows:result.rows||[]};
};

export const hospitalCandidateMeta = action => action==='existing'
 ? {label:'Added',ariaLabel:'In your organization'}
 : action==='claim' ? {label:'Claim',ariaLabel:'Claim'} : {label:'Unavailable',ariaLabel:'Unavailable'};
