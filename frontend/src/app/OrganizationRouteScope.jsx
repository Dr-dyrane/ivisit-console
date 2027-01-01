import React from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {X} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {getOrganization} from '../services/organizationsService';
import {organizationRouteScope, ORGANIZATION_QUERY_PARAM} from './organizationScopePolicy';

import {OrganizationScopeContext} from './OrganizationRouteScopeContext';

// This boundary is a child of ProtectedRoute. It does not create a role, scope,
// or new data entitlement; the underlying existing RLS queries still authorize.
export function OrganizationRouteScope({children}) {
  const {profile,user}=useAuth();
  const location=useLocation(),navigate=useNavigate();
  const scope=organizationRouteScope(location.search,user?.id===profile?.id?profile:null,location.pathname);
  if(scope.kind==='generic')return children;
  const clear=()=>{
    const params=new URLSearchParams(location.search);params.delete(ORGANIZATION_QUERY_PARAM);
    navigate({pathname:location.pathname,search:params.toString()},{replace:false});
  };
  if(scope.kind==='denied')return <section className="p-6 text-foreground" role="status">Organization unavailable in this workspace. <button className="min-h-11 underline" onClick={()=>navigate(location.pathname,{replace:true})}>Return to directory</button></section>;
  return <ResolvedOrganizationScope key={JSON.stringify([profile.id,profile.role,profile.organization_id,scope.organizationId])}
    organizationId={scope.organizationId} profile={profile} onClear={clear}>{children}</ResolvedOrganizationScope>;
}
function ResolvedOrganizationScope({organizationId,profile,onClear,children}){
  const organization=useQuery({
    queryKey:['organization-readiness-scope',profile.id,profile.role,profile.organization_id,organizationId],
    queryFn:()=>getOrganization(organizationId),
    staleTime:0,
    refetchOnMount:'always',
    refetchOnWindowFocus:false,
  });
  const row=organization.data;
  const verified=row?.id?.toLowerCase()===organizationId;
  const removable=profile.role==='admin';
  if(organization.isPending||organization.isFetching)return <p className="p-6 text-muted-foreground" role="status">Opening organization...</p>;
  if(organization.isError||!verified)return <section className="p-6" role="status">Organization unavailable. <button className="min-h-11 underline" onClick={onClear}>{removable?'Clear organization filter':'Return to directory'}</button></section>;
  return <OrganizationScopeContext.Provider value={{organizationId,actorScope:JSON.stringify([profile.id,profile.role,profile.organization_id])}}>
    <div className="mx-4 mt-3 flex min-h-11 items-center gap-2 text-sm text-muted-foreground md:mx-6" data-readiness-organization-filter>
      <span className="min-w-0 flex-1 break-words">Organization: <strong className="text-foreground">{row.name||'Selected organization'}</strong></span>
      {removable&&<button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-button hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-current" aria-label="Clear organization filter" onClick={onClear}><X className="h-4 w-4" aria-hidden="true"/></button>}
    </div>
    {children}
  </OrganizationScopeContext.Provider>;
}
