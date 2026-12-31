import React from 'react';
import { Button } from '../ui/button';

// The control is opt-in: only an actually accumulating, scoped data source
// may use "Load more". Never disguise a replacing page as a growing list.
export function DirectoryLoadMore({hasMore,loading=false,retry=false,onLoadMore}) {
  if (!hasMore) return null;
  return <div className="flex justify-center py-4">
    <Button type="button" variant="ghost" disabled={loading} aria-busy={loading||undefined}
      data-directory-load-more onClick={onLoadMore} className="min-h-11 rounded-button bg-foreground/[0.055] px-5 text-sm font-medium text-foreground hover:bg-foreground/10">
      {loading ? 'Loading more…' : retry ? 'Try again' : 'Load more'}
    </Button>
  </div>;
}
