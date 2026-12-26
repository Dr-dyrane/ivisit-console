import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AmbulanceClassificationGlyph} from './AmbulanceClassificationGlyph';

test('each care level shares a three-tone gradient with a 50% brand edge and distinct accessible label',()=>{
  const container=document.createElement('div');
  container.innerHTML=renderToStaticMarkup(<>{['BLS','ALS','CCT',''].map((type,index)=><AmbulanceClassificationGlyph key={index} type={type}/>)}</>);
  const glyphs=[...container.querySelectorAll('[data-ambulance-classification]')];
  expect(glyphs.map(svg=>svg.getAttribute('data-ambulance-classification'))).toEqual(['basic','advanced','critical','unknown']);
  const ids=new Set();
  for(const svg of glyphs){
    const gradient=svg.querySelector('linearGradient');
    ids.add(gradient.id);
    const stops=[...gradient.querySelectorAll('stop')];
    expect(stops.map(stop=>stop.getAttribute('offset'))).toEqual(['0%','50%','100%']);
    expect(stops[0].getAttribute('stop-color')).toContain('--foreground');
    expect(stops[1].getAttribute('stop-color')).toBe('currentColor');
    expect(stops[2].getAttribute('stop-color')).toContain('currentColor 50%, hsl(var(--primary)) 50%');
    expect(svg.querySelector('path').getAttribute('fill')==='url(#'+gradient.id+')'||svg.querySelector('path').getAttribute('stroke')==='url(#'+gradient.id+')').toBe(true);
    expect(svg.getAttribute('aria-label')).toBeTruthy();
    expect(svg.querySelector('text').getAttribute('fill')).toBe('currentColor');
  }
  expect(ids.size).toBe(4);
});
