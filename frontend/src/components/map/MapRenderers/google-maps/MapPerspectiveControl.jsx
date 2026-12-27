import React, { useEffect, useState } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import { Box, Map } from 'lucide-react';

// Only offer perspective on an actual vector renderer. A raster fallback must
// never imply that a 3D camera or real 3D geography is available.
export function MapPerspectiveControl() {
  const map = useMap();
  const [state, setState] = useState({ supported: false, tilted: false });

  useEffect(() => {
    if (!map) return undefined;
    const read = () => setState({
      supported: map.getRenderingType?.() === 'VECTOR',
      tilted: Number(map.getTilt?.() || 0) > 0,
    });
    read();
    const listeners = ['renderingtype_changed', 'tilt_changed'].map(event => map.addListener(event, read));
    return () => listeners.forEach(listener => listener.remove());
  }, [map]);

  if (!state.supported) return null;
  const Icon = state.tilted ? Map : Box;
  return <button
    type="button"
    className="absolute bottom-16 left-5 z-[130] flex min-h-11 items-center gap-2 rounded-button chrome-glass px-3 text-xs font-semibold text-foreground"
    aria-label={state.tilted ? 'Return to top-down map' : 'Tilt map to 3D perspective'}
    aria-pressed={state.tilted}
    onClick={() => {
      if (map?.getRenderingType?.() !== 'VECTOR') return;
      map.setTilt(state.tilted ? 0 : 45);
      if (state.tilted) map.setHeading(0);
    }}
  ><Icon className="h-4 w-4" aria-hidden="true"/>{state.tilted ? '2D' : '3D'}</button>;
}
