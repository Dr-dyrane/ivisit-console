import React, {useLayoutEffect} from 'react';
import {APIProvider, APILoadingStatus, useApiLoadingStatus} from '@vis.gl/react-google-maps';

// The SDK renders its own developer AuthFailure message inside Map, and its
// onError callback only covers rejected loading promises. Never mount Map
// during an auth failure; report it before paint so the owner can fail over.
export function useGoogleMapProviderUnavailable(){
  const status=useApiLoadingStatus();
  return status===APILoadingStatus.AUTH_FAILURE||status===APILoadingStatus.FAILED;
}

export function GoogleMapProviderGuard({children,onUnavailable,fallback=null}) {
  const failed=useGoogleMapProviderUnavailable();
  useLayoutEffect(()=>{if(failed)onUnavailable?.();},[failed,onUnavailable]);
  return failed?fallback:children;
}

export function GoogleMapProvider({children,onUnavailable,...props}){
  return <APIProvider {...props} onError={onUnavailable}>
    <GoogleMapProviderGuard onUnavailable={onUnavailable}>{children}</GoogleMapProviderGuard>
  </APIProvider>;
}
