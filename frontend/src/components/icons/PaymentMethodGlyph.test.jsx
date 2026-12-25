import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {CashStackGlyph, PaymentCardGlyph} from './PaymentMethodGlyph';

test('cash wash blends to the canvas and has a unique paint reference per row', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => root.render(<><CashStackGlyph/><CashStackGlyph/><PaymentCardGlyph/></>));
    const [first, second, card] = host.querySelectorAll('svg');
    const ids = [first, second].map(svg => {
      const gradient = svg.querySelector('radialGradient');
      const stops = gradient.querySelectorAll('stop');
      expect(svg.getAttribute('fill')).toBe(`url(#${gradient.id})`);
      expect(stops[0].getAttribute('stop-opacity')).toBe('1');
      expect(Number(stops[stops.length-1].getAttribute('stop-opacity'))).toBeLessThan(.5);
      return gradient.id;
    });
    expect(ids[0]).not.toBe(ids[1]);
    const cardWash = card.querySelector('radialGradient');
    expect(card.getAttribute('fill')).toBe(`url(#${cardWash.id})`);
    expect(Number(cardWash.querySelector('stop').getAttribute('stop-opacity'))).toBeLessThan(1);
    expect(Number(cardWash.querySelector('stop:last-child').getAttribute('stop-opacity'))).toBeLessThan(.4);
  } finally {
    act(() => root.unmount());
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
