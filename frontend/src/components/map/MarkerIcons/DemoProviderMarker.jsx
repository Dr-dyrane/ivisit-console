import React from 'react';
import { getProviderMarkerHtml } from './providerMarker';
import { markerGroupHtml, providerMarkerRelevant } from './providerMarkerGroups';

// Same trusted, escaped visual HTML used by the real provider markers.
// The surrounding native fallback button still owns selection, hit area and ARIA.
export function DemoProviderMarker({ group, selection, routes, selected }) {
  const marker=group.members[0];
  const subdued=!group.members.some(member=>providerMarkerRelevant(member.type,member.data,selection,routes));
  const clustered=group.members.length>1;
  const html=clustered
    ? markerGroupHtml(group.members.length,subdued)
    : getProviderMarkerHtml(marker.type,marker.data,selected);
  return <span aria-hidden="true" data-demo-provider-marker={clustered?"cluster":marker.type}
    className={!clustered&&subdued?"provider-marker-receded":undefined}
    dangerouslySetInnerHTML={{__html:html}} />;
}
