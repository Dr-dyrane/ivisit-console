import {createContext,useContext} from 'react';
export const OrganizationScopeContext=createContext(null);
export const useOrganizationRouteFilter=()=>useContext(OrganizationScopeContext)?.organizationId||null;
export const useOrganizationRouteScopeKey=()=>useContext(OrganizationScopeContext)?.actorScope||null;
