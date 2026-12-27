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
  light: {
    base: '#e9e9e3', land: '#e9e9e3', landcover: '#e9e9e3',
    building: '#deded8', buildingStroke: '#deded8',
    poi: '#e9e9e3', poiLabel: '#626b73',
    roadLocal: '#fffffe', roadArterial: '#fffefa', roadHighway: '#fffefa',
    roadStroke: '#d7d7d0', roadLabel: '#626b73',
    label: '#626b73', labelStroke: '#fffffe',
    water: '#aad9ec', waterLabel: '#526b79', park: '#c3dfbb',
    medicalFill: '#e9e9e3', medicalLabel: '#626b73',
  },
  dark: {
    base: '#1f2935', land: '#1f2935', landcover: '#1f2935',
    building: '#293645', buildingStroke: '#293645',
    poi: '#1f2935', poiLabel: '#bac7d8',
    roadLocal: '#415064', roadArterial: '#56667b', roadHighway: '#56667b',
    roadStroke: '#324152', roadLabel: '#bac7d8',
    label: '#bac7d8', labelStroke: '#1f2935',
    water: '#224964', waterLabel: '#a6c9ea', park: '#213f39',
    medicalFill: '#1f2935', medicalLabel: '#bac7d8',
  },
};

export const PROVIDER_MAP_STYLES = {
  light: buildMapStyle(PROVIDER_MAP_PALETTE.light),
  dark: buildMapStyle(PROVIDER_MAP_PALETTE.dark),
};
