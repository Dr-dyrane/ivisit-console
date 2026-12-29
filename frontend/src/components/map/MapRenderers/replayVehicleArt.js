export const replayVehicleHtml="<span class=\"map-motion-follow-pin\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" focusable=\"false\"><circle cx=\"12\" cy=\"8\" r=\"3.6\"/><path d=\"M5.4 18.2a6.6 5.2 0 0 1 13.2 0c0 .7-.6 1.2-1.3 1.2H6.7c-.7 0-1.3-.5-1.3-1.2z\"/></svg></span><span class=\"map-motion-vehicle\" aria-hidden=\"true\"><img src=\"/static/map-motion/ambulance-top.png\" alt=\"\" /></span>";

// Styling transitions may fade in; never interpolate live GPS coordinates.
export function liveDispatchVehicleHtml(vehicle){
  if(!vehicle)return null;
  const heading=vehicle.heading;
  const art=Number.isFinite(heading)&&heading>=0&&heading<360
    ?replayVehicleHtml.replace('class="map-motion-vehicle"','class="map-motion-vehicle" style="transform:rotate('+heading+'deg)"')
    :replayVehicleHtml.replace('/static/map-motion/ambulance-top.png','/map/app/ambulance.png');
  return '<span class="map-live-dispatch-art" data-confirmed-gps>'+art+'</span>';
}
