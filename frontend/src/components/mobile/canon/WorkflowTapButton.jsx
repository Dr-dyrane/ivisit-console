import React from 'react';
import { buttonVariants } from '../../ui/button';
import { cn } from '../../../lib/utils';
import { TapButton, TapCard } from './Tap';

// Workflow controls share the exact existing iVisit motion/feedback primitives.
// Preserve the button surface/hover recipe; let the motion primitive own scale.
export const WorkflowTapButton=React.forwardRef(({row=false,variant,size,className,...props},ref)=>{
  const Tap=row?TapCard:TapButton;
  return <Tap ref={ref} data-interactive-row={row?true:undefined} className={cn(buttonVariants({variant,size}),className,'transition-[color,background-color,box-shadow] motion-safe:active:scale-100')} {...props}/>;
});
WorkflowTapButton.displayName='WorkflowTapButton';
