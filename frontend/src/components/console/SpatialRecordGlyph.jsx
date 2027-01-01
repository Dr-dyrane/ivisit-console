import React, {useId} from 'react';
import {Ambulance,Bed,BedDouble,BedSingle,HeartPulse,DoorClosed,Baby,Stethoscope,Shield,Shapes,CircleDollarSign,Hospital,ClipboardCheck,CalendarClock,Newspaper,FlaskConical,Siren,Mail,Crown,Ticket,Wrench,Wallet,User,Lightbulb,Bug,Building2} from 'lucide-react';
import {SpatialDestinationGlyph} from './SpatialDestinationGlyph';
import './spatialGlyphMaterial.css';
import {IdentityArtwork} from './IdentityArtwork';

// Material donor: the approved Today destination art and Hospital facility.
// Each glyph is a filled object with a readable silhouette and a visible side,
// not a colored container for a line icon. Category and status remain separate.
const destinations={request:'/emergencies',ambulance:'/ambulances',visit:'/visits',approval:'/verification'};
const iconDestinations=new Map([[Ambulance,'/ambulances'],[Hospital,'/hospitals'],[ClipboardCheck,'/emergencies'],[CalendarClock,'/visits'],[CircleDollarSign,'/pricing']]);
const glyphs=new Map([[Bed,'bed'],[BedDouble,'bed'],[BedSingle,'bed'],[HeartPulse,'heart'],[DoorClosed,'door'],[Baby,'baby'],[Stethoscope,'stethoscope'],[Shield,'shield'],[Shapes,'shapes'],[Newspaper,'news'],[FlaskConical,'flask'],[Siren,'siren'],[Mail,'subscriber'],[Crown,'crown'],[Ticket,'ticket'],[Wrench,'wrench'],[Wallet,'wallet'],[User,'person'],[Lightbulb,'bulb'],[Bug,'bug'],[Building2,'organization']]);
const shapes={
  // The front silhouette and separately lit planes are modeled in a 40px scene,
  // with the same upper-left light and compact footprint as Hospital.
  bed:{body:'M4 10h5v12h25q3 0 3 3v7h-5v-4H9v4H4Z',details:<><path d="M10 15h7q2 0 2 2v5h-9Z" fill="white" opacity=".85"/><path d="M20 17 33 17q3 0 3 3v4H20Z" fill="white" opacity=".42"/></>},
  heart:{body:'M20 10c-8-12-19-3-16 7 2 7 16 17 16 17S34 24 36 17c3-10-8-19-16-7Z',details:<path d="M7 19h8l3-6 4 10 3-4h8v2h-7l-5 7-4-10-1 3H7Z" fill="white" opacity=".9"/>},
  door:{body:'M8 7 29 4v30L8 37Z',details:<><path d="M12 10 25 8v22l-13 2Z" fill="white" opacity=".2"/><circle cx="23" cy="21" r="1.8" fill="white"/></>},
  baby:{body:'M19 4a8 8 0 0 1 8 8c0 3-1 4-3 6l9 6-5 10q-8 7-16 0L7 24l9-6c-3-2-4-4-4-6a8 8 0 0 1 7-8Z',details:<><circle cx="19.5" cy="12" r="5.6" fill="white" opacity=".88"/><path d="m9 24 19 10 3-5-17-10Z" fill="white" opacity=".45"/></>},
  stethoscope:{body:'M7 5h6v4h-2v9a7 7 0 0 0 14 0V9h-2V5h6v13a11 11 0 0 1-9 11v2a4 4 0 0 0 8 0v-2a6 6 0 1 1 4 0v2a8 8 0 0 1-16 0v-2A11 11 0 0 1 7 18Z',details:<circle cx="30" cy="24" r="2.5" fill="white" opacity=".9"/>},
  shield:{body:'M20 4 35 10v11c0 7-6 13-15 16C11 34 5 28 5 21V10Z',details:<path d="M17 12h6v6h6v6h-6v6h-6v-6h-6v-6h6Z" fill="white" opacity=".92"/>},
  shapes:{body:'M6 8h12v12H6Zm18 0 12 12H24ZM20 24a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm4 0h12v12H24Z'},
  organization:{body:'M5 15 20 5l15 10v20H5Z',details:<><path d="M8 16h24v3H8ZM10 21h5v10h-5Zm8 0h5v10h-5Zm8 0h5v10h-5ZM7 32h26v3H7Z" fill="white" opacity=".83"/></>},
  news:{body:'M6 5h27q3 0 3 3v25q0 3-3 3H8q-3 0-3-3V8Z',details:<><rect x="10" y="10" width="20" height="9" rx="2" fill="white" opacity=".92"/><path d="M10 23h20v3H10Zm0 6h16v3H10Z" fill="white" opacity=".78"/></>},
  flask:{body:'M15 5h10v4h-2v8l11 16q1 4-4 4H10q-5 0-4-4l11-16V9h-2Z',details:<><path d="M11 27h18l4 7H7Z" fill="white" opacity=".67"/><circle cx="20" cy="23" r="2" fill="white" opacity=".85"/></>},
  siren:{body:'M10 30V18a10 10 0 0 1 20 0v12h5v6H5v-6Z',details:<><path d="M14 17a6 6 0 0 1 6-6v12h-6Z" fill="white" opacity=".78"/><path d="M4 29h32v3H4Z" fill="white" opacity=".5"/></>},
  subscriber:{body:'M5 8h30q3 0 3 3v20q0 3-3 3H5q-3 0-3-3V11q0-3 3-3Z',details:<><path d="m4 10 16 13L36 10Z" fill="white" opacity=".7"/><path d="m4 32 12-10 4 3 4-3 12 10Z" fill="white" opacity=".25"/></>},
  crown:{body:'M4 12 13 20 20 7l7 13 9-8-4 21H8Z',details:<><path d="M9 28h22l-1 4H10Z" fill="white" opacity=".55"/><circle cx="20" cy="25" r="2.5" fill="white" opacity=".9"/></>},
  ticket:{body:'M5 10h30v8a4 4 0 0 0 0 8v8H5v-8a4 4 0 0 0 0-8Z',details:<path d="M23 13h2v4h-2Zm0 7h2v4h-2Zm0 7h2v4h-2ZM9 15h10v5H9Z" fill="white" opacity=".85"/>},
  wrench:{body:'M24 5a10 10 0 0 0-10 13L4 28q-3 3 0 6l2 2q3 3 6 0l11-12A10 10 0 0 0 35 12l-7 7-6-6 7-7Z',details:<circle cx="9" cy="31" r="2.2" fill="white" opacity=".85"/>},
  wallet:{body:'M7 9h27q3 0 3 3v21q0 3-3 3H7q-4 0-4-4V13q0-4 4-4Z',details:<><rect x="23" y="19" width="15" height="10" rx="3" fill="white" opacity=".8"/><circle cx="28" cy="24" r="2" fill="#17243a"/><path d="M8 13h24v3H8Z" fill="white" opacity=".55"/></>},
  payment:{body:'M5 8h30q3 0 3 3v19q0 3-3 3H5q-3 0-3-3V11q0-3 3-3Z',details:<><path d="M4 13h32v6H4Z" fill="#152033" opacity=".72"/><rect x="8" y="23" width="9" height="5" rx="2" fill="white" opacity=".9"/></>},
  person:{body:'M20 5a8 8 0 1 1 0 16 8 8 0 0 1 0-16ZM6 35v-3a14 14 0 0 1 28 0v3Z',details:<path d="M10 31q10-8 20 0v3H10Z" fill="white" opacity=".27"/>},
  bulb:{body:'M20 4a12 12 0 0 1 8 21l-3 5H15l-3-5A12 12 0 0 1 20 4ZM15 32h10v4H15Z',details:<path d="M14 21a8 8 0 0 1 6-13v12Z" fill="white" opacity=".78"/>},
  bug:{body:'M16 5h8v6l4 3 5-3 2 3-5 5v3h6v4h-6v3l5 4-2 3-6-4a10 10 0 0 1-14 0l-6 4-2-3 5-4v-3H4v-4h6v-3l-5-5 2-3 5 3 4-3Z',details:<path d="M18 17h4v15h-4Z" fill="white" opacity=".5"/>},
};
const defaults={pricing:'bed',insurance:'shield',support:'ticket',news:'news',subscriber:'subscriber',organization:'organization',wallet:'wallet',payment:'payment'};
function SpatialRecordVector({kind,icon:Icon,size=38,className=''}) {
  const id='spatial-record-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const ref=n=>'url(#'+id+'-'+n+')';
  const categoryPath= ['wallet','payment','approval','visit','insurance','organization','ambulance'].includes(kind) ? destinations[kind] : iconDestinations.get(Icon);
  const type=['wallet','payment','approval','visit','insurance','organization','ambulance'].includes(kind) ? defaults[kind] : (glyphs.get(Icon) || defaults[kind]);
  const path=categoryPath || (!type && destinations[kind]);
  if(path) return <span data-spatial-record-glyph={kind} data-glyph-object={path} className={className}><SpatialDestinationGlyph path={path} size={size} legacy/></span>;
  const name=type || 'news', art=shapes[name];
  return <svg data-spatial-record-glyph={kind} data-glyph-object={name} width={size} height={size} viewBox="0 0 42 42" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'-face'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--spatial-face-highlight,color-mix(in srgb,currentColor 52%,white))"/><stop offset=".46" stopColor="currentColor"/><stop offset="1" stopColor="color-mix(in srgb,currentColor 70%,#152033)"/></linearGradient>
      <linearGradient id={id+'-side'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="color-mix(in srgb,currentColor 72%,#17243a)"/><stop offset="1" stopColor="color-mix(in srgb,currentColor 30%,#17243a)"/></linearGradient>
      <radialGradient id={id+'-shadow'}><stop stopColor="#000" stopOpacity=".22"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="21" cy="36.5" rx="17" ry="3.5" fill={ref('shadow')}/>
    <path data-glyph-side d={art.body} transform="translate(1.8 1.8)" fill={ref('side')}/>
    <path data-glyph-face d={art.body} fill={ref('face')}/>
    {art.details}
  </svg>;
}

const SHAPE_ASSETS = Object.freeze({
  bed:'bed-standard',heart:'heart',door:'private-room',baby:'infant',stethoscope:'stethoscope',
  shield:'insurance',shapes:'service-category',organization:'organization',news:'news',flask:'lab',
  siren:'siren',subscriber:'subscription',crown:'membership',ticket:'support-ticket',
  wrench:'maintenance',wallet:'wallet',payment:'payment-card',person:'patient',bulb:'idea',bug:'bug-report',
});
const ROOM_ASSETS = new Map([[BedSingle,'bed-standard'],[HeartPulse,'bed-icu'],[DoorClosed,'bed-private'],
  [Baby,'bed-maternity'],[Stethoscope,'bed-pediatric'],[Shield,'bed-isolation']]);
export function SpatialRecordGlyph({kind,icon:Icon,size=38,className='',assetOverride,legacy=false}) {
  const categoryKind=['wallet','payment','approval','visit','insurance','organization','ambulance'].includes(kind);
  const type=categoryKind ? defaults[kind] : (glyphs.get(Icon) || defaults[kind]);
  const path=(categoryKind ? destinations[kind] : iconDestinations.get(Icon)) || (!type && destinations[kind]);
  if(path) return <span data-spatial-record-glyph={kind} data-glyph-object={path} className={className}>
    <SpatialDestinationGlyph path={path} size={size} assetOverride={assetOverride} legacy={legacy}/>
  </span>;
  const name=type || 'news';
  const roomAsset=['request','pricing'].includes(kind) ? ROOM_ASSETS.get(Icon) : undefined;
  // Unspecified/generic bed keeps its original neutral category glyph rather than implying Standard.
  const asset=assetOverride || roomAsset || ((['request','pricing'].includes(kind) && (Icon===Bed || Icon===BedDouble)) ? null : SHAPE_ASSETS[name]);
  return <IdentityArtwork name={asset} size={size} className={className} legacy={legacy}
    data-spatial-record-glyph={kind} data-glyph-object={name}
    fallback={<SpatialRecordVector kind={kind} icon={Icon} size={size} className={className}/>}/>;
}
