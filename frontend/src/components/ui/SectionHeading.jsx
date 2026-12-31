import React from 'react';

// A real section heading remains prominent; a label organizing record rows
// is subordinate to the row identity. Both retain their semantic heading level.
export const SectionHeading = ({as: Heading = 'h3', children, className = '', variant = 'section'}) => {
  const group = variant === 'group';
  return (
    <Heading data-section-heading={group ? 'group' : true} className={`${group ? 'text-xs font-medium text-muted-foreground' : 'text-base font-bold text-foreground'} ${className}`}>{children}</Heading>
  );
};
