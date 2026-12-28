import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getOwnSupportTicket } from '../../../services/supportTicketsService';

// Exact record handoff, independent of the current page, filters and pagination.
export const useSupportNotificationHandoff = ({ actorId, allowed, onOpen, onClear }) => {
  const [params, setParams] = useSearchParams();
  const requested = params.get('notification') === '1';
  const ticketId = params.get('id');
  const actions = useRef({ onOpen, onClear });
  actions.current = { onOpen, onClear };
  useEffect(() => {
    if (!requested || !allowed || !actorId) return undefined;
    let active = true;
    actions.current.onClear();
    const consume = () => setParams(current => {
      const next = new URLSearchParams(current);
      if (next.get('id') === ticketId && next.get('notification') === '1') {
        next.delete('notification');
        next.delete('id');
      }
      return next;
    }, { replace: true });
    getOwnSupportTicket(ticketId, actorId).then(ticket => {
      if (!active) return;
      if (ticket?.id === ticketId && ticket?.user_id === actorId) actions.current.onOpen(ticket);
      else toast.info('This support request is unavailable in your current workspace.');
      consume();
    }).catch(() => {
      if (!active) return;
      toast.error('Support request could not load. Try again.');
      consume();
    });
    return () => { active = false; };
  }, [actorId, allowed, requested, ticketId, setParams]);
};
