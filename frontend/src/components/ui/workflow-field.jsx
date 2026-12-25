import React, {useEffect,useLayoutEffect,useRef} from 'react';
import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';
import { cn } from '../../lib/utils';

// The label and control belong to one existing iVisit surface. Keep the
// inner control transparent; the whole field carries accessible focus, not a
// second nested card or an idle border.
export const workflowFieldControlClass = 'h-11 rounded-none bg-transparent px-0 py-0 font-normal shadow-none focus:bg-transparent focus:ring-0 focus-visible:bg-transparent focus-visible:ring-0 dark:bg-transparent dark:focus:bg-transparent dark:focus-visible:bg-transparent';

export const WorkflowField = ({ label, htmlFor, children, grouped = false }) => (
  <div data-workflow-field className={cn(grouped ? "rounded-inner" : "surface-card rounded-inner", "min-w-0 px-3 pt-2 pb-1 transition-colors focus-within:bg-foreground/15")}>
    <Label htmlFor={htmlFor} className="block text-xs font-medium text-muted-foreground">{label}</Label>
    {children}
  </div>
);

// Opt in only at the first field of intentional editing/creation steps.
const useEntryFocus = (focusOnEntry, disabled, readOnly) => {
  const ref=useRef(null);
  const wasEditing=useRef(false);
  useLayoutEffect(()=>{
    const node=ref.current;
    if(!focusOnEntry || disabled || readOnly || !node || node.closest('[hidden],[inert]'))return;
    node.focus({preventScroll:true});
  },[focusOnEntry,disabled,readOnly]);
  useEffect(()=>{
    if(wasEditing.current&&!focusOnEntry&&document.activeElement===ref.current)ref.current.blur();
    wasEditing.current=focusOnEntry;
  },[focusOnEntry]);
  return ref;
};

export const WorkflowInput = ({ label, id, placeholder, grouped = false, focusOnEntry=false, ...props }) => {
  const ref=useEntryFocus(focusOnEntry,props.disabled,props.readOnly);
  return (
  <WorkflowField label={label} htmlFor={id} grouped={grouped}>
    <Input ref={ref} id={id} placeholder={placeholder ?? label} {...props} className={workflowFieldControlClass}/>
  </WorkflowField>
);};

export const WorkflowTextarea = ({ label, id, placeholder, focusOnEntry=false, ...props }) => {
  const ref=useEntryFocus(focusOnEntry,props.disabled,props.readOnly);
  return (
  <WorkflowField label={label} htmlFor={id}>
    <Textarea ref={ref} id={id} placeholder={placeholder ?? label} {...props} className={cn(workflowFieldControlClass,'h-auto min-h-16 resize-y')}/>
  </WorkflowField>
);};
