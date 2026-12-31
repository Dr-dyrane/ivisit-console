import {OPEN_SCOPED_HOSPITAL_FROM_PANEL,openScopedHospitalFromPanel,requestScopedHospitalOpen,restoreHospitalDirectoryReturn} from './hospitalPanelNavigation';

test('current route resolves the identity to the exact visible scoped object and acknowledges only accepted opens',()=>{
  const target=new EventTarget(),hospital={id:'h2',name:'Other scoped hospital'},onOpen=jest.fn();
  const handler=event=>openScopedHospitalFromPanel(event,{hospitals:[{id:'h1'},hospital],onOpen});
  target.addEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,handler);
  expect(requestScopedHospitalOpen('h2',target)).toBe(true);
  expect(onOpen).toHaveBeenCalledWith(hospital);
  expect(requestScopedHospitalOpen('out-of-scope',target)).toBe(false);
  expect(requestScopedHospitalOpen('',target)).toBe(false);
  expect(onOpen).toHaveBeenCalledTimes(1);
  target.removeEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,handler);
  expect(requestScopedHospitalOpen('h2',target)).toBe(false);
});

test('locked workflows, loading or refused detail transitions never acknowledge or change the current record',()=>{
  const target=new EventTarget(),hospitals=[{id:'h1'}],onOpen=jest.fn();
  let locked=true,loading=false;
  target.addEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,event=>openScopedHospitalFromPanel(event,{hospitals,locked,loading,onOpen}));
  expect(requestScopedHospitalOpen('h1',target)).toBe(false);expect(onOpen).not.toHaveBeenCalled();
  locked=false;loading=true;expect(requestScopedHospitalOpen('h1',target)).toBe(false);expect(onOpen).not.toHaveBeenCalled();
  loading=false;onOpen.mockReturnValue(false);expect(requestScopedHospitalOpen('h1',target)).toBe(false);
});

test('restores phone directory scroll and focus to the exact originating record, not a dialog control or adjacent row',()=>{
  const port=document.createElement('main');
  port.scrollTo=jest.fn();
  port.innerHTML='<button data-mobile-hospital-row="first">First</button><button data-mobile-hospital-row="h:2">Second</button>';
  document.body.appendChild(port);
  const elsewhere=document.createElement('button');document.body.appendChild(elsewhere);
  try{
    elsewhere.focus();
    restoreHospitalDirectoryReturn({port,top:150,phoneRowId:'h:2'});
    expect(port.scrollTo).toHaveBeenCalledWith({top:150,behavior:'instant'});
    expect(document.activeElement).toBe(port.lastElementChild);
    elsewhere.focus();
    restoreHospitalDirectoryReturn({port,top:100,phoneRowId:'removed'});
    expect(document.activeElement).toBe(elsewhere);
    restoreHospitalDirectoryReturn({port,top:50,phoneRowId:null});
    expect(document.activeElement).toBe(elsewhere);
  }finally{port.remove();elsewhere.remove();}
});
