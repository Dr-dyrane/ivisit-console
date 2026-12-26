import React from 'react';

// Notification groups established the visual hierarchy for all list sections.
// The page headline is separate; this is never an eyebrow or a card title.
export const SectionHeading = ({as: Heading = 'h3', children, className = ''}) => (
  <Heading data-section-heading className={`text-base font-bold text-foreground ${className}`}>{children}</Heading>
);
