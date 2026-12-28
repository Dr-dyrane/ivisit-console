import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import { IviMark } from './IviMark';

test('Ivi marks retain a decorative, unique solid vector identity across sizes', () => {
  const container=document.createElement('div');
  container.innerHTML=renderToStaticMarkup(<><IviMark size={20}/><IviMark size={64}/></>);
  const marks=container.querySelectorAll('[data-ivi-mark]');
  expect(marks).toHaveLength(2);
  expect(marks[0].getAttribute('width')).toBe('20');
  expect(marks[1].getAttribute('height')).toBe('64');
  const ids=[];
  marks.forEach(mark=>{
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(mark.querySelectorAll('g')).toHaveLength(5);
    expect(mark.querySelectorAll('path')).toHaveLength(10);
    expect(mark.querySelectorAll('[stroke],animate,animateTransform')).toHaveLength(0);
    expect(mark.querySelectorAll('linearGradient')).toHaveLength(2);
    mark.querySelectorAll('[id]').forEach(node=>ids.push(node.id));
  });
  expect(new Set(ids).size).toBe(6);
});


