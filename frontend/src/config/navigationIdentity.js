import {Search,Bell,LayoutDashboard,Hospital,ClipboardList,Map,BarChart3,Stethoscope,Calendar,Settings,Ambulance,FileCheck,Wallet,Users,Building2,Newspaper,Headphones,Mail,DollarSign,Shield} from 'lucide-react';

// Destination identity is path-based, so aliases (home/today, requests/emergencies)
// cannot drift between the dock, menu, tablet rail and desktop navigation.
// One route identity owns the filled navigation variant and the approved
// spatial action ink. These are intentionally separate visual roles.
const destination = (icon, tone, dockGlyphId, {aliases=[], spatialActionTone=tone}={}) =>
  Object.freeze({icon, tone, dockGlyphId, aliases:Object.freeze(aliases), spatialActionTone});

export const NAVIGATION_IDENTITY=Object.freeze({
 '/':destination(LayoutDashboard,'muted','today',{aliases:['home']}),
 '/search':destination(Search,'muted','search'),
 '/notifications':destination(Bell,'muted','notifications'),
 '/hospitals':destination(Hospital,'success','hospitals',{spatialActionTone:'primary'}),
 '/emergencies':destination(ClipboardList,'primary','emergencies',{aliases:['requests']}),
 '/map':destination(Map,'success','map'),
 '/analytics':destination(BarChart3,'active','statistics',{aliases:['analytics']}),
 '/doctors':destination(Stethoscope,'primary','staff',{aliases:['doctors']}),
 '/visits':destination(Calendar,'primary','visits'),
 '/settings':destination(Settings,'muted','settings'),
 '/ambulances':destination(Ambulance,'success','ambulances'),
 '/verification':destination(FileCheck,'primary','approvals',{aliases:['verification']}),
 '/wallet':destination(Wallet,'success','payments',{aliases:['wallet']}),
 '/insurance':destination(Shield,'primary','insurance'),
 '/users':destination(Users,'primary','users'),
 '/organizations':destination(Building2,'active','organizations'),
 '/health-news':destination(Newspaper,'primary','news'),
 '/support-tickets':destination(Headphones,'active','support',{aliases:['help']}),
 '/subscriptions':destination(Mail,'primary','subscriptions'),
 '/pricing':destination(DollarSign,'success','pricing',{spatialActionTone:'warning'}),
});
const lookup = (object, key) => Object.prototype.hasOwnProperty.call(object,key)?object[key]:undefined;
const dockAliases = Object.freeze(Object.fromEntries(
  Object.values(NAVIGATION_IDENTITY).flatMap(({dockGlyphId,aliases})=>aliases.map(alias=>[alias,dockGlyphId]))
));
export const navigationIdentity = path => lookup(NAVIGATION_IDENTITY,path)||{icon:LayoutDashboard,tone:'muted'};
export const navigationDockGlyphId = id => lookup(NAVIGATION_IDENTITY,id)?.dockGlyphId || lookup(dockAliases,id);
export const navigationSpatialActionTone = path => {
  const identity = navigationIdentity(path);
  return identity.spatialActionTone || identity.tone;
};
