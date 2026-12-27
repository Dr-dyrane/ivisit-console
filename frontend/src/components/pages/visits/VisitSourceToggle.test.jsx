import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { VisitSourceToggle } from './VisitSourceToggle';

describe('VisitSourceToggle', () => {
  let container;
  let root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const renderToggle = (viewMode) => {
    const onChange = jest.fn();
    act(() => {
      root.render(<VisitSourceToggle viewMode={viewMode} onChange={onChange} />);
    });
    return { history: container.querySelector('[aria-label="Show visit history"]'), scheduled: container.querySelector('[aria-label="Show scheduled visits"]'), onChange };
  };

  it('enters scheduled visits from the history lane', () => {
    const { history, scheduled, onChange } = renderToggle('all');
    expect(history.getAttribute('aria-pressed')).toBe('true');
    expect(scheduled.getAttribute('aria-pressed')).toBe('false');
    act(() => scheduled.click());
    expect(onChange).toHaveBeenCalledWith('scheduled');
  });

  it('returns to visit history from the scheduled lane', () => {
    const { history, scheduled, onChange } = renderToggle('scheduled');
    expect(scheduled.getAttribute('aria-pressed')).toBe('true');
    expect(scheduled.getAttribute('data-state')).toBe('active');
    act(() => history.click());
    expect(onChange).toHaveBeenCalledWith('all');
  });
});
