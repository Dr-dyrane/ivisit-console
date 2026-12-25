import {OPEN_SCOPED_HOSPITAL_FROM_PANEL,openScopedHospitalFromPanel,requestScopedHospitalOpen} from './hospitalPanelNavigation';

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
