import { getDriverMissionView } from './DriverMission';

const pickup = '24 Demo Junction, Lagos Mainland';
const first = {status:'accepted', pickup, destination:{kind:'pickup',coordinates:[6.51,3.39],label:'Northside Hospital'}};
const second = {status:'arrived', pickup, destination:{kind:'hospital',coordinates:[6.52,3.38],label:'Northside Hospital',hospital:{address:'120 Sample Avenue'}}};

test('accepted mission prioritizes pickup and the existing navigation target', () => {
  expect(getDriverMissionView(first)).toMatchObject({title:pickup,stage:'To pickup',companion:'Northside Hospital',companionLabel:'Next',navigateLabel:'Navigate to pickup',signal:'No live signal'});
});

test('arrived mission prioritizes the actual scoped receiving facility', () => {
  expect(getDriverMissionView(second)).toMatchObject({title:'Northside Hospital',stage:'To receiving facility',secondary:'120 Sample Avenue',companion:pickup,navigateLabel:'Navigate to hospital'});
});

test.each(['offered','expired','completed', null])('does not replace %s flows', status => {
  expect(getDriverMissionView({...first,status})).toBeNull();
});

test('never discloses coordinate strings as addresses or fabricates a missing point', () => {
  expect(getDriverMissionView({...first,pickup:'6.51, 3.39'}).title).toBe('Pinned pickup');
  expect(getDriverMissionView({...first,pickup:'GPS Coordinates',destination:{kind:'pickup'}}).title).toBe('Pickup location unavailable');
});

test('signal presentation does not infer a fresh fix from active sharing alone', () => {
  expect(getDriverMissionView({...first,tracking:{isActive:true,telemetryState:{state:'lost'}}}).signal).toBe('No live signal');
  expect(getDriverMissionView({...first,tracking:{isActive:true,telemetryState:{state:'delayed'}}}).signal).toBe('Signal delayed');
  expect(getDriverMissionView({...first,tracking:{isActive:true,telemetryState:{state:'live'}}}).signal).toBe('Live location');
});

test('an idle browser describes local sharing without contradicting a fresh assignment fix', () => {
  for (const state of ['live', 'delayed', undefined]) {
    expect(getDriverMissionView({...first,tracking:{isActive:false,telemetryState:{state}}}).signal).toBe('Not sharing');
  }
  expect(getDriverMissionView({...first,tracking:{isActive:false,status:'starting'}}).signal).toBe('Starting location');
  expect(getDriverMissionView({...first,tracking:{isActive:false,status:'error'}}).signal).toBe('Location unavailable');
});
