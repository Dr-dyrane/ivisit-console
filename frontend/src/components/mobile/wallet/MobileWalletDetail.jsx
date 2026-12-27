import React from 'react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { walletRecordSheetProps } from '../../pages/wallet/WalletRecordOverview';

export const getMobileWalletDetailProps = ({ activeEntry, setActiveEntry, wallet, formatCurrency }) => {
  if (!activeEntry) return null;
  return walletRecordSheetProps({
    item: activeEntry.item,
    kind: activeEntry.kind,
    wallet,
    formatCurrency,
    onClose: () => setActiveEntry(null),
  });
};

export const MobileWalletDetail = (props) => {
  const detailProps = getMobileWalletDetailProps(props);
  return detailProps ? <MobileDetailSheet {...detailProps} /> : null;
};
