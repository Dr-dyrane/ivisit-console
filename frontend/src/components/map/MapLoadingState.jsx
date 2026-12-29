import React from 'react';
import './MapLoadingState.css';

export const isMapLoadingPath = pathname => /^\/map\/?$/.test(pathname || '');

const MapPlaceholder = ({className = ''}) => (
  <div className={`map-loading-block rounded-pill ${className}`} />
);

export const MapLoadingState = ({ mobile = false }) => (
  <div
    className={`map-loading-state absolute inset-0 z-[130] overflow-hidden bg-background ${mobile ? 'map-loading-mobile' : ''}`}
    role="status"
    aria-live="polite"
    aria-label="Loading live map"
    data-map-loading-state
  >
    <svg aria-hidden="true" className="map-loading-streets absolute inset-0 h-full w-full" viewBox="0 0 1200 820" preserveAspectRatio="xMidYMid slice">
      <path className="map-loading-side-streets" d="M-40 150 230 201 372 132 566 168 764 100 1025 126 1240 45M-40 298 196 328 369 251 528 287 712 220 908 249 1240 174M-40 511 245 472 407 527 663 446 878 481 1240 399M-40 685 227 614 449 665 598 599 840 638 1240 544M125-25 152 134 219 204 196 328 245 472 227 614 296 850M328-25 372 132 369 251 407 527 449 665 456 850M740-25 764 100 712 220 798 348 878 481 840 638 917 850M1042-25 1025 126 1012 218 1043 445 1002 594 1080 850" />
      <path className="map-loading-main-street" d="M-40 593C144 574 258 412 425 388S709 441 883 333 1121 309 1240 333M507-30C497 120 556 232 548 376S457 594 524 850" />
    </svg>
    <div aria-hidden="true" className="map-loading-layout absolute inset-0 pointer-events-none">
    <div className="app-map-sheet map-loading-sheet" data-map-loading-sheet>
      <div className="app-map-sheet-handle"><span /></div>
      <div className="map-loading-browse" data-map-loading-browse>
        <MapPlaceholder className="h-4 w-24 map-loading-heading" />
        <div className="map-loading-orbs">{[0,1,2,3,4].map(orb=><MapPlaceholder key={orb} className="map-loading-orb" />)}</div>
      </div>

    </div>
    <div className="map-loading-controls absolute right-4 flex gap-2">
      <div className="chrome-glass size-11 rounded-pill" />
      <div className="chrome-glass size-11 rounded-pill" />
    </div>
    </div>
  </div>
);
