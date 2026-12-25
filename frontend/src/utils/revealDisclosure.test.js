import { revealDisclosure } from './revealDisclosure';

function fixture(targetBounds) {
  const outer=document.createElement('div'),port=document.createElement('div'),target=document.createElement('div');
  outer.style.overflowY=port.style.overflowY='auto';
  port.style.scrollPaddingTop='60px';port.style.scrollPaddingBottom='10px';
  for(const node of [outer,port]) {
    Object.defineProperties(node,{clientHeight:{value:400},scrollHeight:{value:900}});
    node.getBoundingClientRect=()=>({top:100,bottom:500,height:400});
    node.scrollBy=jest.fn();
  }
  target.getBoundingClientRect=()=>targetBounds;
  port.append(target);outer.append(port);document.body.append(outer);
  return {outer,port,target,cleanup:()=>outer.remove()};
}
test('clipped disclosure scrolls its own pane by only the necessary amount',()=>{
  const f=fixture({top:390,bottom:550,height:160});
  revealDisclosure(f.target);
  expect(f.port.scrollBy).toHaveBeenCalledWith({top:68,behavior:'smooth'});
  expect(f.outer.scrollBy).not.toHaveBeenCalled();f.cleanup();
});
test('already visible content does not move the pane',()=>{
  const f=fixture({top:200,bottom:410,height:210});
  revealDisclosure(f.target);
  expect(f.port.scrollBy).not.toHaveBeenCalled();f.cleanup();
});
test('tall content reveals its beginning, not the last row',()=>{
  const f=fixture({top:420,bottom:1000,height:580});
  revealDisclosure(f.target);
  expect(f.port.scrollBy).toHaveBeenCalledWith({top:252,behavior:'smooth'});f.cleanup();
});
