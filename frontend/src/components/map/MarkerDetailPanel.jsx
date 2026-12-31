import {MapIviConversation,useMapIvi} from './MapIvi';
import React, { useId, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { X } from 'lucide-react';
import { IviMark } from '../../features/copilot/components/IviMark';
import { MapSelectedDirectoryRecord } from './MapSelectedDirectoryRecord';
import { MapSelectedRequest } from './MapSelectedRequest';
import { MapRecordLink } from './MapRecordLink';
import { MapRecordIdentity, MapRecordDisclosure } from './MapRecordOverview';
import { MAP_FOCUSED_SHEET_MATERIAL } from '../mobile/canon/constants';

export const MarkerDetailPanel = ({ selectedMarker, setSelectedMarker, closeSelectedMarker, onRefresh, replayRequestId }) => {
	const ivi=useMapIvi(), sheetId=useId();
	const chatting=ivi?.active===sheetId;
	const [requestPending,setRequestPending]=useState(false);
	if (!selectedMarker) return null;
	const isRequest = selectedMarker.type === 'emergency';
	const isDirectory = ['hospital','ambulance'].includes(selectedMarker.type);
	const close = closeSelectedMarker || (() => setSelectedMarker(null));
	const closeControl = <button type="button" onClick={close} disabled={requestPending} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill chrome-glass text-foreground" aria-label="Close details"><X className="h-4 w-4" /></button>;

	return (
		<AnimatePresence>
			<motion.div
                data-map-record-detail
				initial={{ opacity: 0, x: 8 }}
				animate={{ opacity: 1, x: 0 }}
				exit={{ opacity: 0, x: 8 }}
				className="absolute top-[14px] left-[14px] z-[400] w-[min(382px,46%)] max-w-[calc(100%_-_2rem)]"
			>
				<div className={`app-map-island-desktop relative overflow-hidden ${MAP_FOCUSED_SHEET_MATERIAL}`}>
					<div className="space-y-3 max-h-[min(83dvh,46rem)] overflow-y-auto p-5 overscroll-contain" data-map-request-scrollport={isRequest||isDirectory||undefined}>
                        {isRequest||isDirectory
                          ? <div className="flex items-center gap-2"><span data-map-location-slot/><span className="flex-1"/>
                            {ivi&&!chatting&&<button type="button" className="h-11 w-11 rounded-pill" aria-label="Ask Ivi about this map" onClick={()=>ivi.open(sheetId)}><IviMark size={29}/></button>}{closeControl}</div>
                          : <MapRecordIdentity leading={!chatting&&<span data-map-location-slot/>} marker={selectedMarker} recordedStatus={selectedMarker.data.id===replayRequestId}>{closeControl}</MapRecordIdentity>}
                        {ivi?.attentionOnly && <Button variant="ghost" onClick={ivi.clearAttention}>Clear Needs attention filter</Button>}
                        {chatting && <><Button variant="ghost" onClick={()=>ivi.requestBrowse(sheetId)}>Back to map details</Button><MapIviConversation/></>}
                        {isRequest ? <div hidden={chatting}><MapSelectedRequest requestId={selectedMarker.data.id} refresh={onRefresh} onPendingChange={setRequestPending}/></div> : isDirectory ? <div hidden={chatting}><MapSelectedDirectoryRecord type={selectedMarker.type} row={selectedMarker.data} refresh={onRefresh} onLockChange={setRequestPending}/></div> : !chatting && <>
                        <MapRecordLink marker={selectedMarker}/>
                        <MapRecordDisclosure key={`${selectedMarker.type}:${selectedMarker.data.id}`} marker={selectedMarker} hideRideTracking/>
                        {ivi && <Button variant="ghost" onClick={()=>ivi.open(sheetId,"Explain this record")}>Explain this record</Button>}
                        </>}
					</div>
				</div>
			</motion.div>
		</AnimatePresence>
	);
};
