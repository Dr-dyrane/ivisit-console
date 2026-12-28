import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProposalSummary, HideTodayReview } from './ProposalSummary';

const proposal = {
  title: 'Request REQ-514070',
  summary: 'Five current signals are available for review.',
  evidence: [
    {
      label: 'Lifecycle status',
      value: 'Completed',
      status: 'neutral',
    },
    {
      label: 'Patient arrival',
      value: 'Confirmed 3:46 PM',
      status: 'ready',
    },
    {
      label: 'Payment',
      value: 'Cash Payment \u00b7 160.00 USD \u00b7 Completed',
      status: 'neutral',
    },
    {
      label: 'Responder',
      value: `Demo Driver 2 \u00b7 ETA pending \u00b7 ${'unbroken'.repeat(24)}`,
      status: 'neutral',
    },
  ],
  guardrail: 'This explanation cannot change the emergency lifecycle.',
};

describe('ProposalSummary constrained evidence layout', () => {
  it('stacks values under semantic labels and keeps long content breakable', () => {
    const markup = renderToStaticMarkup(
      <ProposalSummary proposal={proposal} isPreparing={false} error={null} />,
    );

    expect(markup).toContain('<dl');
    expect(markup).toContain('<dt');
    expect(markup).toContain('>Payment</dt>');
    expect(markup).toContain('<dd class="mt-1.5 min-w-0 max-w-full whitespace-pre-wrap');
    expect(markup).toContain('[overflow-wrap:anywhere]');
    expect(markup).toContain('Cash Payment \u00b7 160.00 USD \u00b7 Completed');
    expect(markup).toContain('Demo Driver 2 \u00b7 ETA pending');
  });

  it('humanizes consequential states and suppresses neutral implementation labels', () => {
    const markup = renderToStaticMarkup(
      <ProposalSummary proposal={proposal} isPreparing={false} error={null} />,
    );

    expect(markup).toContain('>Confirmed</span>');
    expect(markup).not.toContain('>ready</span>');
    expect(markup).not.toContain('>neutral</span>');
  });

  it('does not render internal capability guardrails as user-facing copy', () => {
    const markup = renderToStaticMarkup(
      <ProposalSummary proposal={proposal} isPreparing={false} error={null} />,
    );

    expect(markup).not.toContain(proposal.guardrail);
    expect(markup).not.toMatch(/backend|receiver|proposal-only|current screen/i);
  });

  it('renders prepared workflow cards and a concise confirmation state', () => {
    const action = {
      id: 'prepare.schedules',
      label: 'Prepare schedules',
      description: 'Open staff scheduling.',
      availability: 'available',
      stages: ['prepare', 'confirm', 'execute'],
      requiresConfirmation: true,
      command: { id: 'workflow.open_schedules' },
    };
    const actionMarkup = renderToStaticMarkup(
      <ProposalSummary
        proposal={{ ...proposal, suggestedActions: [action] }}
        isPreparing={false}
        error={null}
      />,
    );
    const confirmationMarkup = renderToStaticMarkup(
      <ProposalSummary
        proposal={{ ...proposal, suggestedActions: [action] }}
        pendingAction={action}
        isPreparing={false}
        error={null}
      />,
    );

    expect(actionMarkup).toContain('Prepare schedules');
    expect(actionMarkup).toContain('Open staff scheduling.');
    expect(confirmationMarkup).toContain('Open workflow');
    expect(confirmationMarkup).toContain('You will review any changes there.');
  });

  it('keeps warnings and confirmed evidence visible; uses a disclosure for optional details after next steps', () => {
    const action = {id:'open',label:'Open requests',description:'Review requests.',availability:'available'};
    const markup = renderToStaticMarkup(<ProposalSummary proposal={{
      ...proposal,
      evidence:[...proposal.evidence,{label:'Urgent care signal',value:'Review now',status:'critical'}],
      suggestedActions:[action],
    }} />);
    expect(markup.indexOf('Urgent care signal')).toBeLessThan(markup.indexOf('<details'));
    expect(markup.indexOf('Open requests')).toBeLessThan(markup.indexOf('<details'));
    expect(markup).toContain('More details (2)');
    expect(markup).not.toContain('<details open');
  });

  it('provides a product-language retry action for a preparation error', () => {
    const markup = renderToStaticMarkup(
      <ProposalSummary proposal={null} isPreparing={false} error={new Error('invalid request')} onRetry={() => {}} />,
    );

    expect(markup).toContain('Ivi is unavailable right now.');
    expect(markup).toContain('Try again');
    expect(markup).not.toContain('invalid request');
  });
});

