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
 const html=renderToStaticMarkup(<SpatialRecordGlyph kind={kind} icon={icon}/>);
 expect(html).toContain('data-glyph-object="'+object+'"');
 expect(html).not.toContain('class="lucide');
 if(!object.startsWith('/')){
   expect(html).toContain('data-glyph-face="true"');
   expect(html).toContain('data-glyph-side="true"');
   expect(html).toContain('currentColor 52%,white');
   expect(html).not.toContain('fill="none"');
 }
});
