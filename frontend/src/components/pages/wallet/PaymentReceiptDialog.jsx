import { projectOrganizationPaymentActivity } from './organizationPaymentActivity';
import React from 'react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { walletRecordSheetProps } from './WalletRecordOverview';

// A payment receipt is evidence, never an editable financial command.
export const PaymentReceiptDialog = ({ payment, onClose, formatCurrency, organizationScoped = false }) => payment ? (
  <MobileDetailSheet key={payment.id} {...walletRecordSheetProps({
    item: organizationScoped && !payment.activity_type ? projectOrganizationPaymentActivity([payment])[0] : payment, kind: 'payments', formatCurrency, onClose,
  })} />
) : null;
