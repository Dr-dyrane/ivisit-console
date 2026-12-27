import { useEffect, useRef } from 'react';
import { useMap as useGoogleMap } from '@vis.gl/react-google-maps';

export const GoogleMapsOverlayMarker = ({
  position,
  zIndex = 200,
  anchor = 'bottom',
  onClick,
  ariaLabel,
  renderNode,
  renderKey,
  animatePosition = false,
}) => {
  const map = useGoogleMap();
  const overlayRef = useRef(null);
  const containerRef = useRef(null);
  const clickRef = useRef(onClick);
  const coordinateRef=useRef(position);
  const frameRef=useRef(null);
  const renderNodeRef = useRef(renderNode);
  const isInteractive = typeof onClick === 'function';
  const positionLat = position?.lat;
  const positionLng = position?.lng;

  useEffect(() => {
    clickRef.current = onClick;
  }, [onClick]);

  useEffect(() => {
    renderNodeRef.current = renderNode;
  }, [renderNode]);

  useEffect(() => {
    if (!map || !window.google || positionLat == null || positionLng == null) return undefined;
    const lat = Number(positionLat);
    const lng = Number(positionLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;

    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.pointerEvents = isInteractive ? 'auto' : 'none';
    container.style.userSelect = 'none';
    container.style.transform = anchor === 'center'
      ? 'translate(-50%, -50%)'
      : 'translate(-50%, -100%)';
    container.style.zIndex = String(zIndex);
    container.setAttribute('aria-label', ariaLabel || 'Map location');
    if (isInteractive) {
      container.setAttribute('role', 'button');
      container.tabIndex = 0;
    } else {
      container.setAttribute('role', 'img');
    }
    if (typeof renderNodeRef.current === 'function') {
      container.replaceChildren(renderNodeRef.current());
    }

    const handleClick = (event) => {
      event.stopPropagation();
      clickRef.current?.();
    };
    const handleKeyDown = (event) => {
      if (!['Enter', ' '].includes(event.key) || typeof clickRef.current !== 'function') return;
      event.preventDefault();
      handleClick(event);
    };
    container.addEventListener('click', handleClick);
    container.addEventListener('keydown', handleKeyDown);

    class DomOverlay extends window.google.maps.OverlayView {
      onAdd() {
        const panes = this.getPanes();
        if (panes?.overlayMouseTarget) panes.overlayMouseTarget.appendChild(container);
      }

      draw() {
        const projection = this.getProjection();
        if (!projection) return;
        const current=coordinateRef.current;
        const point = projection.fromLatLngToDivPixel(new window.google.maps.LatLng(current.lat, current.lng));
        if (!point) return;
        container.style.left = `${point.x}px`;
        container.style.top = `${point.y}px`;
      }

      onRemove() {
        if (container.parentNode) container.parentNode.removeChild(container);
      }
    }

    coordinateRef.current={lat,lng};
    const overlay = new DomOverlay();
    overlay.setMap(map);

    containerRef.current = container;
    overlayRef.current = overlay;

    return () => {
      if(frameRef.current!==null)cancelAnimationFrame(frameRef.current);
      container.removeEventListener('click', handleClick);
      container.removeEventListener('keydown', handleKeyDown);
      if (overlayRef.current) {
        overlayRef.current.setMap(null);
        overlayRef.current = null;
      }
      containerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, anchor, ariaLabel, isInteractive, zIndex]);

  useEffect(()=>{
    if(!overlayRef.current||!Number.isFinite(positionLat)||!Number.isFinite(positionLng))return;
    if(frameRef.current!==null)cancelAnimationFrame(frameRef.current);
    const from=coordinateRef.current,to={lat:positionLat,lng:positionLng};
    if(!animatePosition||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!from){
      coordinateRef.current=to;overlayRef.current.draw();return;
    }
    const started=performance.now();
    const step=now=>{
      const t=Math.min(1,(now-started)/360), eased=1-(1-t)**3;
      coordinateRef.current={lat:from.lat+(to.lat-from.lat)*eased,lng:from.lng+(to.lng-from.lng)*eased};
      overlayRef.current?.draw();
      frameRef.current=t<1?requestAnimationFrame(step):null;
    };
    frameRef.current=requestAnimationFrame(step);
    return ()=>{if(frameRef.current!==null)cancelAnimationFrame(frameRef.current);};
  },[positionLat,positionLng,animatePosition]);

  useEffect(() => {
    if (!containerRef.current || typeof renderNodeRef.current !== 'function') return;
    const node = renderNodeRef.current();
    containerRef.current.replaceChildren(node);
  }, [renderKey]);

  return null;
};
