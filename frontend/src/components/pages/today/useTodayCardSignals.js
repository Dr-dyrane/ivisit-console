import { useEffect, useState } from 'react';
import { appendCardObservation, buildCardTrend } from './todayCardDeck';

// Use the already-loaded scope's exact counts, with no additional polling or storage.
export function useTodayCardSignals(cards, scope, live) {
  const [history, setHistory] = useState({ scope:null, samples:{} });
  // Cards are memoized by the live model. Never reuse a series for another principal.
  useEffect(() => {
    setHistory(previous => {
      const source = previous.scope === scope ? previous.samples : {};
      if (!scope || !live) return previous.scope === scope && !Object.keys(source).length ? previous : {scope,samples:{}};
      const samples = Object.fromEntries(cards.filter(card => Number.isFinite(card.observedCount)).map(card => [
        card.label, appendCardObservation(source[card.label] || [], card.observedCount, Date.now()),
      ]));
      const keys = Object.keys(samples);
      if (previous.scope === scope && keys.length === Object.keys(source).length && keys.every(key => samples[key] === source[key])) return previous;
      return {scope,samples};
    });
  }, [cards, scope, live]);
  return cards.map(card => ({
    ...card,
    trend: live && scope && history.scope === scope ? buildCardTrend(history.samples[card.label]) : null,
  }));
}