test('mobile Copilot shares compact Stats identities and keeps workflow controls and warnings', () => {
  const action = {
    id:'prepare.schedules', label:'Prepare schedules', description:'Open staff scheduling.',
    availability:'available', stages:['prepare','confirm','execute'], requiresConfirmation:true,
    command:{id:'workflow.open_schedules'},
  };
  const markup=renderToStaticMarkup(<ProposalSummary mobile proposal={{
    title:'Hospital statistics',summary:'Confirm the required room type before routing.',
    evidence:[
      {label:'Matching hospitals',value:'2',status:'neutral'},
      {label:'Available',value:'2',status:'ready'},
      {label:'Data connection',value:'Live',status:'neutral'},
      {label:'Busy',value:'0',status:'neutral'},
      {label:'Full',value:'1',status:'critical'},
    ],
    suggestedActions:[action],
  }}/>);
  expect(markup).toContain('data-copilot-evidence="Matching hospitals"');
  expect(markup).toContain('data-copilot-evidence="Busy"');
  expect(markup).toContain('data-info-disclosure');
  expect(markup).not.toContain('Data connection');
  expect(markup.indexOf('data-copilot-evidence="Full"')).toBeLessThan(markup.indexOf('<details'));
  expect(markup).toContain('Prepare schedules');
});

test('mobile evidence, actions and disclosed evidence have no ornamental hairlines', () => {
  const actions = ['Open requests', 'Open hospitals'].map(label => ({id:label,label,availability:'available'}));
  const markup = renderToStaticMarkup(<ProposalSummary mobile proposal={{ ...proposal, suggestedActions:actions }} />);
  expect(markup).toContain('data-row-family="metric"');
  expect(markup).toContain('data-row-family="navigation"');
  expect(markup).toContain('More details (2)');
  expect(markup).not.toContain('data-canon-hairline');
});

describe('Today guidance disclosure',()=>{
  const review={...proposal,actionId:'dashboard.explain'};
  it('provides an explicit collapse action only for Today guidance',()=>{
    expect(renderToStaticMarkup(<HideTodayReview proposal={review} onHide={()=>{}}/>)).toContain('Hide review');
    expect(renderToStaticMarkup(<HideTodayReview proposal={proposal} onHide={()=>{}}/>)).toBe('');
    expect(renderToStaticMarkup(<HideTodayReview proposal={review} onHide={()=>{}} disabled/>)).toBe('');
  });
});

test('Today leads with evidence, keeps warnings visible and discloses secondary actions', () => {
  const markup = renderToStaticMarkup(<ProposalSummary mobile onHideReview={()=>{}} proposal={{
    actionId:'dashboard.explain', title:'Requests', summary:'Check readiness.',
    evidence:[
      {label:'Requests', value:'3 to review', status:'critical'},
      {label:'Approvals', value:'4 waiting', status:'attention'},
      {label:'Data connection', value:'Offline', status:'blocked'},
    ],
    suggestedActions:['Review requests','Review approvals'].map(label=>({id:label,label,availability:'available'})),
  }}/>);
  expect(markup).toContain('3 to review');
  expect(markup).toContain('4 waiting');
  expect(markup).toContain('Review requests');
  expect(markup).toContain('Offline');
  expect(markup.indexOf('Offline')).toBeLessThan(markup.indexOf('Review requests'));
  expect(markup).toContain('More actions (1)');
  expect(markup).not.toContain('Review approvals');
});
