import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bed,
  ChevronRight,
  Copy,
  FileCheck,
  Filter,
  Hospital,
  Navigation,
  Phone,
} from 'lucide-react';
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
  const context = hospitalContext || {};
  const stats = context.stats || {};
  const recent = Array.isArray(context.recent) ? context.recent : [];
  const hasContext = Boolean(hospitalContext);
  const loading = Boolean(context.loading) || !hasContext;
  const total = toCount(stats.total ?? context.count, recent.length);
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
  {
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
};
