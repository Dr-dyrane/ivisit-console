import React, { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { Filter, RefreshCw } from 'lucide-react';

// The directory owns the visible header. The input owns its original callbacks;
// portaling only the focused controls avoids route-specific event duplication.
export const DirectoryFindContext = createContext(null);

export function DirectoryFindActions({ onOpenFilters, filterSheetOpen, hasFilter, entityLabel='items', onRefresh, refreshing, refreshNoun=entityLabel }) {
  const find=useContext(DirectoryFindContext);
  if (!find?.expanded || !find.actionsHost) return null;
  return createPortal(<>
    {onOpenFilters && <button type="button" data-directory-find-filter className="hospital-find-action focus-visible:ring-2 focus-visible:ring-current" aria-label={`Filter ${entityLabel}`} aria-haspopup="dialog" aria-expanded={Boolean(filterSheetOpen)} data-state={filterSheetOpen?'open':hasFilter?'filtered':'idle'} onClick={onOpenFilters}><Filter size={19} aria-hidden="true"/>{hasFilter&&<span className="hospital-disclosure-active" aria-label="Filters active"/>}</button>}
    {onRefresh && <button type="button" className="hospital-find-action focus-visible:ring-2 focus-visible:ring-current" aria-label={refreshing?`Refreshing ${refreshNoun}`:`Refresh ${refreshNoun}`} disabled={refreshing} onClick={onRefresh}><RefreshCw size={18} className={refreshing?'animate-spin':''} aria-hidden="true"/></button>}
  </>,find.actionsHost);
}
