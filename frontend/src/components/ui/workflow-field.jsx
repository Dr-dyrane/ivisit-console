import React, {useEffect,useLayoutEffect,useRef,useId} from 'react';
import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';
import { cn } from '../../lib/utils';
import { Minus, Plus } from 'lucide-react';
import { Button } from './button';

// The label and control belong to one existing iVisit surface. Keep the
// inner control transparent; the whole field carries accessible focus, not a
// second nested card or an idle border.
export const workflowFieldControlClass = 'h-11 rounded-none bg-transparent px-0 py-0 font-normal shadow-none focus:bg-transparent focus:ring-0 focus-visible:bg-transparent focus-visible:ring-0 dark:bg-transparent dark:focus:bg-transparent dark:focus-visible:bg-transparent';

export const WorkflowField = ({ label, htmlFor, children, grouped = false, hideLabel = false }) => (
  <div data-workflow-field className={cn(grouped ? "rounded-inner" : "surface-card rounded-inner", "min-w-0 px-3 pt-2 pb-1 transition-colors focus-within:bg-foreground/15")}>
    <Label htmlFor={htmlFor} className={hideLabel ? "sr-only" : "block text-xs font-medium text-muted-foreground"}>{label}</Label>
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

export const WorkflowInput = ({ label, id, placeholder, grouped = false, hideLabel = false, focusOnEntry=false, ...props }) => {
  const ref=useEntryFocus(focusOnEntry,props.disabled,props.readOnly);
  const generatedId=useId();
  const fieldId=id||generatedId;
  return (
  <WorkflowField label={label} htmlFor={fieldId} grouped={grouped} hideLabel={hideLabel}>
    <Input ref={ref} id={fieldId} placeholder={placeholder ?? label} {...props} className={workflowFieldControlClass}/>
  </WorkflowField>
);};

export const WorkflowNumberStepper = ({label,id,value,onChange,min=0,max=2147483647,disabled=false,focusOnEntry=false,...props}) => {
  const ref=useEntryFocus(focusOnEntry,disabled,false);
  const generatedId=useId();
  const fieldId=id||generatedId;
  const numeric=/^\d+$/.test(String(value??''))?Number(value):null;
  const valid=Number.isSafeInteger(numeric)&&numeric>=min&&numeric<=max;
  const step=delta=>{const next=valid?numeric+delta:min;if(next<min||next>max)return;onChange?.({target:{value:String(next)}});};
  return <WorkflowField label={label} htmlFor={fieldId}><div className="flex items-center gap-2" data-workflow-number-stepper>
    <Button type="button" variant="outline" size="icon" aria-label={'Decrease '+label.toLowerCase()} disabled={disabled||!valid||numeric<=min} onClick={()=>step(-1)} className="h-11 w-11 shrink-0 rounded-pill surface-control"><Minus className="h-4 w-4"/></Button>
    <Input ref={ref} id={fieldId} inputMode="numeric" value={value} onChange={onChange} disabled={disabled} {...props} className={cn(workflowFieldControlClass,'min-w-0 text-center tabular-nums')}/>
    <Button type="button" variant="outline" size="icon" aria-label={'Increase '+label.toLowerCase()} disabled={disabled||(valid&&numeric>=max)} onClick={()=>step(1)} className="h-11 w-11 shrink-0 rounded-pill surface-control"><Plus className="h-4 w-4"/></Button>
  </div></WorkflowField>;
};

export const WorkflowTextarea = ({ label, id, placeholder, focusOnEntry=false, ...props }) => {
  const ref=useEntryFocus(focusOnEntry,props.disabled,props.readOnly);
  const generatedId=useId();
  const fieldId=id||generatedId;
  return (
  <WorkflowField label={label} htmlFor={fieldId}>
    <Textarea ref={ref} id={fieldId} placeholder={placeholder ?? label} {...props} className={cn(workflowFieldControlClass,'h-auto min-h-16 resize-y')}/>
  </WorkflowField>
);};
