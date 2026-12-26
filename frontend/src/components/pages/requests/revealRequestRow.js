export function revealRequestRow(id,attribute,container){
  if(!id||!container)return;
  const row=[...container.querySelectorAll('['+attribute+']')].find(node=>node.getAttribute(attribute)===id);
  if(!row||!row.getClientRects().length)return;
  const r=row.getBoundingClientRect(), c=container===document?{top:0,bottom:window.innerHeight}:container.getBoundingClientRect();
  if(r.top>=Math.max(0,c.top)&&r.bottom<=Math.min(window.innerHeight,c.bottom))return;
  row.scrollIntoView({block:'nearest',inline:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
