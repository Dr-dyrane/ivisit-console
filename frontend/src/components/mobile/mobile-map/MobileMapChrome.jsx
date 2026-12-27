import React, {useState} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Loader2, RefreshCw, LocateFixed, Navigation } from 'lucide-react';
import {
  MapLayerControls,
  MapLoadingState,
  MapViewportSummary,
} from '../../map';
import mobileMotion from '../mobileMotion';
import { AppMapSheet } from '../../map/AppMapSheet';
import { MapRecordIdentity } from '../../map/MapRecordOverview';
import { KPI_TILE_REST } from '../../console/KpiStrip';

export const MobileMapChrome = ({
  activeRoutes,
  controller,
  focusSource,
  isSwitchingMap,
  locationStatus, demo, privateLocationView,
  mapData,
  mapLens,
  toggleLayer,
  driverMode = false,
  records = [],
  onSelectRecord,
}) => {
  const {
    error,
    handleFilter,
    handleRefresh,
    hasMapPoints,
    isRefreshing,
    loading,
    mapKPIs,
    mapNotice,
    selectedMarker,
    showInitialLoading,
    showRefreshState,
  } = controller;
  const { showLayers } = mapData;
  const [expandedGroups,setExpandedGroups] = useState({});
  const groups = [['emergency','Requests'],['hospital','Hospitals'],['ambulance','Ambulances']]
    .map(([type,label])=>({type,label,items:records.filter(record=>record.type===type)})).filter(group=>group.items.length);
  const hasStatusBanner = Boolean(showRefreshState || error || (!loading && !hasMapPoints));

  return (
    <>
      {showInitialLoading && <MapLoadingState mobile />}

      {!driverMode && !selectedMarker && (
        <AppMapSheet title="Map operations" initial="half">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight">Operations</h2>
            <div className="grid grid-cols-3 gap-2">
              {mapKPIs.map((item) => {
                const isActive = (mapData?.filter || 'all') === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleFilter(item)}
                    disabled={isSwitchingMap}
                    aria-pressed={isActive}
                    aria-label={`${item.label} requests, ${item.value}`}
                    className={`min-h-12 min-w-0 rounded-button px-3 py-2 text-left transition-all active:scale-[0.96] disabled:opacity-50 ${isActive ? 'bg-foreground/[0.15] text-foreground' : KPI_TILE_REST}`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"><span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-pill ${item.id === "ambulance" ? "bg-sky-500" : item.id === "bed" ? "bg-emerald-500" : "bg-muted-foreground"}`} />{item.label}</span>
                    <span className="block text-lg font-semibold leading-none">{item.value}</span>
                  </button>
                );
              })}
            </div>
            <MapViewportSummary
              compact
              lens={mapLens}
              locationStatus={locationStatus} demo={demo} privateLocationView={privateLocationView}
              focusSource={focusSource}
              routeCount={activeRoutes.length}
            />
            {!privateLocationView && records.length > 0 && <div className="space-y-2" aria-label="Visible map records">
              {groups.map(({type,label,items})=>{
                const expanded=Boolean(expandedGroups[type]);
                return <div key={type} className="space-y-1">
                  <h3 className="px-2 pt-2 text-xs font-medium text-muted-foreground">{label}</h3>
                  {(expanded || items.length<=5 ? items : items.slice(0,4)).map(({data}) => <button key={`${type}:${data.id}`} type="button" onClick={()=>onSelectRecord?.({type,data})} className="w-full rounded-card surface-control px-3 py-2 text-left hover:bg-card">
                    <MapRecordIdentity marker={{type,data}}/>
                  </button>)}
                  {items.length>5 && <button type="button" className="w-full py-2 text-sm font-medium" aria-expanded={expanded} onClick={()=>setExpandedGroups(current=>({...current,[type]:!expanded}))}>{expanded?'Show less':`Show ${items.length-4} more`}</button>}
                </div>;
              })}
            </div>}
          </div>
        </AppMapSheet>
      )}

      <AnimatePresence mode="wait">
        {(showRefreshState || error || (!loading && !hasMapPoints)) && (
          <motion.div
            key={error ? 'error' : showRefreshState ? 'refreshing' : 'empty'}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className={`pointer-events-auto absolute left-3 right-3 z-[75] mx-auto max-w-2xl ${'top-[calc(env(safe-area-inset-top)+3.5rem)]'}`}
          >
            <div className="chrome-glass flex min-h-12 items-center gap-3 rounded-card px-4 py-3 shadow-e3">
              {!error && showRefreshState && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-foreground/70" />
              )}
              {error && <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />}
              <p
                className="min-w-0 flex-1 text-xs font-medium text-foreground/80"
                role={error ? 'alert' : 'status'}
                aria-live="polite"
              >
                {error
                  ? 'Map data could not be refreshed.'
                  : showRefreshState
                    ? 'Updating map data'
                    : 'No map points are available in this scope.'}
              </p>
              {error && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing || loading}
                  className="min-h-10 rounded-button bg-foreground/[0.08] px-3 text-xs font-semibold text-foreground active:scale-[0.96] disabled:opacity-50"
                >
                  Retry
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {mapNotice && !error && !loading && !isRefreshing && (
        <p className="sr-only" role="status" aria-live="polite">{mapNotice}</p>
      )}

      {!selectedMarker && <div
        className="app-map-controls absolute right-4 z-[100] flex flex-col items-end gap-3 transition-[bottom] duration-200"
        style={{
          bottom: 'auto',
          top: `calc(env(safe-area-inset-top) + ${hasStatusBanner ? '7.5rem' : '4rem'})`,
        }}
      >
        <motion.button
          whileTap={mobileMotion.press.control}
          onClick={(event) => {
            event.stopPropagation();
            handleRefresh();
          }}
          disabled={loading || isRefreshing}
          className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-button chrome-glass disabled:opacity-60"
          aria-label={loading || isRefreshing ? 'Refreshing map' : 'Refresh map'}
          aria-busy={loading || isRefreshing}
        >
          <RefreshCw
            size={20}
            className={`${loading || isRefreshing ? 'animate-spin' : ''} text-foreground/70`}
          />
        </motion.button>

        <motion.button
          whileTap={mobileMotion.press.control}
          onClick={() => window.dispatchEvent(new Event('mapRecenterRequested'))}
          disabled={locationStatus === 'locating'}
          aria-busy={locationStatus === 'locating'}
          aria-label={privateLocationView ? 'Return to Demo operations' : 'My location'}
          className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-button chrome-glass disabled:opacity-60"
        >
          {privateLocationView ? <Navigation size={20} /> : <LocateFixed size={20} />}
        </motion.button>
        {!driverMode && <MapLayerControls showLayers={showLayers} setShowLayers={toggleLayer} />}
      </div>}
    </>
  );
};
