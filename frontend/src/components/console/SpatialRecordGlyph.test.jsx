import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Ambulance,BedSingle,HeartPulse,DoorClosed,Baby,Stethoscope,Shield,Shapes,CircleDollarSign,Hospital,ClipboardCheck,Newspaper,FlaskConical,Siren,Mail,Crown,Ticket,Wrench,Wallet,User,Lightbulb,Bug} from 'lucide-react';
import {SpatialRecordGlyph} from './SpatialRecordGlyph';

test.each([
 ['request',BedSingle,'bed'],['pricing',HeartPulse,'heart'],['pricing',DoorClosed,'door'],['pricing',Baby,'baby'],['pricing',Stethoscope,'stethoscope'],['pricing',Shield,'shield'],['pricing',Shapes,'shapes'],
 ['request',Ambulance,'/ambulances'],['request',Hospital,'/hospitals'],['request',ClipboardCheck,'/emergencies'],['pricing',CircleDollarSign,'/pricing'],
 ['news',Newspaper,'news'],['news',FlaskConical,'flask'],['news',Siren,'siren'],
 ['subscriber',Mail,'subscriber'],['subscriber',Crown,'crown'],
 ['support',Ticket,'ticket'],['support',Wrench,'wrench'],['support',Wallet,'wallet'],['support',User,'person'],['support',Lightbulb,'bulb'],['support',Bug,'bug'],
 ['wallet',Wallet,'wallet'],['payment',Wallet,'payment'],
])('%s has a distinct solid object for %s', (kind,icon,object)=>{
 const html=renderToStaticMarkup(<SpatialRecordGlyph kind={kind} icon={icon} legacy/>);
 expect(html).toContain('data-glyph-object="'+object+'"');
 expect(html).not.toContain('class="lucide');
 if(!object.startsWith('/')){
   expect(html).toContain('data-glyph-face="true"');
   expect(html).toContain('data-glyph-side="true"');
   expect(html).toContain('currentColor 52%,white');
   expect(html).not.toContain('fill="none"');
 }
});

test.each([
 ['request',BedSingle,'bed-standard'],['pricing',HeartPulse,'bed-icu'],['pricing',DoorClosed,'bed-private'],
 ['request',Baby,'bed-maternity'],['request',Stethoscope,'bed-pediatric'],['request',Shield,'bed-isolation'],
 ['request',Ambulance,'ambulance-unknown'],['request',Hospital,'hospital'],['request',ClipboardCheck,'request'],
 ['pricing',CircleDollarSign,'pricing'],['news',Newspaper,'news'],['news',FlaskConical,'lab'],
 ['news',Siren,'siren'],['subscriber',Mail,'subscription'],['subscriber',Crown,'membership'],
 ['support',Ticket,'support-ticket'],['support',Wrench,'maintenance'],['support',Wallet,'wallet'],
 ['support',User,'patient'],['support',Lightbulb,'idea'],['support',Bug,'bug-report'],
 ['wallet',Wallet,'wallet'],['payment',Wallet,'payment-card']
])('renders a distinct decorative raster identity for %s', (kind,icon,asset)=>{
 const html=renderToStaticMarkup(<SpatialRecordGlyph kind={kind} icon={icon}/>);
 expect(html).toContain('data-identity-artwork="'+asset+'"');
 expect(html).toContain('src="/identity-v1/'+asset+'.webp"');
 expect(html).toContain('alt=""');
 expect(html).toContain('aria-hidden="true"');
});
test('a tiny footprint stays vector, not a miniature object',()=>{
 expect(renderToStaticMarkup(<SpatialRecordGlyph kind="request" icon={BedSingle} size={24}/>)).not.toContain('data-identity-artwork');
});
