import {jsx} from 'react/jsx-runtime';
import {WorkflowRow,WorkflowNumberStepper} from './HospitalWorkflowLayout';
export const objectSpread=(target,...sources)=>Object.assign(target,...sources);
export const RecoveredPropertyRow=({value,detail,...props})=>jsx(WorkflowRow,{...props,detail, trailingValue:value});
export const RecoveredStepper=({onValueChange,max,...props})=>jsx(WorkflowNumberStepper,{...props,max:max??2147483647,onChange:e=>onValueChange(e.target.value)});
export const display=value=>value==null?'Not reported':String(value);
