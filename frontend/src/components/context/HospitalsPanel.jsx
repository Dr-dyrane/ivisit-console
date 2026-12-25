import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bed,
  ChevronRight,
  Copy,
  FileCheck,
  Filter,
  Hospital,
  Loader2,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { GroupPanel, Hairline, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import {requestScopedHospitalOpen} from '../pages/hospitals/hospitalPanelNavigation';

const toCount = (value, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const statusTone = {
  available: {
    label: 'Available',
    iconClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
    chipClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
  },
  busy: {
    label: 'Busy',
    iconClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
    chipClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
  },
  full: {
    label: 'Full',
    iconClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
    chipClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
  },
  inactive: {
    label: 'Inactive',
    iconClass: 'bg-muted/40 text-muted-foreground',
    chipClass: 'bg-muted/40 text-muted-foreground',
  },
};

const getStatusTone = (status) => statusTone[status] || statusTone.available;

const getFacilityTitle = (hospital) => (
  hospital?.name ||
  hospital?.facility_name ||
  (hospital?.id ? `Facility ${String(hospital.id).slice(0, 4)}` : 'Facility record')
);

const getFacilityLocation = (hospital) => (
  hospital?.city ||
  hospital?.address ||
  hospital?.state ||
  'Location not set'
);

export const HospitalsPanel = ({ hospitalContext }) => {
  const navigate = useNavigate();
  const {isPhone}=useBreakpoint();
  const context = hospitalContext || {};
  const stats = context.stats || {};
  const recent = Array.isArray(context.recent) ? context.recent : [];
  const hasContext = Boolean(hospitalContext);
  const loading = Boolean(context.loading) || !hasContext;
  const total = toCount(stats.total ?? context.count, recent.length);
  const available = toCount(stats.available, 0);
  const full = toCount(stats.full, 0);
  const errorMessage = context.errorMessage;
  // Focused-facility native quick actions (user arbitration #2 decision 3): the
  // panel offers what the operator can DO with the focused record right now --
  // call it, open it on a map, copy its ID -- each honestly disabled when the
  // focused facility lacks that datum. Create is DB-enforced fail-closed, so
  // the panel's page-level working action is the approval queue, not Add.
  const focused = context.focusedHospital || null;
  const contactPhone = focused?.phone || null;
  const facilityLat = Number(focused?.latitude);
  const facilityLng = Number(focused?.longitude);
  const hasCoords = focused?.latitude != null && focused?.longitude != null && Number.isFinite(facilityLat) && Number.isFinite(facilityLng);
  const facilityId = focused?.display_id || null;
  const [panelNotice, setPanelNotice] = React.useState('Facility actions ready.');

  React.useEffect(() => {
    if (errorMessage) {
      setPanelNotice('Facilities did not fully refresh. The page can retry.');
    }
  }, [errorMessage]);

  const handleApprovals = () => {
    setPanelNotice('Opening facility approvals.');
    window.dispatchEvent(new CustomEvent('closeMobileMenu'));
    window.dispatchEvent(new CustomEvent('closeContextPanel'));
    navigate('/verification?queue=organizations');
  };

  const handleOpenAnalytics = () => {
    setPanelNotice('Opening facility statistics.');
    window.dispatchEvent(new CustomEvent('openAnalyticsModal'));
  };

  const handleOpenFilters = () => {
    setPanelNotice('Opening filters.');
    window.dispatchEvent(new CustomEvent('openFilters'));
  };

  const handleOpenRecent = hospital => {
    if(!loading&&requestScopedHospitalOpen(hospital?.id)){
      window.dispatchEvent(new CustomEvent('closeMobileMenu'));
      window.dispatchEvent(new CustomEvent('closeContextPanel'));
      return;
    }
    setPanelNotice('This facility could not be opened. Finish the current action or check the facility list.');
  };

  const handleContact = () => {
    if (!contactPhone) {
      setPanelNotice('Focus a facility with a phone number to call it.');
      return;
    }
    setPanelNotice(`Calling ${contactPhone}.`);
    window.location.href = `tel:${contactPhone}`;
  };

  const handleOpenMaps = () => {
    if (!hasCoords) {
      setPanelNotice('Focus a facility with coordinates to open the map.');
      return;
    }
    setPanelNotice('Opening in maps.');
    window.open(`https://www.google.com/maps/search/?api=1&query=${facilityLat},${facilityLng}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyId = async () => {
    if (!facilityId) {
      setPanelNotice('Focus a facility to copy its ID.');
      return;
    }
    try {
      await navigator.clipboard.writeText(facilityId);
      setPanelNotice(`Copied ${facilityId}.`);
    } catch (error) {
      setPanelNotice('Copy failed -- select the ID manually.');
    }
  };

  // Phone uses the same scoped handlers and data as the wide panel, with the
  // approved shared group, identity and tap primitives. No extra overview.
  if (isPhone) {
    const closeToDirectory=()=>{
      window.dispatchEvent(new CustomEvent('closeMobileMenu'));
      window.dispatchEvent(new CustomEvent('closeContextPanel'));
    };
    const actionRow=({label,Icon,onClick,tone='muted',disabled=false,meta,ariaLabel=label,chevron=true})=>(
      <TapCard key={label} aria-label={ariaLabel} disabled={disabled} onClick={onClick} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45">
        <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true"/></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground break-words">{label}</span>{meta&&<span className="block text-xs text-muted-foreground">{meta}</span>}</span>
        {chevron&&<ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>}
      </TapCard>
    );
    const actions=[
      {label:'Approvals',Icon:FileCheck,onClick:handleApprovals,tone:'primary'},
      {label:'Stats',Icon:BarChart3,onClick:handleOpenAnalytics,tone:'muted'},
      {label:'Filters',Icon:Filter,onClick:handleOpenFilters,tone:'muted'},
    ];
    const facilityActions=[
      {label:'Call',Icon:Phone,onClick:handleContact,disabled:!contactPhone,chevron:false,tone:'success'},
      {label:'Maps',Icon:Navigation,onClick:handleOpenMaps,disabled:!hasCoords,chevron:false,tone:'primary'},
      {label:'Copy ID',Icon:Copy,onClick:handleCopyId,disabled:!facilityId,chevron:false},
    ];
    const shown=recent.slice(0,4);
    return <div className="space-y-5 px-1" data-phone-hospital-actions>
      <GroupPanel label="Hospital actions" frosted={false}>
        {actions.map((action,index)=><React.Fragment key={action.label}>{index>0&&<Hairline inset={56}/>} {actionRow(action)}</React.Fragment>)}
      </GroupPanel>
      {focused&&<GroupPanel label={getFacilityTitle(focused)} frosted={false}>
        {facilityActions.map((action,index)=><React.Fragment key={action.label}>{index>0&&<Hairline inset={56}/>} {actionRow(action)}</React.Fragment>)}
      </GroupPanel>}
      {panelNotice!=='Facility actions ready.'&&panelNotice&&<p className="px-1 text-xs text-muted-foreground" role="status" aria-live="polite">{panelNotice}</p>}
      <GroupPanel label="Hospitals in this view" count={loading||errorMessage?undefined:total} frosted={false}>
        {shown.map((hospital,index)=>{
          const tone=statusTone[hospital.status];
          return <React.Fragment key={hospital.id||index}>{index>0&&<Hairline inset={56}/>}
            <TapCard aria-label={`Open ${getFacilityTitle(hospital)}`} disabled={loading||!hospital.id} onClick={()=>handleOpenRecent(hospital)} className="w-full min-h-[64px] flex items-center gap-3 px-2 py-3 rounded-inner text-left enabled:hover:bg-foreground/[0.05] disabled:opacity-45">
              <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${tone?.iconClass||ROW_IDENTITY_TONES.muted}`}><Hospital size={18} aria-hidden="true"/></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium break-words text-foreground">{getFacilityTitle(hospital)}</span><span className="block text-xs text-muted-foreground break-words">{getFacilityLocation(hospital)}</span><span className={`inline-flex mt-1 text-[11px] font-medium ${tone?.chipClass||'text-muted-foreground'} rounded-pill px-2 py-1`}>{tone?.label||'Status unavailable'}</span></span>
              <ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>
            </TapCard>
          </React.Fragment>;
        })}
        {shown.length===0&&<p className="px-2 py-4 text-sm text-muted-foreground">{loading?'Loading facilities.':errorMessage?'Facilities could not be refreshed.':'No facilities in the current view.'}</p>}
        {!loading&&total>shown.length&&<><Hairline inset={0}/>{actionRow({label:'View all',Icon:Hospital,onClick:closeToDirectory,tone:'muted'})}</>}
      </GroupPanel>
    </div>;
  }
  return (
    <div className="space-y-3">
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="space-y-3"
        aria-label="Facilities overview"
      >
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Facilities overview
        </p>

        {/* First card matches the Requests/Visits panel hero exactly: the card
            radius token (the sheet radius was too round -- a sheet curve on a
            KPI card) + shadow-e2-lift (the glance-tile elevation, VisitsPanel). */}
        <div className="rounded-card bg-sky-500/10 p-4 text-sky-900 shadow-e2-lift transition-[background,box-shadow,transform] duration-200 hover:-translate-y-0.5 dark:text-sky-100">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-700/75 dark:text-sky-100/70">
                Current route scope
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-normal text-foreground">
                {loading ? '...' : total}
              </p>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                {total === 1 ? 'Facility in this view' : 'Facilities in this view'}
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-icon bg-background/55 text-sky-700 dark:text-sky-200">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Hospital className="h-5 w-5" />}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-inner bg-emerald-500/10 p-3 text-emerald-800 shadow-e2 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-icon bg-background/55">
                <MapPin className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-semibold tracking-normal text-foreground">
                  {loading ? '...' : available}
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Available
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-inner bg-amber-500/10 p-3 text-amber-800 shadow-e2 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-icon bg-background/55">
                <Bed className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-semibold tracking-normal text-foreground">
                  {loading ? '...' : full}
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Full
                </span>
              </span>
            </div>
          </div>
        </div>
      </motion.section>

      <section className="space-y-2" aria-label="Panel actions">
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Panel actions
        </p>
        <div className="grid grid-cols-3 gap-2">
          {/* Page-level working action (arbitration #2): the domain's real
              adjacent write surface -- the facility approval queue -- replaces
              the DB-fail-closed Add. Same decoded action as the navbar/FAB. */}
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleApprovals}
            className="group flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-inner bg-sky-500/10 px-2 text-sky-700 shadow-e2 transition-[background,box-shadow,transform] duration-200 hover:bg-sky-500/15 dark:text-sky-200"
            title="Review pending facility approvals"
          >
            <FileCheck className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Approvals</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleOpenAnalytics}
            className="group flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-inner bg-cyan-500/10 px-2 text-cyan-700 shadow-e2 transition-[background,box-shadow,transform] duration-200 hover:bg-cyan-500/15 dark:text-cyan-200"
            title="View facility statistics"
          >
            <BarChart3 className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Stats</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleOpenFilters}
            className="group flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-inner bg-muted/34 px-2 text-muted-foreground shadow-e2 transition-[background,box-shadow,transform] duration-200 hover:bg-muted/44 hover:text-foreground"
            title="Filter facilities"
          >
            <Filter className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Filter</span>
          </motion.button>
        </div>

        {/* Focused-facility native quick actions (arbitration #2 decision 3):
            what the operator can do with the focused record right now -- call,
            open on a map, copy its ID. Each honestly disabled when the focused
            facility lacks that datum; the whole group hides when none focused. */}
        {focused && (
          <div className="grid grid-cols-3 gap-2">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleContact}
              disabled={!contactPhone}
              className="group flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-inner bg-muted/24 px-2 text-muted-foreground shadow-e2 transition-[background,box-shadow,transform] duration-200 hover:bg-muted/34 disabled:cursor-not-allowed disabled:opacity-55"
              title={contactPhone ? `Call ${contactPhone}` : 'This facility has no phone number'}
              aria-disabled={!contactPhone}
              data-state={contactPhone ? 'idle' : 'unavailable'}
            >
              <Phone className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Call</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenMaps}
              disabled={!hasCoords}
              className="group flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-inner bg-muted/24 px-2 text-muted-foreground shadow-e2 transition-[background,box-shadow,transform] duration-200 hover:bg-muted/34 disabled:cursor-not-allowed disabled:opacity-55"
              title={hasCoords ? 'Open this facility in maps' : 'This facility has no coordinates'}
              aria-disabled={!hasCoords}
              data-state={hasCoords ? 'idle' : 'unavailable'}
            >
              <Navigation className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Maps</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleCopyId}
              disabled={!facilityId}
              className="group flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-inner bg-muted/24 px-2 text-muted-foreground shadow-e2 transition-[background,box-shadow,transform] duration-200 hover:bg-muted/34 disabled:cursor-not-allowed disabled:opacity-55"
              title={facilityId ? `Copy ${facilityId}` : 'This facility has no record ID'}
              aria-disabled={!facilityId}
              data-state={facilityId ? 'idle' : 'unavailable'}
            >
              <Copy className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">Copy ID</span>
            </motion.button>
          </div>
        )}
        <p className="px-1 text-xs font-medium text-muted-foreground" role="status" aria-live="polite">
          {panelNotice}
        </p>
      </section>

      <section className="space-y-2" aria-label="Current list">
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Current list
        </p>

        <div className="space-y-2">
          {recent.map((hospital, index) => {
            const tone = getStatusTone(hospital?.status);

            return (
              <motion.button
                type="button"
                key={hospital?.id || index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                disabled={loading||!hospital?.id}
                onClick={()=>handleOpenRecent(hospital)}
                aria-label={`Open ${getFacilityTitle(hospital)}`}
                className="group w-full rounded-inner bg-background/46 p-3 text-left shadow-[0_12px_36px_rgb(0_0_0/0.10)] transition-[background,box-shadow,transform] duration-200 enabled:hover:-translate-y-0.5 enabled:hover:bg-muted/36 focus-visible:bg-muted/60 focus-visible:shadow-e2-strong disabled:cursor-default"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon transition-transform duration-200 group-hover:scale-105 ${tone.iconClass}`}>
                      <Hospital className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block max-w-[150px] truncate text-sm font-semibold text-foreground">
                        {getFacilityTitle(hospital)}
                      </span>
                      <span className="mt-0.5 block truncate text-xs font-medium text-muted-foreground">
                        {getFacilityLocation(hospital)}
                      </span>
                    </span>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5"><span className={`rounded-pill px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${tone.chipClass}`}>
                    {tone.label}
                  </span>{!loading&&hospital?.id&&<ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true"/>}</span>
                </div>
              </motion.button>
            );
          })}

          {!loading && recent.length === 0 && (
            <div className="rounded-inner bg-muted/24 px-4 py-5 text-center text-xs font-medium text-muted-foreground">
              No facilities in the current view.
            </div>
          )}

          {loading && recent.length === 0 && (
            <div className="rounded-inner bg-muted/24 px-4 py-5 text-center text-xs font-medium text-muted-foreground">
              Loading facilities.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
