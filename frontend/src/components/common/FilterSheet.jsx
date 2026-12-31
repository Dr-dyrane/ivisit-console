import { useState, useEffect, useId, useRef, Fragment } from 'react';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Slider } from '../ui/slider';
import { X, Search, Check } from 'lucide-react';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { WorkflowTapButton } from '../mobile/canon/WorkflowTapButton';
import { TapCard, TapButton } from '../mobile/canon/Tap';
import { GroupPanel, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { DetailRailActions } from '../console/WorkspaceStage';
import { motion, AnimatePresence } from 'framer-motion';
import { FOCUSED_SHEET_MATERIAL } from '../mobile/canon/constants';
import { useBreakpoint } from '../../hooks/useBreakpoint';

// Category icons communicate what a record IS. Operational states use a simple
// colored dot even when the same identity has a glyph elsewhere.
const CATEGORY_FILTER_KEYS = new Set(['category','type','specialization','specialty','visit_type','care_mode','provider_type','role','facet','record_source']);
const FilterOptionIdentity = ({ option, filter, compact = false }) => {
  const Icon = (filter.identity === 'category' || CATEGORY_FILTER_KEYS.has(filter.key)) ? option.icon : null;
  const tone = ROW_IDENTITY_TONES[option.tone] || ROW_IDENTITY_TONES.muted;
  return <span className={`flex ${compact?'h-7 w-7':'h-9 w-9'} shrink-0 items-center justify-center ${Icon?`rounded-pill ${tone}`:tone.split(' ').filter(c=>c.includes('text-')).join(' ')}`}>
    {Icon ? <Icon className="h-4 w-4" data-filter-identity={option.value} aria-hidden="true"/> : <span className="h-2.5 w-2.5 rounded-pill bg-current" style={option.color?{backgroundColor:option.color}:undefined} data-filter-dot={option.value} aria-hidden="true"/>}
  </span>;
};

const filterInputClassName = 'w-full rounded-inner bg-background/60 px-3 py-2.5 text-sm transition-[background,box-shadow] focus-visible:shadow-[0_0_0_2px_hsl(var(--foreground)/0.22)] dark:bg-white/[0.06]';
const filterBackdropTransition = { duration: 0.18, ease: [0.21, 0.47, 0.32, 0.98] };
const filterSheetTransition = { duration: 0.22, ease: [0.21, 0.47, 0.32, 0.98] };

export const FilterSheet = ({
  isOpen,
  onOpenChange,
  filterSchema = [],
  normalizeValues = values => values,
  onApply,
  initialValues = {},
  resetValues = null,
  resetLabel = 'Reset',
  title = 'Filters',
  description = 'Adjust this view, then apply the filters.',
  viewToggle = null,
  isMobile = false,
  workflowPresentation = false
}) => {
  const { isTablet, usesCompactNavigation } = useBreakpoint();
  const [filters, setFilters] = useState(initialValues);
  const prevInitialValuesRef = useRef();
  const previousOpenRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const isTabletSheet = Boolean(isMobile && isTablet);
  const usesSheetPresentation = Boolean(isMobile && usesCompactNavigation);
  const canonicalPhone = workflowPresentation;

  useEffect(() => {
    if ((canonicalPhone && isOpen && !previousOpenRef.current) || JSON.stringify(initialValues) !== JSON.stringify(prevInitialValuesRef.current)) {
      setFilters(initialValues);
      prevInitialValuesRef.current = initialValues;
    }
    previousOpenRef.current=isOpen;
  }, [initialValues,isOpen,canonicalPhone]);

  useEffect(() => {
    if (!usesSheetPresentation || canonicalPhone) return;

    const bottomBar = document.getElementById('dynamic-bottom-bar');
    if (bottomBar) {
      if (isOpen) {
        bottomBar.style.display = 'none';
      } else {
        bottomBar.style.display = '';
      }
    }

    return () => {
      if (bottomBar) {
        bottomBar.style.display = '';
      }
    };
  }, [isOpen, usesSheetPresentation,canonicalPhone]);

  useEffect(() => {
    if (!isOpen || canonicalPhone || typeof window === 'undefined') return;
    window.dispatchEvent(new Event('modal-opened'));
  }, [isOpen,canonicalPhone]);

  useEffect(() => {
    if (!isOpen || canonicalPhone) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onOpenChange(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpenChange,canonicalPhone]);

  const resolvedSchema = typeof filterSchema === 'function' ? filterSchema(filters) : filterSchema;
  const handleFilterChange = (key, value) => {
    setFilters(prev => normalizeValues({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApply(filters);
    onOpenChange(false);
  };

  const handleReset = () => {
    setFilters(normalizeValues(resetValues || initialValues));
  };

  const applyDatePreset=(key,days)=>{
    const end=new Date(),start=new Date();
    start.setDate(start.getDate()-days);
    handleFilterChange(key,{start:start.toISOString().split('T')[0],end:end.toISOString().split('T')[0]});
  };
  const renderFilterControl = (filter) => {
    const { key, type, label, options, min, max, step, dependsOn } = filter;
    const currentValue = filters[key];

    // Smart Conditional Logic
    if (dependsOn) {
      const dependencyValue = filters[dependsOn.key];
      // Dependency is NOT met if:
      // 1. Dependency value is empty/null
      if (!dependencyValue || (Array.isArray(dependencyValue) && dependencyValue.length === 0)) {
        return null;
      }
      // 2. Dependency value (array) does NOT include the required value
      if (Array.isArray(dependencyValue) && !dependencyValue.includes(dependsOn.value)) {
        return null;
      }
      // 3. Dependency value (single) does NOT match required value
      if (!Array.isArray(dependencyValue) && dependencyValue !== dependsOn.value) {
        return null;
      }
    }

    // All canonical single-select filters use the same accessible workflow rows.
    // The directory owns its primary Search editor. Domain-specific text fields
    // (for example an insurance plan type) are separate filters and must survive
    // the move from the legacy desktop dialog to the workflow at every width.
    if (canonicalPhone && type==='text' && key!=='search') return (
      <GroupPanel label={label} frosted={false} family="filter" surface="page">
        <div className="relative px-2 py-2.5">
          <input id={`${key}-text-filter`} aria-label={label}
            type="text" value={currentValue || ''}
            onChange={event=>handleFilterChange(key,event.target.value)}
            placeholder={filter.placeholder || label}
            className={`${filterInputClassName} min-h-[44px] pr-12`} />
          {currentValue && <TapButton aria-label={`Clear ${label}`} onClick={()=>handleFilterChange(key,'')}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-button text-muted-foreground"><X size={16}/></TapButton>}
        </div>
      </GroupPanel>
    );
    if (canonicalPhone && type==='select') return (
      <div role="radiogroup" aria-label={label}>
        <GroupPanel label={label} frosted={false} family="filter" surface="page">
          {(options||[]).map(option=>{
            const selected=currentValue===option.value;
            return <Fragment key={option.value}>
              <TapCard role="radio" aria-checked={selected} aria-label={option.label}
                onClick={()=>handleFilterChange(key,option.value)}
                className="w-full flex items-center gap-3 min-h-[48px] px-2 py-2.5 rounded-inner text-left enabled:hover:bg-foreground/[0.05]">
                <FilterOptionIdentity option={option} filter={filter}/>
                <span className="flex-1 text-sm font-medium text-foreground">{option.label}</span>
                <span className={`h-5 w-5 rounded-pill flex justify-center items-center ${selected?'bg-foreground text-background':'bg-foreground/[0.10]'}`} aria-hidden="true">{selected&&<Check size={13}/>}</span>
              </TapCard>
            </Fragment>;
          })}
        </GroupPanel>
      </div>
    );
    if (canonicalPhone && type==='multiselect') {
      const selectedValues=Array.isArray(currentValue)?currentValue:currentValue==null||currentValue===''?[]:[currentValue];
      return (
      <GroupPanel label={label} frosted={false} family="filter" surface="page">
        {(options||[]).map(option=>{
          const selected=selectedValues.includes(option.value);
          return <Fragment key={option.value}>
            <TapCard role="checkbox" aria-checked={selected} aria-label={option.label} onClick={()=>handleFilterChange(key,selected?selectedValues.filter(v=>v!==option.value):[...selectedValues,option.value])}
              className="w-full flex items-center gap-3 min-h-[48px] px-2 py-2.5 rounded-inner text-left enabled:hover:bg-foreground/[0.05]">
              <FilterOptionIdentity option={option} filter={filter}/>
              <span className="flex-1 text-sm font-medium text-foreground">{option.label}</span>
              <span className={`h-5 w-5 rounded-pill flex justify-center items-center ${selected?'bg-foreground text-background':'bg-foreground/[0.10]'}`} aria-hidden="true">{selected&&<Check size={13}/>}</span>
            </TapCard>
          </Fragment>;
        })}
      </GroupPanel>
      );
    }
    if (canonicalPhone && type==='date') return (
      <GroupPanel label={label==='Registered On'?'Registered on':label} frosted={false} surface="page">
        <div className="px-2 py-2.5 space-y-2">
          {[['Start date','start'],['End date','end']].map(([name,part])=><div className="flex items-center gap-2 min-w-0" key={part}>
            <Label htmlFor={`${key}-${part}-date`} className="text-sm text-muted-foreground shrink-0">{name}</Label>
            <input id={`${key}-${part}-date`} type="date" aria-label={name} value={currentValue?.[part]||''} onChange={e=>handleFilterChange(key,{...currentValue,[part]:e.target.value})} className={`${filterInputClassName} min-w-0 min-h-[44px] appearance-none`}/>
          </div>)}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {[['Today',0],['7 days',7],['30 days',30]].map(([name,days])=><TapButton key={name} onClick={()=>applyDatePreset(key,days)} className="min-h-[44px] rounded-button surface-card text-xs font-medium text-foreground">{name}</TapButton>)}
          </div>
        </div>
      </GroupPanel>
    );
    switch (type) {
      case 'text':
        return (
          <div key={key} className="hidden lg:block space-y-3 px-3 py-3 rounded-inner hover:bg-white/3 transition-colors">
            <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/40" />
              <input
                type="text"
                value={currentValue || ''}
                onChange={(e) => handleFilterChange(key, e.target.value)}
                placeholder={filter.placeholder || `Search ${label.toLowerCase()}...`}
                className={`${filterInputClassName} pl-9 pr-8 py-2`}
              />
              {currentValue && (
                <button
                  type="button"
                  aria-label={`Clear ${label}`}
                  onClick={() => handleFilterChange(key, '')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-pill hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        );

      case 'multiselect': {
        const selectedValues=Array.isArray(currentValue)?currentValue:currentValue==null||currentValue===''?[]:[currentValue];
        return (
          <div key={key} className="space-y-3">
            <p className="text-[13px] font-semibold text-muted-foreground px-3">{label}</p>
            <div className="rounded-inner bg-foreground/[0.05] px-3 py-1.5 dark:bg-white/[0.07]">
              {(options || []).map((option) => {
                const isSelected = selectedValues.includes(option.value);
                    return (
                  <Fragment key={option.value}>
                    <div className={`flex items-center gap-3 rounded-inner px-2 py-2.5 transition-colors cursor-pointer ${isSelected ? 'bg-foreground/[0.06] text-foreground' : ''}`}>
                      <Checkbox
                        id={`${key}-${option.value}`}
                        checked={isSelected}
                        onCheckedChange={(checked) => {
                          const newValues = checked
                            ? [...selectedValues, option.value]
                            : selectedValues.filter(v => v !== option.value);
                          handleFilterChange(key, newValues);
                        }}
                        className="w-5 h-5"
                      />
                      <Label htmlFor={`${key}-${option.value}`} className="text-sm font-normal cursor-pointer inline-flex items-center gap-2">
                        <FilterOptionIdentity option={option} filter={filter} compact/>
                        {option.label}
                      </Label>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          </div>
        );

      }
      case 'range':
        return (
          <div key={key} className="space-y-3 px-3 py-3 rounded-inner hover:bg-white/3 transition-colors">
            <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
            <Slider
              min={min}
              max={max}
              step={step || 1}
              value={currentValue || [min, max]}
              onValueChange={(value) => handleFilterChange(key, value)}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-2">
              <span>{(currentValue || [min, max])[0]}</span>
              <span>{(currentValue || [min, max])[1]}</span>
            </div>
          </div>
        );

      case 'select':
        return (
          <div key={key} className="space-y-3">
            <p className="text-[13px] font-semibold text-muted-foreground px-3">{label}</p>
            <div className="rounded-inner bg-foreground/[0.05] px-3 py-1.5 dark:bg-white/[0.07]">
              {(options || []).map((option) => {
                const isSelected = currentValue === option.value;
                return (
                  <Fragment key={option.value}>
                    <div className={`flex items-center gap-3 rounded-inner px-2 py-2.5 transition-colors cursor-pointer ${isSelected ? 'bg-foreground/[0.06] text-foreground' : ''}`}>
                      <input
                        type="radio"
                        id={`${key}-${option.value}`}
                        name={key}
                        value={option.value}
                        checked={isSelected}
                        onChange={(e) => handleFilterChange(key, e.target.value)}
                        className="w-5 h-5 rounded-pill accent-primary"
                      />
                      <Label htmlFor={`${key}-${option.value}`} className="text-sm font-normal cursor-pointer inline-flex items-center gap-2">
                        <FilterOptionIdentity option={option} filter={filter} compact/>
                        {option.label}
                      </Label>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          </div>
        );

      case 'date': {
        const startDateId = `${key}-start-date`;
        const endDateId = `${key}-end-date`;

        return (
          <div key={key} className="space-y-3 px-3 py-3 rounded-inner hover:bg-white/3 transition-colors">
            <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
            <div className={isTabletSheet ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-3'}>
              <div className="space-y-1.5">
                <Label htmlFor={startDateId} className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">Start date</Label>
                <input
                  id={startDateId}
                  type="date"
                  value={currentValue?.start || ''}
                  onChange={(e) => handleFilterChange(key, { ...currentValue, start: e.target.value })}
                  className={`${filterInputClassName} appearance-none min-h-[44px]`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={endDateId} className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider">End date</Label>
                <input
                  id={endDateId}
                  type="date"
                  value={currentValue?.end || ''}
                  onChange={(e) => handleFilterChange(key, { ...currentValue, end: e.target.value })}
                  className={`${filterInputClassName} appearance-none min-h-[44px]`}
                />
              </div>

              {/* Smart Date Presets */}
              <div className={`grid grid-cols-3 gap-2 mt-4 ${isTabletSheet ? 'col-span-2' : ''}`}>
                {[
                  { label: 'Today', days: 0 },
                  { label: '7 Days', days: 7 },
                  { label: '30 Days', days: 30 }
                ].map(preset => (
                  <Button
                    type="button"
                    key={preset.label}
                    variant="ghost"
                    size="sm"
                    className="h-8 text-[11px] bg-black/5 dark:bg-white/5 font-medium rounded-button hover:bg-foreground hover:text-background dark:hover:bg-white dark:hover:text-black transition-all active:scale-[0.96]"
                    onClick={() => {
                      const end = new Date();
                      const start = new Date();
                      start.setDate(start.getDate() - preset.days);
                      handleFilterChange(key, {
                        start: start.toISOString().split('T')[0],
                        end: end.toISOString().split('T')[0]
                      });
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  if (!isOpen) return null;

  if(canonicalPhone) return <MobileDetailSheet isOpen onClose={()=>onOpenChange(false)} title={title} workflowActive onWorkflowClose={()=>onOpenChange(false)}
    workflow={<>
      <WorkflowSheetHeader title={title}/>
      <div data-phone-filter-sheet className="space-y-4 pb-3">
        <div className="flex justify-end"><TapButton onClick={handleReset} className="min-h-[44px] px-3 rounded-button text-sm font-medium text-muted-foreground">{resetLabel}</TapButton></div>
        {resolvedSchema.filter(filter=>filter.type!=='text'||filter.key!=='search').map(filter=><Fragment key={filter.key}>{renderFilterControl(filter)}</Fragment>)}
        {viewToggle}
      </div>
      <DetailRailActions><WorkflowTapButton onClick={handleApply} className="w-full min-h-[44px] rounded-button">Apply</WorkflowTapButton></DetailRailActions>
    </>}/>;

  return (
    <>
      <motion.div
        key="filter-sheet-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={filterBackdropTransition}
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 z-[60] bg-black/[0.46] backdrop-blur-none"
      />

      <motion.div
        key="filter-sheet-shell"
        initial={usesSheetPresentation ? { y: '100%' } : { y: -20, opacity: 0 }}
        animate={usesSheetPresentation ? { y: 0 } : { y: 0, opacity: 1 }}
        transition={filterSheetTransition}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        data-filter-sheet-shell="true"
        data-testid={usesSheetPresentation ? 'mobile-filter-sheet' : 'filter-sheet'}
        className={usesSheetPresentation
          ? "fixed bottom-0 left-0 right-0 z-[70] mx-auto max-w-3xl"
          : "fixed top-16 left-4 right-4 z-[70] mx-auto max-w-2xl"
        }
      >
        <div className={`${FOCUSED_SHEET_MATERIAL} px-2 md:px-6 py-6 ${usesSheetPresentation ? 'rounded-t-sheet pb-8' : 'rounded-card'}`}>

              {/* Mobile Drag Handle */}
              {usesSheetPresentation && (
                <div className="mx-auto mb-6 h-1.5 w-[44px] shrink-0 rounded-pill bg-[hsl(var(--muted-foreground)/0.35)]" />
              )}
              {/* Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 id={titleId} className="text-sm font-bold uppercase tracking-widest">
                    {title}
                  </h2>
                  <p id={descriptionId} className="sr-only">{description}</p>
                </div>
                <div className="flex items-center gap-1">
                  {usesSheetPresentation && viewToggle && (
                    <div className="flex-shrink-0 pr-3">
                      {viewToggle}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close filters"
                    className="p-2 hover:bg-white/5 rounded-pill transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Filters */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={usesSheetPresentation
                  ? isTabletSheet
                    ? "grid max-h-[58dvh] grid-cols-2 items-start gap-5 overflow-y-auto scrollbar-hide pb-2"
                    : "space-y-6 max-h-[58dvh] overflow-y-auto scrollbar-hide pb-2"
                  : "grid max-h-[min(68dvh,620px)] grid-cols-2 items-start gap-5 overflow-y-auto scrollbar-hide pb-2"
                }
              >
                {resolvedSchema.map((filter) => {
                  const content = renderFilterControl(filter);
                  return (
                    <AnimatePresence key={filter.key} mode='popLayout'>
                      {content && (
                        <motion.div
                          initial={{ opacity: 0, height: 0, scale: 0.95 }}
                          animate={{ opacity: 1, height: 'auto', scale: 1 }}
                          exit={{ opacity: 0, height: 0, scale: 0.95 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                          className={filter.type === 'text' ? "col-span-2 overflow-hidden" : "overflow-hidden"}
                        >
                          {content}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  );
                })}
              </motion.div>

              {/* Footer - Separated by spacing */}
              <div className="flex gap-3 mt-8 pt-6">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleReset}
                  className="flex-1 rounded-button bg-muted/60 hover:bg-muted active:scale-[0.96]"
                >
                  {resetLabel}
                </Button>
                <Button
                  type="button"
                  onClick={handleApply}
                  className="flex-1 rounded-button bg-foreground text-background font-semibold hover:bg-foreground/90 dark:bg-white dark:text-black dark:hover:bg-white/90 active:scale-[0.96]"
                >
                  Apply
                </Button>
              </div>
        </div>
      </motion.div>
    </>
  );
};
