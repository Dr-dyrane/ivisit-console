import React from 'react';
import { ChevronRight } from 'lucide-react';

// Use safe stock labels or position in the local chat, never arbitrary prompt
// text or answers in the index. Storage and scope stay with the Map provider.
const prompts = new Set(['Map summary', 'Hospitals with requests', 'Active rides', 'Frame the route', 'Zoom in', 'Explain this record']);

export function MapIviHistory({ turns, inlineGuide, onSelect, titleRef }) {
  return <section data-map-ivi-history-pane aria-label="Map Ivi History" className="space-y-2">
    <header className="space-y-1 text-center">
      <h2 ref={titleRef} tabIndex={-1} className="text-lg font-semibold">History</h2>
      <p className="text-xs text-muted-foreground">This Map context only · Not saved across sessions</p>
    </header>
    {inlineGuide?<p className="py-6 text-center text-sm text-muted-foreground">Return from Console workflows to view this Map chat history.</p>
      :!turns.length?<p className="py-6 text-center text-sm text-muted-foreground">No exchanges in this Map context yet.</p>
      :<ol>
        {turns.map((turn,index)=>({turn,index})).reverse().map(({turn,index})=><li key={index}>
          <button type="button" onClick={()=>onSelect(index)} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-card px-3 text-left text-sm font-medium hover:bg-foreground/5">
            <span>{prompts.has(turn.question)?turn.question:`Map exchange ${index+1}`}</span><ChevronRight size={16} aria-hidden="true"/>
          </button>
        </li>)}
      </ol>}
  </section>;
}
