import React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import {GroundedGuidePanel} from './GroundedGuidePanel';
import {getGuideTopics} from '../groundedGuide';

test('guide reveals one step at a time and opens only on explicit action',async()=>{
  const onOpenWorkflow=jest.fn().mockResolvedValue({ok:true});
  render(<GroundedGuidePanel topics={getGuideTopics({id:'actor',role:'org_admin'},()=>true,true)} pathname="/hospitals" onOpenWorkflow={onOpenWorkflow}/>);
  fireEvent.change(screen.getByLabelText('Ask a question'),{target:{value:'add a hospital'}});
  fireEvent.click(screen.getByRole('button',{name:'Find guidance'}));
  expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
  expect(screen.queryByText('Identify the hospital')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Continue'}));
  expect(screen.getByText('Identify the hospital')).toBeInTheDocument();
  expect(onOpenWorkflow).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Open facilities'}));
  expect(onOpenWorkflow).toHaveBeenCalledWith('add-hospital');
});
