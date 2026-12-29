// Keep every geographic marker and accessible title. Only decorative text is
// decluttered: selected first, then facilities requiring attention, then stable order.
const overlap = (a,b,margin=3) =>
  a.left < b.right + margin && a.right > b.left - margin &&
  a.top < b.bottom + margin && a.bottom > b.top - margin;

export function getVisibleMarkerLabels(items, frame, exclusions=[]) {
  const accepted=[];
  const visible=new Set();
  const inFrame=r=>r.left>=frame.left && r.right<=frame.right && r.top>=frame.top && r.bottom<=frame.bottom;
  const order=[...items].sort((a,b)=>Number(Boolean(b.selected))-Number(Boolean(a.selected))||Number(Boolean(b.attention))-Number(Boolean(a.attention))||a.order-b.order);
  for(const item of order) {
    if(!item.label || !inFrame(item.label)||exclusions.some(rect=>overlap(item.label,rect)))continue;
    if(items.some(other=>other!==item&&overlap(item.label,other.ball)))continue;
    if(accepted.some(label=>overlap(label,item.label)))continue;
    visible.add(item.order);
    accepted.push(item.label);
  }
  return visible;
}

export function createProviderLabelLayout(element,subscribe) {
  if(!element)return ()=>{};
  let frame=null;
  const update=()=>{
    frame=null;
    const markers=[...element.querySelectorAll('.provider-map-marker')];
    if(!markers.length)return;
    const items=markers.map((marker,order)=>{
      const label=marker.querySelector('.provider-marker-label');
      return {order,marker,element:label,label:label?.getBoundingClientRect(),ball:marker.getBoundingClientRect(),
        selected:marker.classList.contains('provider-marker-selected'),attention:Boolean(marker.querySelector('.provider-marker-count'))};
    });
    const root=element.closest('.app-map-mobile,.app-map-desktop');
    const exclusions=[...(root?.querySelectorAll('[data-map-floating-controls],[data-app-map-sheet],.app-map-island-desktop,[data-map-ride-island]')||[])].map(node=>node.getBoundingClientRect()).filter(rect=>rect.width&&rect.height);
    const visible=getVisibleMarkerLabels(items,element.getBoundingClientRect(),exclusions);
    items.forEach(item=>item.element?.setAttribute('data-label-hidden',String(!visible.has(item.order))));
  };
  const schedule=()=>{if(frame===null)frame=requestAnimationFrame(update);};
  const observer=new MutationObserver(schedule);
  observer.observe(element,{childList:true,subtree:true});
  const resize=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
  resize?.observe(element);
  const unsubscribe=subscribe?.(schedule);
  window.addEventListener("app-map-sheet-settled",schedule);
  schedule();
  return ()=>{window.removeEventListener("app-map-sheet-settled",schedule);observer.disconnect();resize?.disconnect();unsubscribe?.();if(frame!==null)cancelAnimationFrame(frame);};
}
