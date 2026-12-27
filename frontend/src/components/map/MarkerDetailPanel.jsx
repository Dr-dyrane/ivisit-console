import {CopilotActionButton} from '../../features/copilot';
import {createMapRecordRequest} from '../../features/copilot/finalDomainRequests';
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { AlertTriangle, Ambulance, Hospital, Phone, Send, CheckCheck, X, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { dispatchEmergency, completeEmergency } from '../../services/emergencyResponseService';
import { getEmergencyActionState } from '../../utils/emergencyActions';
import { toast } from 'sonner';
// PULLBACK NOTE: Added imports for patient data standardization and location display
// NEW: import { getStandardizedPatient } from '../../utils/patientUtils";
import { getStandardizedPatient } from '../../utils/patientUtils';
import { MapRecordLink } from './MapRecordLink';
import { LocationCell } from '../ui/LocationCell';
import { FOCUSED_SHEET_MATERIAL } from '../mobile/canon/constants';

const statusLabel = (value, fallback = '') => {
	const text = String(value || fallback).replace(/[_-]+/g, ' ');
	return text.charAt(0).toUpperCase() + text.slice(1);
};

export const MarkerDetailPanel = ({ selectedMarker, setSelectedMarker, onRefresh }) => {
	const { canOperateDispatch } = useAuth();
	const canManageRequests = Boolean(canOperateDispatch?.());
	const [mapCommand, setMapCommand] = useState(null);
	const [confirmClose, setConfirmClose] = useState(false);

	useEffect(() => {
		setMapCommand(null);
		setConfirmClose(false);
	}, [selectedMarker?.type, selectedMarker?.data?.id]);

	if (!selectedMarker) return null;

	// PULLBACK NOTE: NEW - Get standardized patient data for emergencies
	// OLD: Used selectedMarker.data.name directly
	// NEW: Uses getStandardizedPatient for consistent patient info across app
	const patientData = selectedMarker.type === "emergency" ? getStandardizedPatient(selectedMarker.data) : null;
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
				initial={{ opacity: 0, x: 8 }}
				animate={{ opacity: 1, x: 0 }}
				exit={{ opacity: 0, x: 8 }}
				className="absolute top-4 right-4 z-[400] w-80 max-w-[calc(100%_-_2rem)]"
			>
				<div className={`max-h-[min(70dvh,36rem)] overflow-y-auto rounded-sheet p-4 overscroll-contain ${FOCUSED_SHEET_MATERIAL}`}>
					<div className="space-y-3">
						<header className="flex items-center gap-3">
							<div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-icon ${selectedMarker.type === 'emergency' ? 'bg-destructive/10 text-destructive' : selectedMarker.type === 'ambulance' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' : 'bg-sky-500/10 text-sky-600 dark:text-sky-300'}`}>
								{selectedMarker.type === 'emergency' ? <AlertTriangle /> : selectedMarker.type === 'ambulance' ? <Ambulance /> : <Hospital />}
							</div>
							<div className="min-w-0 flex-1">
								<h3 className="text-base font-semibold [overflow-wrap:anywhere]">{patientData?.name || selectedMarker.data.name || selectedMarker.data.call_sign || (selectedMarker.data.id ? `#${selectedMarker.data.id.slice(-6)}` : 'Map point')}</h3>
								<p className="text-xs text-muted-foreground">{statusLabel(selectedMarker.type)} - {statusLabel(selectedMarker.data.status, 'Status not recorded')}</p>
							</div>
							<button type="button" onClick={() => setSelectedMarker(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-foreground/[0.045] text-muted-foreground hover:text-foreground" aria-label="Close details">
								<X className="h-4 w-4" />
							</button>
						</header>
						<MapRecordLink marker={selectedMarker} />
      <CopilotActionButton compact label="Explain this record" request={createMapRecordRequest({marker:selectedMarker})} onBeforeOpen={()=>setSelectedMarker(null)}/>

						{selectedMarker.type === "emergency" && (
							<div className="space-y-4">
								<div className="flex items-center gap-2">
									<span
										className={`inline-flex rounded-pill px-3 py-1 text-xs font-semibold ${selectedMarker.data.priority === "critical"
											? "bg-destructive text-destructive-foreground"
											: selectedMarker.data.priority === "high"
												? "bg-amber-500/10 text-amber-700 dark:text-amber-200"
												: "bg-sky-500/10 text-sky-700 dark:text-sky-200"
											}`}
									>
										{selectedMarker.data.priority || "Not recorded"}
									</span>
									<span className="inline-flex rounded-pill bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
										{selectedMarker.data.status}
									</span>
								</div>

								{patientData?.phone && (
									<div className="p-3 rounded-inner bg-muted/30">
										<div className="flex items-start gap-2 text-sm">
											<Phone className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
											<span className="font-normal">
												{patientData.phone}
											</span>
										</div>
									</div>
								)}

								{/* PULLBACK NOTE: Replaced raw location display with LocationCell */}
								{/* OLD: <MapPin> + selectedMarker.data.location */}
								{/* NEW: LocationCell with PostGIS geometry support */}
								<div className="p-3 rounded-inner bg-muted/30">
									<LocationCell
										location={selectedMarker.data.patient_location}
										pickupLocation={selectedMarker.data.pickup_location}
										responderLocation={selectedMarker.data.responder_location}
									/>
								</div>

								<div className="flex gap-2">
									{/* Send unit for unassigned emergencies */}
									{canManageRequests && emergencyActionState?.canDispatch && (
											<Button
										className="flex-1 rounded-button bg-emerald-600 font-semibold text-white shadow-e2 hover:bg-emerald-500"
												size="lg"
												disabled={commandBusy}
												aria-busy={mapCommand === "send"}
												onClick={async () => {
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
												{mapCommand === "send" ? "Sending" : "Send unit"}
											</Button>
										)}

									{/* Close completed emergencies */}
									{canCompleteFromMap && (
											<Button
										className="flex-1 rounded-button bg-sky-600 font-semibold text-white shadow-e2 hover:bg-sky-500"
												size="lg"
												disabled={commandBusy}
												aria-busy={mapCommand === "close"}
												data-confirming={confirmClose ? "true" : "false"}
											onClick={async () => {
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
							</div>
						)}

						{selectedMarker.type === "ambulance" && (
							<div className="space-y-4">
								<div className="grid grid-cols-2 gap-3">
									<div className="p-3 rounded-inner bg-muted/30 text-center">
										<p className="text-xs text-muted-foreground font-semibold">
											Status
										</p>
										<p
											className={`font-bold ${selectedMarker.data.status === "available"
												? "text-emerald-600 dark:text-emerald-300"
												: "text-amber-600 dark:text-amber-300"
												}`}
										>
											{statusLabel(selectedMarker.data.status, 'Not recorded')}
										</p>
									</div>
									<div className="p-3 rounded-inner bg-muted/30 text-center">
										<p className="text-xs text-muted-foreground font-semibold">
											Type
										</p>
										<p className="font-bold">
											{selectedMarker.data.type || "Not recorded"}
										</p>
									</div>
								</div>
								<div className="p-3 rounded-inner bg-muted/30 flex justify-between items-center">
									<span className="text-sm font-medium text-muted-foreground">
										Vehicle No.
									</span>
									<span className="font-semibold font-mono">
										{selectedMarker.data.vehicle_number}
									</span>
								</div>
							</div>
						)}

						{selectedMarker.type === "hospital" && (
							<div className="space-y-4">
								<p className="text-sm text-muted-foreground leading-snug">
									{selectedMarker.data.address}
								</p>
								<div className="grid grid-cols-2 gap-3">
									<div className="p-3 rounded-inner bg-muted/30">
										<p className="text-xs text-muted-foreground font-semibold mb-1">
											Beds
										</p>
										<p className="font-bold text-2xl text-sky-600 dark:text-sky-300">
											{selectedMarker.data.available_beds ?? "Not recorded"}
										</p>
									</div>
									<div className="p-3 rounded-inner bg-muted/30">
										<p className="text-xs text-muted-foreground font-semibold mb-1">
											Fleet
										</p>
										<p className="font-bold text-2xl">
											{selectedMarker.data.ambulances_count ?? "Not recorded"}
										</p>
									</div>
								</div>
								{selectedMarker.data.phone && (
									<Button asChild variant="ghost" className="w-full rounded-button bg-muted/30 font-semibold hover:bg-muted/50" size="sm">
										<a href={`tel:${selectedMarker.data.phone}`}>
											<Phone className="mr-2 h-4 w-4" />
											Call facility
										</a>
									</Button>
								)}
							</div>
						)}
					</div>
				</div>
			</motion.div>
		</AnimatePresence>
	);
};
