import L from 'leaflet';
import {liveDispatchVehicleHtml} from '../MapRenderers/replayVehicleArt';
import '../MapRenderers/LeafletReplayMotion.css';
import { getProviderMarkerHtml } from './providerMarker';

// Service type color mapping for emergency markers
const getServiceTypeColor = (serviceType) => {
  switch (serviceType) {
    case 'critical_care':
      return '#ef4444'; // red
    case 'ambulance':
      return '#3b82f6'; // blue  
    case 'bed':
      return '#10b981'; // emerald, matching bed KPI
    case 'emergency_room':
      return '#f97316'; // orange
    default:
      return '#6b7280'; // gray
  }
};

// Source: ivisit-app f367da8b HospitalMarkers and RouteLayer; preserve original PNGs.
export const getAppMarkerSize = (type, selected = false) => type === 'hospital' ? (selected ? [35, 59] : [28, 48]) : type === 'ambulance' ? [46, 46] : type === 'user' ? [24, 24] : [44, 44];
export const getAmbulanceSpriteBucket = (heading) => Number.isFinite(heading) ? Math.round(((heading % 360 + 360) % 360) / 22.5) % 16 : 0;
const artwork = (src, [width, height]) => `<img src="/map/app/${src}" alt="" draggable="false" width="${width}" height="${height}" style="display:block;object-fit:contain;pointer-events:none" />`;

export const getMapMarkerHtml = (type, data, getStatusColor, selected = false) => {
	let html = "";

	if (type === "user") {
		html = `
        <div style="position: relative; width: 24px; height: 24px;">
            <div style="position: absolute; inset: -12px; background-color: #3b82f64d; border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
            <div style="width: 24px; height: 24px; border-radius: 50%; background-color: #3b82f6; border: 0; box-shadow: 0 2px 5px rgba(0,0,0,0.16); display: flex; align-items: center; justify-content: center;">
                <div style="width: 8px; height: 8px; background-color: white; border-radius: 50%;"></div>
            </div>
        </div>`;
	} else if (type === "emergency") {
		const color = getServiceTypeColor(data.service_type);
		// Using Lucide icons SVGs inline for fallback map
		html = `
        <div style="
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background-color: ${color};
            border: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: none;
            position: relative;
            backdrop-filter: blur(4px);
        ">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>
            ${data.priority === "critical"
					? '<span style="position: absolute; top: -2px; right: -2px; width: 12px; height: 12px; background-color: #ef4444; border-radius: 50%; border: 0;"></span>'
					: ""
				}
        </div>`;
	} else if (type === "ambulance") {
        const heading = data?.heading ?? data?.bearing;
        const bucket = getAmbulanceSpriteBucket(heading);
        // Without a recorded heading use the canonical static vehicle, not an invented orientation.
        html = artwork(Number.isFinite(heading) ? `ambulance-sprites/ambulance_${String(bucket).padStart(2, '0')}.png` : 'ambulance.png', getAppMarkerSize(type));
    } else if (type === "hospital") {
        html = artwork(selected ? 'selected_hospital.png' : 'hospital.png', getAppMarkerSize(type, selected));
        if (Number.isSafeInteger(data?.networkAttention) && data.networkAttention > 0) {
            const count = data.networkAttention;
            html = `<div style="position:relative">${html}<span style="position:absolute;right:-5px;top:-5px;min-width:20px;height:20px;display:grid;place-items:center;padding:0 4px;border-radius:999px;background:#b42345;color:#fff;font:700 11px system-ui;border:0;box-shadow:0 1px 4px #0002;backdrop-filter:blur(4px)">${count}${data.networkExact?'':'+'}</span></div>`;
        }
    }

	return html;
};

export const createMarkerIcon = (type, data, getPriorityColor, getStatusColor, selected = false, subdued = false) => {
    const confirmed=type==='ambulance'&&data?.liveDispatchVehicle;
    const providerHtml = liveDispatchVehicleHtml(confirmed)||getProviderMarkerHtml(type, data, selected);
    const size = providerHtml ? [44,44] : getAppMarkerSize(type, selected);
    return L.divIcon({
        html: providerHtml || getMapMarkerHtml(type, data, getStatusColor, selected),
        className: "bg-transparent border-0" + (subdued&&!confirmed ? " provider-marker-receded" : ""),
        iconSize: size,
        iconAnchor: [size[0] / 2, size[1] / 2],
    });
};
