// Source iVisit App f367da8b: native premium-muted map palettes translated to Google JSON styling.

const MAP_THEME = {
	light: {
		base: "#F3EFE7",
		land: "#ECE7DC",
		landcover: "#DEE6D2",
		building: "#F5F1E8",
		buildingStroke: "#D7D0C4",
		poi: "#ECEEE6",
		poiLabel: "#7C8377",
		roadLocal: "#FAF8F3",
		roadArterial: "#F1EDE4",
		roadHighway: "#E8E2D7",
		roadStroke: "#D2CABD",
		roadLabel: "#6D6B61",
		label: "#6B695F",
		labelStroke: "#F8F4EC",
		water: "#D8E4E5",
		waterLabel: "#697E8D",
		park: "#DCE5D0",
		medicalFill: "#F5E7E9",
		medicalLabel: "#86100E",
	},
	dark: {
		base: "#0F131A",
		land: "#151B24",
		landcover: "#1A2420",
		building: "#101722",
		buildingStroke: "#2A3444",
		poi: "#1A212D",
		poiLabel: "#6F7E94",
		roadLocal: "#2A3341",
		roadArterial: "#354357",
		roadHighway: "#46566D",
		roadStroke: "#4B5870",
		roadLabel: "#B5C3D7",
		label: "#AAB8CB",
		labelStroke: "#0F131A",
		water: "#1A2535",
		waterLabel: "#8BA1C2",
		park: "#1A2420",
		medicalFill: "#2A1A1F",
		medicalLabel: "#E48A93",
	},

};

const buildMapStyle = (theme) => [
	{ elementType: "geometry", stylers: [{ color: theme.base }] },
	{ elementType: "labels.text.fill", stylers: [{ color: theme.label }] },
	{
		elementType: "labels.text.stroke",
		stylers: [{ color: theme.labelStroke }, { weight: 1.5 }],
	},
	{ elementType: "labels.icon", stylers: [{ visibility: "off" }] },

	{
		featureType: "administrative",
		elementType: "geometry.stroke",
		stylers: [{ color: theme.roadStroke }],
	},
	{
		featureType: "landscape.natural",
		elementType: "geometry",
		stylers: [{ color: theme.land }],
	},
	{
		featureType: "landscape.natural.landcover",
		elementType: "geometry",
		stylers: [{ color: theme.landcover || theme.land }],
	},
	{
		featureType: "landscape.man_made",
		elementType: "geometry",
		stylers: [{ color: theme.building }],
	},
	{
		featureType: "landscape.man_made",
		elementType: "geometry.fill",
		stylers: [{ color: theme.building }],
	},
	{
		featureType: "landscape.man_made",
		elementType: "geometry.stroke",
		stylers: [{ color: theme.buildingStroke }],
	},
	{
		featureType: "poi",
		elementType: "geometry",
		stylers: [{ color: theme.poi }],
	},
	{
		featureType: "poi",
		elementType: "labels.text",
		stylers: [{ visibility: "on" }],
	},
	{
		featureType: "poi",
		elementType: "labels.text.fill",
		stylers: [{ color: theme.poiLabel }],
	},
	{
		featureType: "poi",
		elementType: "labels.text.stroke",
		stylers: [{ color: theme.labelStroke }, { weight: 1 }],
	},
	{
		featureType: "poi",
		elementType: "labels.icon",
		stylers: [{ visibility: "off" }],
	},
	{
		featureType: "poi.business",
		elementType: "labels",
		stylers: [{ visibility: "off" }],
	},
	{
		featureType: "poi.attraction",
		elementType: "labels",
		stylers: [{ visibility: "off" }],
	},
	{
		featureType: "poi.government",
		elementType: "labels",
		stylers: [{ visibility: "off" }],
	},
	{
		featureType: "poi.place_of_worship",
		elementType: "labels",
		stylers: [{ visibility: "off" }],
	},
	{
		featureType: "poi.park",
		elementType: "geometry",
		stylers: [{ color: theme.park }],
	},
	{
		featureType: "poi.medical",
		elementType: "geometry",
		stylers: [{ color: theme.medicalFill }],
	},
	{
		featureType: "poi.medical",
		elementType: "labels.text.fill",
		stylers: [{ color: theme.medicalLabel }],
	},
	{
		featureType: "road",
		elementType: "labels.text.fill",
		stylers: [{ color: theme.roadLabel }],
	},
	{
		featureType: "road.local",
		elementType: "geometry.fill",
		stylers: [{ color: theme.roadLocal }],
	},
	{
		featureType: "road.local",
		elementType: "geometry.stroke",
		stylers: [{ color: theme.roadStroke }],
	},
	{
		featureType: "road.arterial",
		elementType: "geometry.fill",
		stylers: [{ color: theme.roadArterial }],
	},
	{
		featureType: "road.arterial",
		elementType: "geometry.stroke",
		stylers: [{ color: theme.roadStroke }],
	},
	{
		featureType: "road.highway",
		elementType: "geometry.fill",
		stylers: [{ color: theme.roadHighway }],
	},
	{
		featureType: "road.highway",
		elementType: "geometry.stroke",
		stylers: [{ color: theme.roadStroke }],
	},
	{
		featureType: "road.highway",
		elementType: "labels.text.fill",
		stylers: [{ color: theme.roadLabel }],
	},

	{
		featureType: "transit",
		elementType: "geometry",
		stylers: [{ color: theme.poi }],
	},
	{
		featureType: "transit.line",
		elementType: "geometry",
		stylers: [{ color: theme.roadStroke }],
	},
	{
		featureType: "transit.station",
		elementType: "labels",
		stylers: [{ visibility: "off" }],
	},

	{
		featureType: "water",
		elementType: "geometry",
		stylers: [{ color: theme.water }],
	},
	{
		featureType: "water",
		elementType: "labels.text.fill",
		stylers: [{ color: theme.waterLabel }],
	},
];

