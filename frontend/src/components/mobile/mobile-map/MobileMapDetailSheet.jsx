import { MapRecordLink } from '../../map/MapRecordLink';
import { MapRecordIdentity, MapRecordOverview, MapRecordQuickFacts } from '../../map/MapRecordOverview';
import {CopilotActionButton} from '../../../features/copilot';
import {createMapRecordRequest} from '../../../features/copilot/finalDomainRequests';
import React from 'react';
import {
  CheckCheck,
  ChevronDown,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { Button } from '../../ui/button';
import { AppMapSheet } from '../../map/AppMapSheet';


export const MobileMapDetailSheet = ({ controller, setSelectedMarker, closeSelectedMarker }) => {
  const {
    canCompleteFromMap,
    canManageRequests,
    commandBusy,
    confirmClose,
    emergencyActionState,
    handleComplete,
    handleDispatch,
    mapCommand,
    selectedMarker,
  } = controller;

  if (!selectedMarker) return null;
  const close=closeSelectedMarker || (() => setSelectedMarker(null));
  const identity = (showTracking=false) => <MapRecordIdentity marker={selectedMarker} spatial showTracking={showTracking}>
    <button type="button" onClick={close} className="map-record-close chrome-glass flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-foreground" aria-label="Close details"><X className="h-5 w-5" aria-hidden="true"/></button>
  </MapRecordIdentity>;
  // The selected relationship stays active in all three detents. Collapsing
  // is a camera/viewport decision, unlike closing the selected record.
  return (
    <AppMapSheet key={`${selectedMarker.type}:${selectedMarker.data.id}`} title="Map record" detail collapsedContent={identity()} className="app-map-sheet-detail pointer-events-auto">
      {({detent,setDetent})=><div className="map-record-body">
        {identity()}
        {detent!=='expanded'&&<MapRecordQuickFacts marker={selectedMarker} hideRideTracking/>}
        <div className="map-record-actions">
          {selectedMarker.type === 'emergency' && (canManageRequests && emergencyActionState?.canDispatch || canCompleteFromMap) && (
            <>
              <div data-map-record-command className="flex gap-2">
                {canManageRequests && emergencyActionState?.canDispatch && (
                  <Button
                    variant="ghost" className="h-12 flex-1 rounded-button map-spatial-cta font-semibold"
                    disabled={commandBusy}
                    aria-busy={mapCommand === "send"}
                    onClick={handleDispatch}
                  >
                    {mapCommand === 'send'
                      ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      : <Send className="mr-2 h-4 w-4" />}
                    {mapCommand === 'send' ? 'Sending' : 'Send unit'}
                  </Button>
                )}
                {canCompleteFromMap && (
                  <Button
                    variant="ghost" className="h-12 flex-1 rounded-button map-spatial-cta font-semibold"
                    disabled={commandBusy}
                    aria-busy={mapCommand === "close"}
                    data-confirming={confirmClose ? "true" : "false"}
                    onClick={handleComplete}
                  >
                    {mapCommand === 'close'
                      ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      : <CheckCheck className="mr-2 h-4 w-4" />}
                    {mapCommand === 'close'
                      ? 'Closing'
                      : confirmClose
                        ? 'Confirm close'
                        : 'Close request'}
                  </Button>
                )}
              </div>
            </>
          )}

          <div className={detent==='expanded'?'':'map-record-short-actions'}>
            <MapRecordLink marker={selectedMarker}/>
            {detent!=='expanded'&&<button type="button" className="map-record-more" onClick={()=>setDetent('expanded')}>View details<ChevronDown size={16} aria-hidden="true"/></button>}
          </div>
          {detent==='expanded' && <>
            <MapRecordOverview marker={selectedMarker} hideRideTracking/>
            <CopilotActionButton compact label="Explain this record" request={createMapRecordRequest({marker:selectedMarker})} onBeforeOpen={()=>setSelectedMarker(null)}/>
          </>}
        </div>
      </div> }
    </AppMapSheet>
  );
};
