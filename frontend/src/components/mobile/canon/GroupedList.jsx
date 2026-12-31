// Mobile canon kit - the iOS-Settings grouped list (CANON_COMPONENT_SPECS S4):
// one frosted PANEL per recency bucket over the atlas; record rows separated
// by breathing room, not rules. Grouping is render-only (utils/groupByRecency).
//
// UsersPage.contract bans blur on its surfaces -> the frosted panel is a PROP
// (frosted={false} drops backdrop-blur-xl), never a fork.
import React, { useRef, useState } from 'react';
import { ChevronDown, Check, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { ROW_SEMANTICS, metricTrend } from '../../../config/rowSemantics';
import { groupByRecency } from '../../../utils/groupByRecency';
import { TapCard, TapButton } from './Tap';
import { FadingText } from '../../ui/FadingText';
import { Avatar, AvatarImage, AvatarFallback } from '../../ui/avatar';
import { SectionHeading } from '../../ui/SectionHeading';
import { revealDisclosure } from '../../../utils/revealDisclosure';
import { useFeedback } from '../../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';

// Long-press to enter multi-select — mirrored VERBATIM from the estate's selection
// primitive (MobileMetricList) so the canon row feels identical to the live selection
// pages (Organizations/Subscriptions/Doctors). Selection is OPT-IN (selectable=false by
// default): the four gold-standard pages that don't wire it render exactly as before.
const LONG_PRESS_MS = 420;
const LONG_PRESS_MOVE_TOLERANCE_PX = 10;

export const GROUP_PANEL_FROSTED = 'rounded-inner surface-group surface-page-elevation backdrop-blur-xl px-3 py-1.5';
export const GROUP_PANEL_FLAT = 'rounded-inner surface-group surface-page-elevation px-3 py-1.5';
// Action-only groups share Atlas instead of adding a painted enclosure.
export const GROUP_PANEL_CANVAS = 'px-3 py-1.5';
// Full-page groups use the existing page gutter and row padding; no second horizontal inset.
export const GROUP_PANEL_PAGE_CANVAS = 'py-1.5';
// A menu sheet already owns its Atlas plane. All ordinary groups within it
// use the same gutter as its navigation rows, including embedded page actions.
export const AtlasGroupPlane = React.createContext(false);

// Hairline whisper: /0.08 alpha, h-px, inset past the orb + gap (62px for 40px
// orbs, 56px for 36px orbs). The shared group supplies the trailing inset.
export const ROW_IDENTITY_TONES = {
  active: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
    danger: 'bg-destructive/14 text-destructive',
    warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
    primary: 'bg-sky-500/10 text-sky-700 dark:text-sky-200',
    invitation: 'bg-violet-500/10 text-violet-700 dark:text-violet-200',
    success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
    muted: 'bg-muted/34 text-muted-foreground',
};

const HAIRLINE_INSET = {
  62: 'h-px bg-[hsl(var(--muted-foreground)/0.08)] ml-[62px]',
  56: 'h-px bg-[hsl(var(--muted-foreground)/0.08)] ml-[56px]',
  52: 'h-px bg-[hsl(var(--muted-foreground)/0.08)] ml-[52px]',
  0: 'h-px bg-[hsl(var(--muted-foreground)/0.08)] ml-2',
};

export const Hairline = ({ inset = 62 }) => (
  <div data-canon-hairline className={`${HAIRLINE_INSET[inset] || HAIRLINE_INSET[62]}`} aria-hidden="true" />
);

// Only field/setting families can opt into a hairline when genuinely useful.
export const RowGroupDivider = ({family, needed=false, inset=62}) =>
  ROW_SEMANTICS[family]?.hairline === 'when-needed' && needed ? <Hairline inset={inset}/> : null;

// Group header: quiet sentence-case label + tabular count (never all-caps).
export const GroupPanel = ({ label, count, action, frosted = true, family = 'record', surface = 'grouped', children }) => {
  const onAtlasPlane = React.useContext(AtlasGroupPlane);
  const groupSurface = onAtlasPlane ? 'page' : surface;
  return (
  <div data-row-family={family}>
    <div className="flex items-center justify-between px-1 pb-2.5">
      <SectionHeading variant="group">{label}</SectionHeading>
      {action || <span className="text-xs font-medium text-muted-foreground tabular-nums">{count}</span>}
    </div>
    <div data-group-surface={groupSurface} className={groupSurface === "page" ? GROUP_PANEL_PAGE_CANVAS : groupSurface === "canvas" ? GROUP_PANEL_CANVAS : frosted ? GROUP_PANEL_FROSTED : GROUP_PANEL_FLAT}>
      {children}
    </div>
  </div>
  );
};

// The collapsed group has at most five visible rows, including disclosure.
// Keep any currently selected/followed record in its own group. If a bulk
// selection cannot fit in the four record slots, keep all records visible.
export function useOverviewDisclosure({items,limit=5,isPinned,getFirstExtra}){
  const [expanded,setExpanded]=useState(false);
  const firstExtra=useRef(null);
  const toggleRef=useRef(null);
  const recordLimit=Math.max(1,limit-1);
  const canExpand=items.length>limit;
  const pinned=isPinned?items.filter(isPinned):[];
  const pinnedSet=new Set(pinned);
  const forced=canExpand&&pinned.length>recordLimit;
  const visibleSet=new Set([...pinned,...items.filter(item=>!pinnedSet.has(item)).slice(0,Math.max(0,recordLimit-pinned.length))]);
  const collapsed=canExpand?items.filter(item=>visibleSet.has(item)):items;
  const hidden=items.filter(item=>!collapsed.includes(item));
  const shown=expanded||forced?items:collapsed;
  const toggle=(event)=>{
    const opening=!expanded;
    const keyboard=event.detail===0;
    setExpanded(opening);
    requestAnimationFrame(()=>{
      if (opening) {
        const target=getFirstExtra?.(items.indexOf(hidden[0]))||firstExtra.current;
        if (keyboard) target?.querySelector('button,[href],[tabindex="0"]')?.focus({preventScroll:true});
        revealDisclosure(target);
      } else {
        toggleRef.current?.focus({preventScroll:true});
        revealDisclosure(toggleRef.current);
      }
    });
  };
  return {shown,hidden,firstExtra,toggleRef,toggle,canExpand,expanded:expanded||forced,forced};
}

export const OverviewDisclosureButton=({label,disclosure})=>{
  const {canExpand,forced,expanded,hidden,toggle,toggleRef}=disclosure;
  if(!canExpand||forced)return null;
  const copy=expanded?'Show less':`Show ${hidden.length} more`;
  return <TapButton ref={toggleRef} onClick={toggle} aria-expanded={expanded} aria-label={`${copy}: ${label}`} className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-inner text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground">
    {copy}<ChevronDown size={16} aria-hidden="true" className={`transition-transform ${expanded?'rotate-180':''}`}/>
  </TapButton>;
};

// Mixed overview and directory groups reveal only the remaining loaded
// records. Full directories own filtering and pagination independently.
export const OverviewGroup = ({label,items,render,count,action,limit=5,frosted=false,hairlineInset=56,isPinned,surface="grouped"}) => {
  const disclosure=useOverviewDisclosure({items,limit,isPinned});
  const {shown,hidden,firstExtra}=disclosure;
  if (!items.length) return null;
  return <section aria-label={label} data-overview-group={label}>
    <GroupPanel label={label} count={count} action={action} frosted={frosted} surface={surface}>
      {shown.map((item)=><div key={item.id||item.query+'-'+items.indexOf(item)} ref={item===hidden[0]?firstExtra:undefined} data-overview-row>
        {render(item)}
      </div>)}
      <OverviewDisclosureButton label={label} disclosure={disclosure}/>
    </GroupPanel>
  </section>;
};

export const MetricTrend = ({comparison}) => {
  const model = metricTrend(comparison);
  if (!model) return null;
  const Icon = model.direction==='up'?ArrowUpRight:model.direction==='down'?ArrowDownRight:Minus;
  const tone = model.tone==='success'?'text-emerald-700 dark:text-emerald-200':model.tone==='danger'?'text-destructive':'text-muted-foreground';
  const delta = model.delta>0?'+'+model.delta:String(model.delta);
  return <span data-metric-trend={model.direction} className={`inline-flex items-center gap-1 text-xs tabular-nums ${tone}`} aria-label={`${delta}, versus ${model.period}`}><Icon size={13} aria-hidden="true"/>{delta}<span className="text-muted-foreground">vs {model.period}</span></span>;
};

// Compact read-only facts: the same identity/value anatomy for statistics and
// Copilot evidence. Longer values wrap without forcing a third card surface.
export const MetricRow = ({label,value,hint,icon:Icon,tone='muted',status,trend,stacked=false,...attributes}) => (
  <div className={`min-h-[54px] flex ${stacked?'items-start':'items-center'} gap-3 px-2 py-2`} {...attributes}>
    {Icon&&<span className={`h-9 w-9 flex shrink-0 items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[tone]}`}><Icon className="h-4 w-4" aria-hidden="true"/></span>}
    <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground [overflow-wrap:anywhere]">{label}</span>{stacked&&<span className="mt-0.5 block text-sm font-semibold text-foreground [overflow-wrap:anywhere]" aria-label={value===null?'Not reported':undefined}>{value===null?'—':value}</span>}{hint&&<span className="block text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{hint}</span>}{stacked&&status}{stacked&&<MetricTrend comparison={trend}/>}</span>
    {!stacked&&<span className="min-w-0 max-w-[46%] text-right"><span className="block text-sm font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]" aria-label={value===null?'Not reported':undefined}>{value===null?'—':value}</span>{status}<MetricTrend comparison={trend}/></span>}
  </div>
);

