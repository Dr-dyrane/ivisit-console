import {MapIviConversation,useMapIvi} from './MapIvi';
import React, { useEffect, useId, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { Phone, Send, CheckCheck, X, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { dispatchEmergency, completeEmergency } from '../../services/emergencyResponseService';
import { getEmergencyActionState } from '../../utils/emergencyActions';
import { toast } from 'sonner';
import { MapRecordLink } from './MapRecordLink';
import { MapRecordIdentity, MapRecordDisclosure } from './MapRecordOverview';
import { FOCUSED_SHEET_MATERIAL } from '../mobile/canon/constants';

export const MarkerDetailPanel = ({ selectedMarker, setSelectedMarker, closeSelectedMarker, onRefresh, replayRequestId }) => {
	const ivi=useMapIvi(), sheetId=useId();
	const chatting=ivi?.active===sheetId;
	const { canOperateDispatch } = useAuth();
	const canManageRequests = Boolean(canOperateDispatch?.());
	const [mapCommand, setMapCommand] = useState(null);
	const [confirmClose, setConfirmClose] = useState(false);

	useEffect(() => {
		setMapCommand(null);
		setConfirmClose(false);
	}, [selectedMarker?.type, selectedMarker?.data?.id]);

	if (!selectedMarker) return null;

	const emergencyActionState = selectedMarker.type === "emergency"
		? getEmergencyActionState(selectedMarker.data)
		: null;
	const commandBusy = mapCommand !== null;
	const canCompleteFromMap = Boolean(
		canManageRequests &&
		emergencyActionState?.canComplete &&
		emergencyActionState?.isBedFlow
	);

	const runMapCommand = async (command, loadingCopy, successCopy, fallbackCopy, action) => {
		const toastId = `map-marker-${command}`;
		setMapCommand(command);
		toast.loading(loadingCopy, { id: toastId });
		try {
			const result = await action();
			toast.success(typeof successCopy === 'function' ? successCopy(result) : successCopy, { id: toastId });
			try { await onRefresh?.(); }
			catch { toast.warning('Action confirmed; map refresh failed. Refresh before taking another action.'); }
		} catch (error) {
			toast.error(error?.message || fallbackCopy, { id: toastId });
		} finally {
			setMapCommand(null);
		}
	};

	return (
		<AnimatePresence>
			<motion.div
                data-map-record-detail
				initial={{ opacity: 0, x: 8 }}
				animate={{ opacity: 1, x: 0 }}
				exit={{ opacity: 0, x: 8 }}
				className="absolute top-[14px] left-[14px] z-[400] w-[min(382px,46%)] max-w-[calc(100%_-_2rem)]"
			>
				<div className={`app-map-island-desktop relative overflow-hidden ${FOCUSED_SHEET_MATERIAL}`}>
					<div className="space-y-3 max-h-[min(83dvh,46rem)] overflow-y-auto p-5 overscroll-contain">
                        <MapRecordIdentity leading={!chatting&&<span data-map-location-slot/>} marker={selectedMarker} recordedStatus={selectedMarker.data.id===replayRequestId}>
                            <button type="button" onClick={closeSelectedMarker || (() => setSelectedMarker(null))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill chrome-glass text-foreground" aria-label="Close details"><X className="h-4 w-4" /></button>
                        </MapRecordIdentity>
                        {ivi?.attentionOnly && <Button variant="ghost" onClick={ivi.clearAttention}>Clear Needs attention filter</Button>}
                        {chatting ? <><Button variant="ghost" onClick={()=>ivi.requestBrowse(sheetId)}>Back to map details</Button><MapIviConversation/></> : <>
                        {selectedMarker.type === "emergency" && (canManageRequests && emergencyActionState?.canDispatch || canCompleteFromMap) && (
								<div className="flex gap-2">
									{/* Send unit for unassigned emergencies */}
									{canManageRequests && emergencyActionState?.canDispatch && (
											<Button
										variant="ghost" className="h-14 flex-1 rounded-button map-spatial-cta font-semibold"
												size="lg"
												disabled={commandBusy}
												aria-busy={mapCommand === "send"}
												onClick={async () => {
											if (!canManageRequests || !emergencyActionState?.canDispatch || commandBusy || !selectedMarker?.data?.id) return;
										await runMapCommand("send", "Sending responder offer...", (result) => (
												result?.outcome === 'bed_accepted' ? 'Bed request accepted' : 'Responder offer sent'
											), "Could not send responder offer", async () => {
												const result = await dispatchEmergency(selectedMarker.data.id, selectedMarker.data);
												if (result?.assignments?.ambulance?.type) {
													toast.info('Awaiting responder acceptance');
												}
												setSelectedMarker(null);
												return result;
											});
												}}
											>
												{mapCommand === "send" ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
												{mapCommand === "send" ? "Sending" : emergencyActionState.isBedFlow ? "Accept bed request" : "Offer responder"}
											</Button>
										)}

									{/* Close completed emergencies */}
									{canCompleteFromMap && (
											<Button
										variant="ghost" className="h-14 flex-1 rounded-button map-spatial-cta font-semibold"
												size="lg"
												disabled={commandBusy}
												aria-busy={mapCommand === "close"}
												data-confirming={confirmClose ? "true" : "false"}
											onClick={async () => {
												if (commandBusy || !selectedMarker?.data?.id) return;
										if (!canCompleteFromMap) {
													toast.info("Assigned responders complete ambulance requests.");
													return;
												}
												if (!confirmClose) {
														setConfirmClose(true);
														toast.info("Confirm close to finish");
														return;
													}

													await runMapCommand("close", "Closing request...", "Request closed", "Could not close request", async () => {
																await completeEmergency(selectedMarker.data.id, selectedMarker.data);
														setSelectedMarker(null);
													});
												}}
											>
												{mapCommand === "close" ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <CheckCheck className="h-4 w-4 mr-2" />}
												{mapCommand === "close" ? "Closing" : confirmClose ? "Confirm close" : "Close request"}
											</Button>
										)}
                                </div>
                        )}
                        <MapRecordLink marker={selectedMarker}/>
                        <MapRecordDisclosure key={`${selectedMarker.type}:${selectedMarker.data.id}`} marker={selectedMarker} hideRideTracking/>
                        {selectedMarker.type === "hospital" && selectedMarker.data.phone && (
                            <Button asChild variant="ghost" className="w-full rounded-button surface-control font-semibold" size="sm">
                                <a href={`tel:${selectedMarker.data.phone}`}><Phone className="mr-2 h-4 w-4"/>Call facility</a>
                            </Button>
                        )}
                        {ivi && <Button variant="ghost" onClick={()=>ivi.open(sheetId,"Explain this record")}>Explain this record</Button>}
                        </>}
					</div>
				</div>
			</motion.div>
		</AnimatePresence>
	);
};
