import {useLayoutEffect} from 'react';

export function pickupOverlapsVehicle(pin,vehicle){
  return Boolean(pin?.width&&pin?.height&&vehicle?.width&&vehicle?.height&&
    pin.left<vehicle.right&&vehicle.left<pin.right&&pin.top<vehicle.bottom&&vehicle.top<pin.bottom);
}

// Scope to the selected ride and to the single replay or confirmed-GPS vehicle.
// Keep the pin, its button and its accessible name mounted and interactive.
export function usePickupCollision(root,requestId,enabled){
  useLayoutEffect(()=>{
    const map=root.current;
    if(!map||!requestId||!enabled)return undefined;
    let pin=null,vehicle=null,next=0,frame;
    const update=now=>{
      if(now>=next){
        next=now+65;
        if(!pin||!map.contains(pin)){
          pin=Array.from(map.querySelectorAll('[data-map-pickup-id]')).find(item=>item.dataset.mapPickupId===String(requestId))||null;
        }
        if(!vehicle||!map.contains(vehicle)){
          vehicle=map.querySelector(':is(.map-motion-unit,[data-confirmed-gps]) .map-motion-vehicle')||null;
        }
        if(pin){
          const ball=pin.querySelector('.provider-marker-ball');
          const overlaps=pickupOverlapsVehicle(ball?.getBoundingClientRect(),vehicle?.getBoundingClientRect());
          if(overlaps!==pin.hasAttribute('data-map-pickup-overlap'))pin.toggleAttribute('data-map-pickup-overlap',overlaps);
        }
      }
      frame=requestAnimationFrame(update);
    };
    frame=requestAnimationFrame(update);
    return ()=>{cancelAnimationFrame(frame);pin?.removeAttribute('data-map-pickup-overlap');};
  },[root,requestId,enabled]);
}
