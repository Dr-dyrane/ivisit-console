import React from 'react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { walletRecordSheetProps } from './WalletRecordOverview';

// A payment receipt is evidence, never an editable financial command.
export const PaymentReceiptDialog = ({ payment, onClose, formatCurrency }) => payment ? (
  <MobileDetailSheet key={payment.id} {...walletRecordSheetProps({
    item: payment, kind: 'payments', formatCurrency, onClose,
  })} />
) : null;
