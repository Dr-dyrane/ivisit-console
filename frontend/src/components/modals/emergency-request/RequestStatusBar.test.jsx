import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import { RequestStatusBar } from './RequestStatusBar';

describe('RequestStatusBar', () => {
  it('renders shared lifecycle evidence without exposing generic status controls', () => {
    const presentation = buildEmergencyLifecyclePresentation({
      id: 'request-1',
      status: 'in_progress',
      service_type: 'ambulance',
      current_responder_assignment_id: 'assignment-1',
      ambulance_id: 'ambulance-1',
    });
    const markup = renderToStaticMarkup(<RequestStatusBar presentation={presentation} />);

    expect(markup).toContain('aria-label="Request lifecycle"');
    expect(markup).toContain('aria-current="step"');
    expect(markup).toContain('Requested');
    expect(markup).toContain('Response');
    expect(markup).not.toContain('<button');
  });

  it('renders only the actual three-stage bed timeline for a completed reservation', () => {
    const presentation = buildEmergencyLifecyclePresentation({
      service_type: 'bed',
      status: 'completed',
      bed_number: 'B-4',
      completed_at: '2026-12-31T20:00:00Z',
    });
    const markup = renderToStaticMarkup(<RequestStatusBar presentation={presentation} />);
    const container = document.createElement('div');
    container.innerHTML = markup;
    const steps = Array.from(container.querySelectorAll('[role="listitem"]'));

    expect(steps.map((step) => step.textContent)).toEqual(['Requested', 'Reserved', 'Completed']);
    expect(steps.filter((step) => step.getAttribute('aria-current') === 'step')).toEqual([steps[2]]);
    expect(steps[0].className).toContain('bg-primary/5');
    expect(steps[1].className).toContain('bg-primary/5');
    expect(markup).not.toContain('Arrived');
  });

  it('renders the Arrived step for an explicitly arrived legacy bed', () => {
    const presentation = buildEmergencyLifecyclePresentation({ service_type: 'bed', status: 'arrived' });
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(<RequestStatusBar presentation={presentation} />);
    const steps = Array.from(container.querySelectorAll('[role="listitem"]'));

    expect(steps.map((step) => step.textContent)).toEqual(['Requested', 'Reserved', 'Arrived', 'Completed']);
    expect(container.querySelector('[aria-current="step"]').textContent).toBe('Arrived');
    expect(steps[3].className).toContain('text-muted-foreground/40');
  });
});
