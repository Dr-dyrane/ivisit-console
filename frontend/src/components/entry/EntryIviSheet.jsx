import React, {useState} from 'react';
import {MobileDetailSheet} from '../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../mobile/canon/WorkflowSheetNavigation';
import {DetailRailActions} from '../console/WorkspaceStage';
import {IviMark} from '../../features/copilot/components/IviMark';
import {IviPresence} from '../../features/copilot/components/IviPresence';
import {CopilotComposer} from '../../features/copilot/components/CopilotComposer';
import '../../features/copilot/components/iviBloomEntrance.css';

// Public entry is guidance-only. Reuse the actual Ivi sheet spine, bloom,
// composer and footer; never mount authenticated tools or conversation history.
export function EntryIviSheet({onClose, prompts = [], resolve, support = false}) {
  const [reply, setReply] = useState(null);
  const [voiceTurn,setVoiceTurn]=useState(0);
  const ask = question => {setVoiceTurn(previous=>previous+1);setReply(resolve(question,reply));};
  return <MobileDetailSheet isOpen onClose={onClose} title="Ivi" workflowActive focusedMaterial onWorkflowClose={onClose}
    workflow={<>
      <WorkflowSheetHeader title="Ivi" />
      <div data-copilot-mobile-body className="space-y-4 pb-5">
        {!reply ? <section aria-label="Ask Ivi" className="space-y-4">
          <div className="min-h-[min(42vh,320px)] flex flex-col items-center justify-center text-center space-y-5 px-4">
            <IviPresence size={64}/>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">How can I help?</h2>
            <div className="flex flex-wrap justify-center gap-2">{prompts.map(question=><button key={question} type="button" className="surface-card rounded-pill px-3 min-h-11 text-sm" onClick={()=>ask(question)}>{question}</button>)}</div>
          </div>
        </section> : <section aria-label="Ivi conversation" className="space-y-4">
          <div data-ivi-reply-mark className="flex items-center gap-2"><IviMark size={30}/></div>
          <div role="status" aria-live="polite" className="space-y-2 px-1">{reply.title&&<h3 className="text-sm font-semibold">{reply.title}</h3>}<p className="text-sm text-muted-foreground leading-relaxed">{reply.body}</p></div>
        </section>}
        {support && <a href="https://www.ivisit.ng/support" target="_blank" rel="noopener noreferrer" className="block min-h-11 text-center text-sm text-muted-foreground">Contact support</a>}
      </div>
      <DetailRailActions><CopilotComposer onAsk={ask} voiceReply={{key:voiceTurn,text:reply?[reply.title,reply.body].filter(Boolean).join('. '):null}}/></DetailRailActions>
    </>}/>;
}