export const APP_MAP_STYLES = {light: buildMapStyle(MAP_THEME.light), dark: buildMapStyle(MAP_THEME.dark)};

// Provider Map art direction, derived from the approved geographically grounded
// design workspace. Keep the native patient palette available independently.
// Street hierarchy and geographic labels are retained; operational markers own
// the high-salience clinical information rather than the basemap.
export const PROVIDER_MAP_PALETTE = {
  // Neutral cartographic canvas only. The Console's surface tokens and native
  // patient App palette are deliberately unchanged.
  light: {
    base: '#F6F6F6', land: '#F6F6F6', landcover: '#F6F6F6',
    building: '#EFEFEF', poi: '#F6F6F6',
    roadLocal: '#FFFFFF', roadArterial: '#FFFFFF', roadHighway: '#E8E8E8',
    localStroke: '#E2E2E2', arterialStroke: '#D6D6D6', highwayStroke: '#CCCCCC',
    roadLabel: '#6B6B6B', label: '#545454', labelStroke: '#FFFFFF',
    water: '#D4E4F7', waterLabel: '#66798C', park: '#E6EFE8',
    medicalFill: '#EFEFEF', medicalLabel: '#6B6B6B', transit: '#D8D8D8', boundary: '#D6D6D6',
  },
  dark: {
    base: '#141414', land: '#141414', landcover: '#141414',
    building: '#1C1C1C', poi: '#141414',
    roadLocal: '#242424', roadArterial: '#2E2E2E', roadHighway: '#383838',
    localStroke: '#202020', arterialStroke: '#262626', highwayStroke: '#303030',
    roadLabel: '#8A8A8A', label: '#A0A0A0', labelStroke: '#141414',
    water: '#1B2836', waterLabel: '#8899AB', park: '#19241C',
    medicalFill: '#1C1C1C', medicalLabel: '#8A8A8A', transit: '#2A2A2A', boundary: '#303030',
  },
};

// Ride-oriented cartography; keep the small embedded raster style below Google's
// size limit. Provider labels and clinical markers are independent overlay layers.
// Embedded JSON has no zoom thresholds or collision/typography controls; those
// belong in the published vector Cloud map style owned by the configured map ID.
const buildProviderMapStyle = theme => {
  const color = (featureType, elementType, value) => ({ ...(featureType ? { featureType } : {}), elementType, stylers: [{ color: value }] });
  const visibility = (featureType, elementType, value) => ({ ...(featureType ? { featureType } : {}), elementType, stylers: [{ visibility: value }] });
  return [
    color(null, "geometry", theme.base),
    color(null, "labels.text.fill", theme.label),
    { elementType: "labels.text.stroke", stylers: [{ color: theme.labelStroke }, { weight: 1.5 }] },
    visibility(null, "labels.icon", "off"),
    visibility("administrative", "geometry.stroke", "off"),
    visibility("administrative.country", "geometry.stroke", "on"),
    color("administrative.country", "geometry.stroke", theme.boundary),
    visibility("administrative.province", "geometry.stroke", "on"),
    color("administrative.province", "geometry.stroke", theme.boundary),
    visibility("administrative.land_parcel", "labels", "off"),
    color("landscape.natural", "geometry", theme.land),
    color("landscape.natural.landcover", "geometry", theme.landcover),
    color("landscape.man_made", "geometry.fill", theme.building),
    visibility("landscape.man_made", "geometry.stroke", "off"),
    color("poi", "geometry", theme.poi),
    visibility("poi", "labels", "off"),
    visibility("poi.business", "all", "off"),
    color("poi.park", "geometry", theme.park),
    color("poi.medical", "geometry", theme.medicalFill),
    visibility("poi.medical", "labels.text", "on"),
    color("poi.medical", "labels.text.fill", theme.medicalLabel),
    color("road", "labels.text.fill", theme.roadLabel),
    visibility("road", "labels.icon", "off"),
    color("road.local", "geometry.fill", theme.roadLocal),
    color("road.local", "geometry.stroke", theme.localStroke),
    color("road.arterial", "geometry.fill", theme.roadArterial),
    color("road.arterial", "geometry.stroke", theme.arterialStroke),
    color("road.highway", "geometry.fill", theme.roadHighway),
    color("road.highway", "geometry.stroke", theme.highwayStroke),
    visibility("transit", "labels", "off"),
    visibility("transit.station.airport", "labels.text", "on"),
    visibility("transit.station.rail", "labels.text", "on"),
    color("transit.line", "geometry", theme.transit),
    visibility("transit.line", "labels", "off"),
    color("water", "geometry", theme.water),
    color("water", "labels.text.fill", theme.waterLabel),
  ];
};

export const PROVIDER_MAP_STYLES = {
  light: buildProviderMapStyle(PROVIDER_MAP_PALETTE.light),
  dark: buildProviderMapStyle(PROVIDER_MAP_PALETTE.dark),
};
