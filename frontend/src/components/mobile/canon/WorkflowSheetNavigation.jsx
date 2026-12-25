import React, { createContext, useContext, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, PanelRightClose, X } from 'lucide-react';
import { WorkflowTapButton as Button } from './WorkflowTapButton';

// The patient app's MapCommitDetailsTopSlot: equal leading/trailing slots,
// centered title and subtitle, a real previous step and a separate dismissal.
const SheetContext = createContext(null);
const StepContext = createContext(null);
const HeaderSuppressedContext = createContext(false);
// Retained parent steps must not render controls into the shared fixed header.
export const WorkflowHeaderScope = ({hidden=false,children}) => {
  const parentHidden=useContext(HeaderSuppressedContext);
  return <HeaderSuppressedContext.Provider value={parentHidden||hidden}>{children}</HeaderSuppressedContext.Provider>;
};
export const WorkflowSheetNavigationProvider = ({onClose,closeDisabled,onCollapse,collapseDisabled,collapseAsClose=false,collapseLabel,headerHost,onHeadingChange,children}) => <SheetContext.Provider value={{onClose,closeDisabled,onCollapse,collapseDisabled,collapseAsClose,collapseLabel,headerHost,onHeadingChange}}>{children}</SheetContext.Provider>;
export const WorkflowStepNavigationProvider = ({onBack,backDisabled,children}) => <StepContext.Provider value={{onBack,backDisabled}}>{children}</StepContext.Provider>;
export const useWorkflowSheetNavigation = () => useContext(SheetContext);
export const useWorkflowStepNavigation = () => useContext(StepContext);
// Reuse the shared neutral outline interaction pair; ghost uses the maroon accent foreground.
const controlClass = 'h-11 w-11 shrink-0 rounded-pill p-0 shadow-none';
export const WorkflowSheetHeader = ({title,subtitle,onBack,backDisabled,closeDisabled,background,compact=false}) => {
  const sheet=useWorkflowSheetNavigation();
  const step=useWorkflowStepNavigation();
  const suppressed=useContext(HeaderSuppressedContext);
  const onHeadingChange=sheet?.onHeadingChange;
  useLayoutEffect(()=>{if(!suppressed)onHeadingChange?.(title);},[title,suppressed,onHeadingChange]);
  if(suppressed)return null;
  const back=onBack===undefined?step?.onBack:onBack;
  const disabled=backDisabled??step?.backDisabled??false;
  const header=<header data-workflow-sheet-header data-sheet-compact={compact?true:undefined} className={background?"relative isolate min-h-[190px]":"min-h-[52px]"} data-workflow-header-artwork={background?true:undefined}>
    <div className={`relative z-10 grid min-h-[52px] grid-cols-[44px_minmax(0,1fr)_44px] ${background?"items-start":"items-center"} gap-2 pb-2`}>
    {back?<Button type="button" variant="outline" aria-label="Back to previous step" data-sheet-back onClick={back} disabled={disabled} className={controlClass}><ChevronLeft className="h-5 w-5" aria-hidden="true"/></Button>:<span aria-hidden="true"/>}
    <div className="min-w-0 text-center">
      <h2 data-visual-role="workflow-title" className="break-words text-lg font-semibold leading-tight text-foreground">{title}</h2>
      {subtitle&&<p data-visual-role="workflow-subtitle" className="mt-1 break-words text-xs leading-4 text-muted-foreground">{subtitle}</p>}
    </div>
    {sheet?.onClose?<Button type="button" variant="outline" aria-label="Close sheet" data-sheet-close disabled={closeDisabled||disabled||sheet.closeDisabled} onClick={sheet.onClose} className={controlClass}><X className="h-5 w-5" aria-hidden="true"/></Button>:sheet?.onCollapse?<Button type="button" variant="outline" aria-label={sheet.collapseLabel || (sheet.collapseAsClose?"Close hospital details":"Collapse hospital details")} title={sheet.collapseLabel || (sheet.collapseAsClose?"Close hospital details":"Collapse hospital details")} data-sheet-collapse disabled={disabled||sheet.collapseDisabled} onClick={sheet.onCollapse} className={controlClass}>{sheet.collapseAsClose?<X className="h-5 w-5" aria-hidden="true"/>:<PanelRightClose className="h-5 w-5" aria-hidden="true"/>}</Button>:<span aria-hidden="true"/>}
  </div>
    {/* Keep the original 190px hero at the normal header height, but move it
        down with additional title lines instead of painting through the text. */}
    {background&&<div data-workflow-artwork-layer className="pointer-events-none relative -mx-4 -mt-[52px] h-[190px] overflow-hidden md:-mx-6">{background}</div>}
  </header>;
  return sheet?.headerHost?createPortal(header,sheet.headerHost):header;
};
