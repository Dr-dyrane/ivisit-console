import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AnalyticsExperience, compareFullDays } from './AnalyticsExperience';
jest.mock('../../../features/copilot', () => ({ CopilotActionButton: () => null }));
jest.mock('../../../features/copilot/finalDomainRequests', () => ({ createAnalyticsStatisticsRequest: () => ({}) }));

const series = [1,2,3,4,5,6,7].map((requests,i)=>({requests,day:`Day ${i+1}`,shortDay:`Dec ${i+1}`}));
const base = {stats:{totalEmergencies:28,totalHospitals:3,responseSampleSize:2,avgResponseTime:4},requestSample:{complete:true,returnedCount:28},sourceReadiness:{requests:true,hospitals:true},timeRange:'7d',snapshotTimeRange:'7d',snapshotReady:true,requestsByDay:series,requestsByStatus:[{name:'Completed',value:7},{name:'Accepted',value:21}],emergencyTypes:[],onTimeRangeChange:jest.fn(),onRefresh:jest.fn(),onOpenDetails:jest.fn()};

let container, root;
beforeAll(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;});
beforeEach(()=>{container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);});
afterEach(()=>{act(()=>root.unmount());container.remove();});
const render = props => act(()=>root.render(<AnalyticsExperience {...props}/>));
const text = () => container.textContent;
const heading = () => container.querySelector('h1').textContent;
const slider = () => container.querySelector('[role="slider"]');
const press = key => act(()=>slider().dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true})));
test('compares equal full-day spans, excludes today and suppresses partial trends',()=>{
  expect(compareFullDays(series,true)).toEqual({n:3,label:'+150%'});
  expect(compareFullDays(series,false)).toBeNull();
});
test('scrubbing reveals real daily counts, restores the period and switches range',()=>{
  render(base);
  expect(heading()).toBe('28');
  press('Home');
  expect(slider().getAttribute('aria-valuetext')).toBe('Day 1: 1 requests');
  expect(heading()).toBe('1');
  press('Escape');
  expect(heading()).toBe('28');
  act(()=>container.querySelector('button[aria-label="30 days"]').click());
  expect(base.onTimeRangeChange).toHaveBeenCalledWith('30d');
  expect(text()).toContain('25%');
  expect(text()).toContain('75%');
});
test('partial, unavailable and genuinely zero windows differ; permission-gated finance never leaks',()=>{
  render({...base,requestSample:{complete:false,returnedCount:28}});
  expect(slider()).toBeNull();
  expect(text()).toContain('Trend unavailable for a partial sample');
  expect(text()).not.toContain('Payments');
  render({...base,sourceReadiness:{requests:false,finance:true},financeSummary:{totalCredits:42,currency:'USD'}});
  expect(heading()).toBe('—');
  expect(text()).not.toContain('+$42.00');
  render({...base,stats:{totalEmergencies:0},requestsByDay:[],requestsByStatus:[]});
  expect(heading()).toBe('0');
  expect(text()).toContain('No requests in this window');
});
test('authorized payments use actual sign and current snapshot window remains readable during refresh',()=>{
  render({...base,timeRange:'30d',isFetching:true,canReadFinanceAnalytics:true,sourceReadiness:{...base.sourceReadiness,finance:true},financeSummary:{totalCredits:42,totalDebits:12,todayCredits:0,dailyAverageCredits:6,currency:'USD'}});
  expect(text()).toContain('+$42.00');
  expect(text()).toContain('−$12.00');
  expect(text()).toContain('Requests · 7 days');
  expect(text()).toContain('Updating · showing last loaded window');
});
test('adaptive desktop uses the exact same data and keeps the chart cursor and comparison mounted during scrubbing',()=>{
  render({...base,presentation:'adaptive'});
  expect(container.querySelector('[data-analytics-presentation="adaptive"]')).not.toBeNull();
  const cursor=container.querySelector('[data-analytics-scrub]');
  const chart=slider();
  const comparison=[...container.querySelectorAll('p')].find(p=>p.textContent.includes('vs prior'));
  expect(cursor.style.opacity).toBe('0');
  press('Home');
  expect(slider()).toBe(chart);
  expect(container.querySelector('[data-analytics-scrub]')).toBe(cursor);
  expect(cursor.style.opacity).toBe('1');
  expect(comparison.getAttribute('aria-hidden')).toBe('true');
  press('Escape');
  expect(cursor.style.opacity).toBe('0');
  expect(comparison.hasAttribute('aria-hidden')).toBe(false);
});
test('zero-filled series is an empty chart, and runner exists only during automatic search',()=>{
  render({...base,stats:{totalEmergencies:0},requestsByDay:series.map(row=>({...row,requests:0})),requestsByStatus:[]});
  expect(slider()).toBeNull();
  expect(text()).toContain('No requests in this window');
  expect(container.querySelector('[data-analytics-search-runner]')).toBeNull();
  render({...base,isLoading:true,isFetching:true,snapshotReady:false,sourceReadiness:{requests:false},searchingRange:'30d'});
  expect(container.querySelector('[data-analytics-search-runner]')).not.toBeNull();
  expect(text()).toContain('Checking 30 days');
  expect(slider()).toBeNull();
  render({...base,timeRange:'30d',snapshotTimeRange:'30d'});
  expect(container.querySelector('[data-analytics-search-runner]')).toBeNull();
  expect(slider()).not.toBeNull();
  expect(container.querySelector('button[aria-label="30 days"]').getAttribute('aria-pressed')).toBe('true');
});
