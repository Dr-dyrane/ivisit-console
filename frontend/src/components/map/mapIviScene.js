import { scopedRecord } from './mapIviService';

const panels = new Set(['network', 'browse', 'active', 'rides', 'beds', 'need', 'facilities', 'fleet', 'directory-record']);
export const mapIviScene = value => panels.has(value) ? value : 'network';

const scenePrompts = {
  active: 'Active requests in this list',
  rides: 'Ambulance calls in this list',
  beds: 'Bed requests in this list',
  need: 'Requests in this attention list',
  facilities: 'Facilities in this view',
  fleet: 'Fleet in this view',
};

export function mapIviSceneAnswer(question, controller, scene) {
  const normalized = String(question || '').trim().replace(/[?.!]+$/, '').toLowerCase();
  if (!scenePrompts[scene] || normalized !== scenePrompts[scene].toLowerCase()) return null;
  if (controller.privateLocationView || controller.isDriverMode || controller.selectedMarker || controller.loading || controller.error) {
    return 'This list is unavailable in the current map view.';
  }
  const network = controller.network;
  if (!network) return 'This list is unavailable in the current map view.';
  if (scene === 'need' && !['admin','org_admin','dispatcher'].includes(network.role)) {
    return 'The attention list is unavailable in the current map view.';
  }
  const rows = scene === 'need' ? network.attention : scene === 'facilities' ? network.facilities
    : scene === 'fleet' ? controller.networkUnits
    : scene === 'active' ? network.active : network.active?.filter(row => row.service_type === (scene === 'beds' ? 'bed' : 'ambulance'));
  const ready = scene === 'facilities' ? network.hospitalsReady : scene === 'fleet'
    ? controller.mapData?.sourceState?.ambulances?.ready : network.requestsReady;
  if (!ready || !Array.isArray(rows)) return 'This list is not fully loaded yet.';
  return `${rows.length} loaded in this map view. This count is not a search result or a workspace total.`;
}

export function getMapIviSuggestions(controller, scene) {
  if (controller.privateLocationView) return ['Map summary'];
  if (controller.isDriverMode) return ['Show my assignment', ...(controller.activeRoutes?.length ? ['Frame the route'] : [])];
  const recordType = controller.selectedMarker?.type;
  if (recordType) {
    const record = scopedRecord(controller, recordType);
    if (!record) return ['Map summary'];
    if (recordType === 'hospital') return ['Available beds', 'What requests are active here?'];
    if (recordType === 'emergency') return [
      'Request status', 'Next step',
      ...(record.service_type === 'ambulance' ? [controller.activeRoutes?.length ? 'Frame the route' : 'Tracking'] : []),
    ];
    if (recordType === 'ambulance') return ['Unit status', 'Map summary'];
  }
  if (scene === 'directory-record') return ['Map summary'];
  if (scenePrompts[scene]) return [scenePrompts[scene], ...(scene === 'facilities' ? ['Hospitals with requests'] : [])];
  return ['Map summary', 'Hospitals with requests', controller.activeRoutes?.length ? 'Frame the route' : 'Active rides', 'Zoom in'];
}
