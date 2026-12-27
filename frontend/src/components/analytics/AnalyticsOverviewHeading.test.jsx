import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity} from 'lucide-react';
import {AnalyticsOverviewHeading} from './AnalyticsOverviewHeading';

jest.mock('../../hooks/useFeedback', () => ({useFeedback: () => ({triggerFromEvent: jest.fn()})}));

test.each([true, false])('analytics heading keeps scope and actual statistics without narrative copy (phone=%s)', phone => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const onOpenDetails = jest.fn();
  const signal = {icon:Activity, tone:'primary', label:'Organization activity', headline:'Latest 12 requests', subhead:'Unnecessary explanatory sentence.'};
  try {
    act(() => root.render(<AnalyticsOverviewHeading phone={phone} signal={signal} metrics={[{id:'requests',label:'Loaded requests', value:'12', color:'green'}]} onOpenDetails={onOpenDetails}><button type="button">Last 30 days</button></AnalyticsOverviewHeading>));
    expect(host.querySelector('h1').textContent).toBe('Latest 12 requests');
    expect(host.textContent).toContain('Organization activity');
    expect(host.textContent).toContain('Loaded requests');
    expect(host.textContent).toContain('Last 30 days');
    expect(host.textContent).not.toContain(signal.subhead);
    act(() => host.querySelector('[aria-label="View analytics statistics"]').click());
    expect(onOpenDetails).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
