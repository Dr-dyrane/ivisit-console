import React,{act} from 'react';
import fs from 'fs';
import path from 'path';
import {createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {IdentityArtwork, IDENTITY_ARTWORK, identityArtworkPath} from './IdentityArtwork';

test('all 48 known local identity assets are present; unknown paths cannot become external requests',()=>{
 expect(IDENTITY_ARTWORK).toHaveLength(48);
 for(const name of IDENTITY_ARTWORK) {
  const bytes=fs.readFileSync(path.join(process.cwd(),'public',identityArtworkPath(name)));
  expect(bytes.subarray(0,4).toString()).toBe('RIFF');
  expect(bytes.subarray(8,12).toString()).toBe('WEBP');
 }
 expect(identityArtworkPath('https://example.com/image')).toBeNull();
 expect(identityArtworkPath('../hospital')).toBeNull();
});
test('32px+ art is decorative and reserves exact dimensions, below 32 restores the original',()=>{
 const h=renderToStaticMarkup(<IdentityArtwork name="hospital" size={38} fallback={<i/>}/>);
 expect(h).toContain('width="38" height="38"');
 expect(h).toContain('alt="" aria-hidden="true"');
 expect(renderToStaticMarkup(<IdentityArtwork name="hospital" size={24} fallback={<i data-original="true"/>}/>)).toContain('data-original="true"');
});
test('a failed asset restores the supplied original glyph without breaking the row',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 try {
  act(()=>root.render(<IdentityArtwork name="hospital" fallback={<i data-original="true"/>}/>));
  act(()=>el.querySelector('img').dispatchEvent(new Event('error')));
  expect(el.querySelector('[data-original]')).not.toBeNull();
 } finally {act(()=>root.unmount());el.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
