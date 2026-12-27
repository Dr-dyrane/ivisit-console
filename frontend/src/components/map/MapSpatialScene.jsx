import React from 'react';
import { Compass } from 'lucide-react';
import './MapSpatialScene.css';

// The fallback is a plotted operational lens, not a substitute for road tiles.
// Concentric bounds are geographic radius guides, never fabricated roads.
export function MapSpatialScene() {
  return (
    <div className="map-spatial-scene" aria-hidden="true">
      <div className="map-spatial-grid" />
      <div className="map-spatial-illumination" />
    </div>
  );
}

export function MapSpatialLens({ radiusKm }) {
  return <div className="map-spatial-lens" aria-hidden="true">
    <div className="map-spatial-radius map-spatial-radius-outer" />
    <div className="map-spatial-radius map-spatial-radius-middle" />
    <div className="map-spatial-radius map-spatial-radius-inner" />
    <span className="map-spatial-compass"><Compass size={16} /> N</span>
    <span className="map-spatial-distance">{radiusKm} km radius</span>
  </div>;
}
