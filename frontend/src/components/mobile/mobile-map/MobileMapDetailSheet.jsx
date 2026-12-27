import { MapRecordLink } from '../../map/MapRecordLink';
import { MapRecordIdentity, MapRecordDisclosure } from '../../map/MapRecordOverview';
import {CopilotActionButton} from '../../../features/copilot';
import {createMapRecordRequest} from '../../../features/copilot/finalDomainRequests';
import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCheck,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { Button } from '../../ui/button';
import mobileMotion from '../mobileMotion';
import { FOCUSED_SHEET_MATERIAL } from '../canon/constants';


export const MobileMapDetailSheet = ({ controller, setSelectedMarker }) => {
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

  return (
    <AnimatePresence>
      {selectedMarker && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={mobileMotion.spring}
          className="fixed left-3 right-3 z-40 mx-auto max-w-2xl"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 5rem)' }}
        >
          <div className={`relative max-h-[70dvh] overflow-y-auto rounded-sheet p-0 overscroll-contain ${FOCUSED_SHEET_MATERIAL}`}>
            <div className="w-12 h-1.5 bg-foreground/20 rounded-pill mx-auto my-3" />

            <button
              onClick={() => setSelectedMarker(null)}
              className="absolute right-5 top-4 flex h-11 w-11 items-center justify-center rounded-pill text-muted-foreground transition-all hover:bg-muted/30 hover:text-foreground active:scale-[0.96]"
              aria-label="Close details"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-4 pb-4">
              <div className="mb-3 pr-10"><MapRecordIdentity marker={selectedMarker}/></div>
              <div className="space-y-2">
                {selectedMarker.type === 'emergency' && (canManageRequests && emergencyActionState?.canDispatch || canCompleteFromMap) && (
                  <>
                    <div className="flex gap-2">
                      {canManageRequests && emergencyActionState?.canDispatch && (
                        <Button
                          className="h-12 flex-1 rounded-button bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-200"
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
                          className="h-12 flex-1 rounded-button bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-200"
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

                <MapRecordLink marker={selectedMarker}/>
                <MapRecordDisclosure key={`${selectedMarker.type}:${selectedMarker.data.id}`} marker={selectedMarker}/>
                <CopilotActionButton compact label="Explain this record" request={createMapRecordRequest({marker:selectedMarker})} onBeforeOpen={()=>setSelectedMarker(null)}/>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
