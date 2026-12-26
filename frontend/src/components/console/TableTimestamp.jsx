import React from 'react';
import { formatDayTime, formatListTimestamp } from '../../utils/dayTime';
import { ROW_TRAILING_META } from '../mobile/canon/GroupedList';

// Shared dense table timestamp. Each caller supplies its own authoritative
// clock (created vs latest activity); presentation must not change sorting.
export function TableTimestamp({value, prefix, ariaHidden=false, title}) {
  const stamp=formatListTimestamp(value);
  return <span {...{[`data-${prefix}-timestamp`]:true}} data-table-timestamp className={`text-right whitespace-nowrap ${ROW_TRAILING_META}`} aria-hidden={ariaHidden||undefined} title={title||formatDayTime(value)}>
    <span {...{[`data-${prefix}-time`]:true}} data-table-time className="block text-xs leading-5">{stamp.time}</span>
    <span {...{[`data-${prefix}-day`]:true}} data-table-day className="block text-[10px] leading-4">{stamp.day}</span>
  </span>;
}
