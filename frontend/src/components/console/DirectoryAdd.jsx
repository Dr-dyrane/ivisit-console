import React, { createContext, forwardRef, useContext } from 'react';
import { Plus } from 'lucide-react';

// The disclosure owns placement. Keep search mounted for drafts, but mount
// the page's authorized action in only one of the two rows at a time.
export const SearchAddContext = createContext(null);

export function SearchAdd() {
  return useContext(SearchAddContext);
}

export const DirectoryAddButton = forwardRef(function DirectoryAddButton(props, ref) {
  return (
    <button type="button" ref={ref} title={props['aria-label']} {...props}
      className="surface-control inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill focus-visible:ring-2 focus-visible:ring-current">
      <Plus size={18} aria-hidden="true" />
    </button>
  );
});
