import { useEffect, useRef } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useNavigation } from './NavigationContext';
import { getNavigationCountRoutes, NAVIGATION_COUNT_ROUTES, readScopedNavigationCount } from '../services/navigationCounts';
import { ROW_COUNT_TTL_MS } from '../config/rowSemantics';

// Background count-only readers are enabled by the authorized session, not
// by mounting a directory. Keep the menu interactive while they arrive.
// Existing domain invalidation roots refresh these exact reads after mutations.
export function NavigationCountBootstrap() {
  const {adaptiveScope:scope, adaptiveNavigation, publishNavigationCount} = useNavigation();
  const paths = getNavigationCountRoutes(scope, adaptiveNavigation?.allowedPaths);
  const queries = useQueries({queries: paths.map(path => ({
    queryKey:[NAVIGATION_COUNT_ROUTES[path].key,'navigation-count',scope],
    queryFn:({signal})=>readScopedNavigationCount(path,scope,signal),
    staleTime:ROW_COUNT_TTL_MS/2,
    refetchInterval:ROW_COUNT_TTL_MS*0.75,
    refetchIntervalInBackground:false,
    refetchOnWindowFocus:true,
    retry:false,
    gcTime:0,
  }))});
  const last = useRef({scope, receipts:{}});
  useEffect(()=>{
    if(last.current.scope!==scope)last.current={scope,receipts:{}};
    paths.forEach((path,index)=>{
      const query=queries[index];
      const timestamp=query.isError?query.errorUpdatedAt:query.dataUpdatedAt;
      if(!timestamp || (!query.isSuccess&&!query.isError))return;
      const receipt=(query.isError?'error:':'count:')+timestamp;
      if(last.current.receipts[path]===receipt)return;
      last.current.receipts[path]=receipt;
      publishNavigationCount(path,query.isError?null:query.data,timestamp);
    });
  },[scope,paths,queries,publishNavigationCount]);
  return null;
}