// Recency-bucketed list: buckets from groupByRecency (active_now..older, newest
// first, empty buckets dropped); rows render via the page's renderRow.
export const GroupedList = ({ items, getDate, getStatus, renderRow, frosted = true, hairlineInset = 62, groupLabel, isPinned, upcomingFirst = false, resolveGroups, surface = "page" }) => (
  <div className="space-y-[18px]">
    {(resolveGroups ? resolveGroups(items) : groupByRecency(items, getDate, getStatus, undefined, { upcomingFirst })).map(({ key, label, items: groupItems }) => (
      <OverviewGroup key={key} label={groupLabel?.(key,label) || label} count={groupItems.length} items={groupItems} render={renderRow} frosted={frosted} surface={surface} hairlineInset={hairlineInset} isPinned={isPinned}/>
    ))}
  </div>
);

// THE row anatomy (freshest donor: MobileVisits MobileVisitRow): 40px status-
// tinted orb -> identity (main title, muted optional subtext) -> semantic
// trailing value or glyph. No decorative forward caret. Card press 0.988 + CLICK feedback on
// pointerdown baked via TapCard. Row tap opens a detail sheet, never an inline
// dropdown.
export const ROW_TRAILING_META = 'text-xs font-normal leading-5 text-muted-foreground tabular-nums';
export const ROW_TRAILING_VALUE = 'text-sm font-semibold leading-5 text-foreground tabular-nums';
export const RowTrailingValue = ({children, label, primary=false}) => children==null||children===''?null:<span data-row-trailing-value aria-label={label} className={`min-w-0 max-w-[42%] shrink-0 text-right ${primary?ROW_TRAILING_VALUE:ROW_TRAILING_META} [overflow-wrap:anywhere]`}>{children}</span>;

