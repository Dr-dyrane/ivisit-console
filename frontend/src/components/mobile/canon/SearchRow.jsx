// Mobile canon kit - flat search bar + filter/stats triggers (CANON_COMPONENT_SPECS
// S5). 300ms draft-debounce; the clear-x commits immediately. The filter trigger is
// context-aware: data-state open/filtered/idle. Both triggers render only when the
// page wires a surface for them -- a trigger with no sheet is a dead tap (found by
// the MobilePricing Wave-2 pass: tabs + KPI chips are its only filter grammar).
import { SearchAdd } from '../../console/DirectoryAdd';
import { DirectoryFindContext, DirectoryFindActions } from '../../console/DirectoryFindContext';
import React from 'react';
import { Search, X, Filter, BarChart3 } from 'lucide-react';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { useSearchDraft } from '../../../hooks/useSearchDraft';
import { TapButton } from './Tap';

export const getFilterTriggerState = ({ isOpen, hasFilter }) => {
  if (isOpen) return 'open';
  if (hasFilter) return 'filtered';
  return 'idle';
};

// The 300ms draft-debounce pattern lives lane-neutral in hooks/useSearchDraft
// (tablet composes the same mechanism); re-exported here for canon consumers.
export { useSearchDraft } from '../../../hooks/useSearchDraft';

const TRIGGER_CLASS = 'flex h-9 w-9 items-center justify-center rounded-button surface-control text-muted-foreground shadow-sm transition-all hover:bg-foreground/10 hover:text-foreground active:scale-[0.96] dark:bg-white/[0.06]';

export const SearchRow = ({
  placeholder,
  search,
  onSearchCommit,
  searchTestId = undefined,
  onSearchFocus,
  compactMapSheet = false,
  focusedDirectory = false,
  searchAriaLabel = undefined,
  entityLabel = 'items',
  onOpenFilters,
  filterSheetOpen = false,
  hasFilter = false,
  onOpenStats = null,
  statsLabel = 'Open statistics',
  scopeControl = null,
  onRefresh, refreshing=false, refreshNoun,
  // Stats trigger context state (kit gap closed after the MobileEmergency
  // re-composition): pages with an open analytics sheet wire statsOpen so the
  // trigger tells the truth (data-state open/idle + aria-expanded).
  statsOpen = false,
}) => {
  const [searchDraft, setSearchDraft] = useSearchDraft(search, onSearchCommit);
  const find = React.useContext(DirectoryFindContext);
  const focused = focusedDirectory || Boolean(find);

  return (
    <div data-directory-search={focused||undefined} className={find?"flex min-w-0 flex-col gap-2":"flex min-w-0 items-center gap-2"}>
      <div className="relative min-w-0 flex-1">
        <Search size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/60" />
        <input
          type="text"
          data-search-editor="true"
          inputMode="search"
          placeholder={placeholder}
          value={searchDraft}
          onFocus={onSearchFocus}
          onChange={(e) => setSearchDraft(e.target.value)}
          className={focused ? "h-12 w-full rounded-inner surface-control pl-10 pr-12 text-base font-medium text-foreground placeholder:text-muted-foreground/60 focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.18)]" : `w-full rounded-inner surface-control pl-10 pr-10 font-medium text-foreground shadow-sm transition-all placeholder:text-muted-foreground/50 focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.18)] dark:bg-white/[0.06] ${compactMapSheet?"h-11 text-base":"h-9 text-[13px]"}`}
          data-testid={searchTestId}
          aria-label={searchAriaLabel || (focused ? placeholder : undefined)}
        />
        {searchDraft && (
          <button
            type="button"
            data-clear-control="row" aria-label="Clear search"
            onClick={() => { setSearchDraft(''); onSearchCommit(''); }}
            className={focused ? "absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-pill text-muted-foreground transition-colors hover:bg-foreground/15 active:scale-95" : "absolute right-3 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-pill bg-foreground/10 text-muted-foreground transition-colors hover:bg-foreground/15 active:scale-95"}
          >
            <X size={12} />
          </button>
        )}
      </div>
      {!compactMapSheet && !focused && <SearchAdd />}
      {scopeControl}
      {find && <DirectoryFindActions onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen} hasFilter={hasFilter} entityLabel={entityLabel} onRefresh={onRefresh} refreshing={refreshing} refreshNoun={refreshNoun}/>}
      {!find && onOpenFilters && (
        <TapButton
          feedbackVariant={FEEDBACK_TYPES.INFO}
          feedbackColor="hsl(var(--foreground))"
          data-state={getFilterTriggerState({ isOpen: filterSheetOpen, hasFilter })}
          onClick={() => onOpenFilters()}
          className={TRIGGER_CLASS}
          aria-label={`Filter ${entityLabel}`}
          aria-haspopup="dialog"
          aria-expanded={filterSheetOpen}
        >
          <Filter size={18} />
        </TapButton>
      )}
      {!find && onOpenStats && (
        <TapButton
          feedbackVariant={FEEDBACK_TYPES.CLICK}
          feedbackColor="hsl(var(--foreground))"
          data-state={statsOpen ? 'open' : 'idle'}
          onClick={() => onOpenStats()}
          className={TRIGGER_CLASS}
          aria-label={statsLabel}
          aria-haspopup="dialog"
          aria-expanded={statsOpen}
        >
          <BarChart3 size={18} />
        </TapButton>
      )}
    </div>
  );
};

SearchRow.directorySearch = true;
