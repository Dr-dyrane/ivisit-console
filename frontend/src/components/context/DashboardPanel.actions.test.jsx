import { normalizeTodayActions } from './DashboardPanel';

test('Today panel contains one actionable row per destination, retaining evidence and blocked guidance', () => {
  const actions = normalizeTodayActions({
    today: { path:'/emergencies', primaryAction:'Review' },
    glanceItems: [{path:'/emergencies', label:'Requests', value:'1 to review'}, {path:'/verification',label:'Approvals',value:'4 waiting'}],
    rows: [{path:'/verification',actionLabel:'Open approvals',meta:'4 waiting'}, {path:'/emergencies',actionLabel:'Review requests',meta:'1 to review'}, {id:'blocked',label:'Ask admin',disabled:true}, {path:'/doctors',actionLabel:'Open staff',meta:'4 records'}],
  });
  expect(actions.map(action=>action.path)).toEqual(['/emergencies','/verification',undefined,'/doctors']);
  expect(actions[0]).toMatchObject({label:'Review requests',meta:'1 to review'});
  expect(actions[1]).toMatchObject({label:'Open approvals',meta:'4 waiting'});
  expect(actions[2]).toMatchObject({disabled:true});
});
