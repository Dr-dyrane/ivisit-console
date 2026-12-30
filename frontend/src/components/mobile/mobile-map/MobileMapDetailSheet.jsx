import {useRecordedReplayStatus} from '../../map/MapRideMetrics';
import { MapRecordLink } from '../../map/MapRecordLink';
import { MapRecordIdentity, MapRecordOverview, MapRecordQuickFacts } from '../../map/MapRecordOverview';
import React, {useRef,useState} from 'react';
import { ChevronDown } from 'lucide-react';
import { MapSelectedDirectoryRecord } from '../../map/MapSelectedDirectoryRecord';
import { MapSelectedRequest } from '../../map/MapSelectedRequest';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import { getStandardizedPatient } from '../../../utils/patientUtils';
import { Button } from '../../ui/button';
import { AppMapSheet } from '../../map/AppMapSheet';


export const MobileMapDetailSheet = ({ controller, setSelectedMarker, closeSelectedMarker, networkDetail=false }) => {
  const { selectedMarker, refreshRequestMap, refresh } = controller;

  const recordedStatus=useRecordedReplayStatus(selectedMarker?.data?.id);
  const focusDetails=useRef(false);
  const [requestPending,setRequestPending]=useState(false);
  const [directoryLocked,setDirectoryLocked]=useState(false);
  if (!selectedMarker) return null;
  const close=closeSelectedMarker || (() => setSelectedMarker(null));
  const identity = () => <MapRecordIdentity marker={selectedMarker} spatial centeredHeading recordedStatus={recordedStatus}/>;
  if (selectedMarker.type === 'emergency') {
    const request = selectedMarker.data;
    const lifecycle = buildEmergencyLifecyclePresentation(request);
    const title = lifecycle.service.isBed ? 'Bed request' : 'Ambulance request';
    const summary = <div className="text-center"><p className="text-sm font-semibold">{getStandardizedPatient(request).name || title}</p>
      <p className="text-xs text-muted-foreground">{lifecycle.status.label}</p></div>;
    return <AppMapSheet fixedDetents key={request.id} title={title} onBack={close} backDisabled={requestPending} backLabel="Back to map list"
      detail preserveContent collapsedContent={summary} className="app-map-sheet-detail pointer-events-auto">
      <MapSelectedRequest requestId={request.id} refresh={refreshRequestMap||refresh} onPendingChange={setRequestPending}/>
    </AppMapSheet>;
  }
  if (selectedMarker.type === 'ambulance' || selectedMarker.type === 'hospital') {
    const row=selectedMarker.data;
    return <AppMapSheet key={selectedMarker.type+':'+row.id} title={row.name||row.call_sign||'Map record'}
      className="app-map-sheet-detail pointer-events-auto" detail fixedDetents={networkDetail}
      preserveContent collapsedContent={identity()} onBack={close} backDisabled={directoryLocked} backLabel="Back to map list">
      <MapSelectedDirectoryRecord type={selectedMarker.type} row={row} refresh={refreshRequestMap||refresh}
        onLockChange={setDirectoryLocked}/>
    </AppMapSheet>;
  }
  // The selected relationship stays active in all three detents. Collapsing
  // is a camera/viewport decision, unlike closing the selected record.
  return (
    <AppMapSheet fixedDetents={networkDetail} key={`${selectedMarker.type}:${selectedMarker.data.id}`} title="Map record" onBack={close} backLabel="Back to map list" detail collapsedContent={identity()} className={"app-map-sheet-detail pointer-events-auto"+(networkDetail?" network-map-sheet network-map-sheet--record":"")}>
      {({detent,setDetent,explainRecord})=><div className="map-record-body">
        {identity()}
        {!networkDetail&&detent!=='expanded'&&<MapRecordQuickFacts marker={selectedMarker} hideRideTracking/>}
        <div className="map-record-actions">
          <div className={detent==='expanded'?'':'map-record-short-actions'}>
            <MapRecordLink marker={selectedMarker}/>
            {!networkDetail&&detent!=='expanded'&&<button type="button" className="map-record-more" onClick={()=>{focusDetails.current=true;setDetent('expanded');}}>View details<ChevronDown size={16} aria-hidden="true"/></button>}
          </div>
          {(networkDetail||detent==='expanded') && <>
            <div role="region" aria-label="Record details" tabIndex={-1} ref={node=>{
              if(node&&focusDetails.current){focusDetails.current=false;node.focus();}
            }}><MapRecordOverview marker={selectedMarker} hideRideTracking/></div>
            {explainRecord && <Button variant="ghost" onClick={explainRecord}>Explain this record</Button>}
          </>}
        </div>
      </div> }
    </AppMapSheet>
  );
};