export const MobileListRow = ({
  item,
  dataAttr = 'data-mobile-row',
  mapStageTarget,
  onOpen,
  ariaLabel,
  orbClass,
  icon: Icon,
  iconNode = null,
  iconSize = 20,
  spatialIdentity = false,
  avatarUrl,
  avatarInitials,
  title,
  meta,
  metaTitle,
  metaClassName = '',
  titleClassName = '',
  titleAdornment = null,
  trailing = null,
  compactTrailing = false,
  roomy = false,
  disabled = false,
  fadeOverflow = false,
  time,
  markerChip = null,
  pill,
  // Some directories (e.g. Pricing) have no lifecycle status in the data.
  // Legacy callers retain their existing status rail unless they opt out.
  showStatusRail = true,
  // Compact identity rows can carry the status on the orb instead of a third line.
  orbMarker = null,
  // Opt-in multi-select. Off by default -> the tap-only row is byte-identical for the
  // pages that don't wire selection. When on: long-press ENTERS selection; in selection
  // mode a tap toggles (instead of opening the sheet); the orb carries a check badge.
  selectable = false,
  selected = false,
  current = false,
  inlineDetail = false,
  layoutMotion = false,
  selectionMode = false,
  onToggleSelect,
  onLongPress,
}) => {
  const { triggerFromEvent } = useFeedback({optional:true});
  const longPressTimerRef = useRef(null);
  const longPressHandledRef = useRef(false);
  const touchStartRef = useRef({ x: 0, y: 0 });

  const clearLongPress = () => {
    if (longPressTimerRef.current) { clearTimeout(longPressTimerRef.current); longPressTimerRef.current = null; }
  };

  const armLongPress = (event) => {
    if (!selectable || selectionMode || !onLongPress) return; // long-press only ENTERS selection
    clearLongPress();
    longPressHandledRef.current = false;
    const touch = event?.touches?.[0];
    touchStartRef.current = { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 };
    const target = event?.currentTarget;
    const px = touch?.clientX ?? event?.clientX;
    const py = touch?.clientY ?? event?.clientY;
    longPressTimerRef.current = setTimeout(() => {
      longPressHandledRef.current = true;
      onLongPress(item);
      triggerFromEvent({ currentTarget: target, clientX: px, clientY: py }, { variant: FEEDBACK_TYPES.INFO, color: 'hsl(var(--spark))', haptic: true, sound: true });
    }, LONG_PRESS_MS);
  };

  const trackLongPressMove = (event) => {
    if (!longPressTimerRef.current) return;
    const touch = event?.touches?.[0];
    if (!touch) return;
    if (Math.abs(touch.clientX - touchStartRef.current.x) > LONG_PRESS_MOVE_TOLERANCE_PX
      || Math.abs(touch.clientY - touchStartRef.current.y) > LONG_PRESS_MOVE_TOLERANCE_PX) {
      clearLongPress();
    }
  };

  const handleClick = () => {
    if (longPressHandledRef.current) { longPressHandledRef.current = false; return; } // swallow the click after a long-press
    clearLongPress();
    if (selectable && selectionMode) onToggleSelect?.(item);
    else onOpen?.(item);
  };

  const handleContextMenu = (event) => {
    if (!selectable) return;
    event.preventDefault();
    clearLongPress();
    if (selectionMode) onToggleSelect?.(item);
    else onLongPress?.(item);
  };

  const selectionHandlers = selectable ? {
    onTouchStart: armLongPress,
    onTouchMove: trackLongPressMove,
    onTouchEnd: clearLongPress,
    onTouchCancel: clearLongPress,
    onMouseLeave: clearLongPress,
    onContextMenu: handleContextMenu,
    'aria-pressed': selected,
  } : {};

  return (
    <TapCard
      data-compact-list-card
      data-interactive-row
      {...(!layoutMotion ? { layout: false } : {})}
      disabled={disabled}
      onClick={handleClick}
      className={`group/row w-full flex items-center ${compactTrailing ? 'gap-2 px-1' : 'gap-3 px-2'} ${roomy?"min-h-[72px] py-4":"py-3"} text-left rounded-inner transition-colors hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06] active:bg-foreground/[0.06] dark:active:bg-white/[0.08]${selected || current ? ' bg-foreground/[0.06] dark:bg-white/[0.08]' : ''}`}
      style={selectable ? { WebkitTouchCallout: 'none' } : undefined}
      {...{ [dataAttr]: item.id }}
      data-map-stage-target={mapStageTarget}
      {...selectionHandlers}
      aria-current={current?'true':undefined}
      aria-haspopup={inlineDetail?undefined:"dialog"}
      aria-label={ariaLabel}
    >
      <span className={`h-10 w-10 shrink-0 rounded-pill flex items-center justify-center relative ${spatialIdentity ? 'spatial-identity' : 'identity-orb'} ${orbClass}`} style={spatialIdentity ? {background: 'transparent'} : undefined}>
        {avatarUrl || avatarInitials ? <Avatar className="h-full w-full text-sm" aria-hidden="true">{avatarUrl && <AvatarImage src={avatarUrl}/>}<AvatarFallback>{avatarInitials || 'U'}</AvatarFallback></Avatar> : iconNode ?? (Icon ? <Icon size={iconSize} /> : null)}
        {orbMarker && <span data-orb-status={orbMarker.status} title={orbMarker.label} aria-hidden="true" className={`absolute -bottom-px -right-px flex h-[17px] w-[17px] items-center justify-center rounded-pill identity-orb-marker ${orbMarker.className || "bg-inherit"}`}>
          {orbMarker.icon}
        </span>}
        {selectable && selected && (
          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-pill bg-foreground shadow-[0_0_0_3px_hsl(var(--background))] z-20">
            <Check size={10} className="text-background stroke-[4px]" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        {fadeOverflow ? (titleAdornment ? <div className="flex min-w-0 items-center gap-1"><FadingText as="p" title={typeof title==='string'?title:undefined} className={`text-identity leading-5 font-medium text-foreground ${titleClassName}`}>{title}</FadingText><span className="shrink-0">{titleAdornment}</span></div> : <FadingText as="p" title={typeof title==='string'?title:undefined} className={`text-identity leading-5 font-medium text-foreground ${titleClassName}`}>{title}</FadingText>) : <p className={`text-identity leading-5 font-medium text-foreground break-words ${titleClassName}`}>{title}</p>}
        {(meta!=null&&meta!==''||markerChip) && (fadeOverflow ? <FadingText as="p" data-clc-subtext title={metaTitle ?? (typeof meta==='string'?meta:undefined)} className={`mt-1 text-xs leading-[17px] text-muted-foreground ${metaClassName}`}>{meta}{markerChip&&<> · <span className="font-medium">{markerChip}</span></>}</FadingText> : <p data-clc-subtext className={`mt-1 text-xs leading-[17px] text-muted-foreground break-words ${metaClassName}`}>{meta}{markerChip&&<> · <span className="font-medium">{markerChip}</span></>}</p>)}
        {!orbMarker && showStatusRail && <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={`rounded-pill px-2.5 py-[5px] text-[11px] font-bold ${pill?.className || 'bg-muted/34 text-muted-foreground'}`}
            {...(pill?.dataStatus ? { 'data-status': pill.dataStatus } : {})}
          >{pill?.label || 'New'}</span>
          {time && <span className="text-xs leading-[15px] font-medium text-muted-foreground tabular-nums">{time}</span>}
        </span>}
      </div>
      {trailing}
    </TapCard>
  );
};
