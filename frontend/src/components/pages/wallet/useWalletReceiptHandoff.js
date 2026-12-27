import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getWalletPaymentById } from '../../../services/walletService';

// Explicit receipt handoffs are distinct from ordinary desktop row focus.
// A stale or inaccessible ID never falls back to a different payment.
export const useWalletReceiptHandoff = ({ actorId, allowed, setActiveTab, setSelectedPayment }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const receiptRequested = searchParams.get('receipt') === '1';
  const paymentId = searchParams.get('id');
  useEffect(() => {
    if (!receiptRequested || !allowed || !actorId) return undefined;
    let active = true;
    setActiveTab('payments');
    setSelectedPayment(null);
    const clearReceipt = () => setSearchParams(current => {
      const next = new URLSearchParams(current);
      if (next.get('id') === paymentId && next.get('receipt') === '1') next.delete('receipt');
      return next;
    }, { replace: true });
    getWalletPaymentById(paymentId, actorId).then(payment => {
      if (!active) return;
      if (payment) setSelectedPayment(payment);
      else toast.info('This payment is unavailable in your current workspace.');
      clearReceipt();
    }).catch(() => {
      if (!active) return;
      toast.error('Payment details could not load. Please try again.');
      clearReceipt();
    });
    return () => { active = false; };
  }, [actorId, allowed, paymentId, receiptRequested, setActiveTab, setSearchParams, setSelectedPayment]);
};
