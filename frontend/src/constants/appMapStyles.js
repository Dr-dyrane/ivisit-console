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
		roadLocal: "#202734",
		roadArterial: "#2A3444",
		roadHighway: "#3A4458",
		roadStroke: "#4B5870",
		roadLabel: "#A5B0C2",
		label: "#98A3B6",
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
  // Console canvas tokens: pearl/blush light, AMOLED black and 224° navy dark.
  // Cartographic road hierarchy remains independently legible on both.
  light: {
    base: '#edf0f4', land: '#edf0f4', landcover: '#e7ebe8',
    building: '#e8e9ee', buildingStroke: '#e3e5eb',
    poi: '#eeedf0', poiLabel: '#6a7180',
    roadLocal: '#f9fafc', roadArterial: '#ffffff', roadHighway: '#ffffff',
    roadStroke: '#d9dce4', roadLabel: '#535e70',
    label: '#5b6576', labelStroke: '#f8fafc',
    water: '#d2deea', waterLabel: '#536d83', park: '#dce6df',
    medicalFill: '#f2e7ed', medicalLabel: '#79505e',
  },
  dark: {
    base: '#0b0f1a', land: '#0b0f19', landcover: '#111821',
    building: '#111722', buildingStroke: '#191f2c',
    poi: '#111722', poiLabel: '#93a1b8',
    roadLocal: '#232c3b', roadArterial: '#343e50', roadHighway: '#48546a',
    roadStroke: '#181f2e', roadLabel: '#a7b2c4',
    label: '#a3afc2', labelStroke: '#0b0f1a',
    water: '#0b1a2a', waterLabel: '#90adca', park: '#122025',
    medicalFill: '#241825', medicalLabel: '#d6a3ae',
  },
};

// Ride-oriented cartography: eliminate ornamental cadastral and transit detail,
// preserve street/area names and route context. No tint over markers or route.
const buildProviderMapStyle = theme => {
  // A small, standalone style payload stays within Google's raster style limit.
  const color = (featureType, elementType, value) => ({ ...(featureType ? { featureType } : {}), elementType, stylers: [{ color: value }] });
  const visibility = (featureType, elementType, value) => ({ ...(featureType ? { featureType } : {}), elementType, stylers: [{ visibility: value }] });
  return [
    color(null, "geometry", theme.base),
    color(null, "labels.text.fill", theme.label),
    color(null, "labels.text.stroke", theme.labelStroke),
    visibility(null, "labels.icon", "off"),
    visibility("administrative", "geometry.stroke", "off"),
    visibility("administrative.land_parcel", "labels", "off"),
    color("landscape.natural", "geometry", theme.land),
    color("landscape.natural.landcover", "geometry", theme.landcover),
    color("landscape.man_made", "geometry.fill", theme.building),
    visibility("landscape.man_made", "geometry.stroke", "off"),
    color("poi", "geometry", theme.poi),
    visibility("poi", "labels", "off"),
    color("poi.park", "geometry", theme.park),
    color("poi.medical", "geometry", theme.medicalFill),
    visibility("poi.medical", "labels.text", "on"),
    color("poi.medical", "labels.text.fill", theme.medicalLabel),
    color("road", "labels.text.fill", theme.roadLabel),
    visibility("road", "labels.icon", "off"),
    color("road.local", "geometry.fill", theme.roadLocal),
    visibility("road.local", "geometry.stroke", "off"),
    color("road.arterial", "geometry.fill", theme.roadArterial),
    visibility("road.arterial", "geometry.stroke", "off"),
    color("road.highway", "geometry.fill", theme.roadHighway),
    visibility("road.highway", "geometry.stroke", "off"),
    visibility("transit", "all", "off"),
    color("water", "geometry", theme.water),
    color("water", "labels.text.fill", theme.waterLabel),
  ];
};

export const PROVIDER_MAP_STYLES = {
  light: buildProviderMapStyle(PROVIDER_MAP_PALETTE.light),
  dark: buildProviderMapStyle(PROVIDER_MAP_PALETTE.dark),
};
