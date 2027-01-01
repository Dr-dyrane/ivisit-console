import {getCurrentUser} from '../../services/authService';
import {canLaunchDoctorCreate} from './iviDoctorCreateIntent';
import {readinessReply} from './iviReadiness';
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLayout } from '../../contexts/LayoutContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { ConsoleCopilotOrchestrator } from './components/ConsoleCopilotOrchestrator';
import { useConsoleCopilotController } from './hooks/useConsoleCopilotController';
import {checkRouteAccess} from '../../config/routes';
import { canReachRoute } from '../../config/mobileRouteActions';
import { canOpenFinalDomainRequest } from './finalDomainRequests';
import { getGuideTopics } from './groundedGuide';
import { canPreviewHospitalCreate } from '../../components/pages/hospitals/hospitalCreateModel';
import { canLiveHospitalCreate, liveHospitalCreateEnabled } from '../../components/pages/hospitals/hospitalCreateLiveService';
import { demoPreviewEnabled } from '../../lib/supabase';
import {isValidUUID} from '../../lib/utils';
import {bindIviTools} from './registry/iviToolRegistry';
import {canOfferIviDispatch} from '../../services/emergencyResponseService';
import {useReviewConversation} from './hooks/useReviewConversation';
import { getCopilotCommand } from './registry/copilotCommandRegistry';
import { canScopeOrganization } from '../../app/organizationScopePolicy';
import { executeCopilotCommand } from './services/consoleCopilotExecutionService';
import {iviSessionScope,createIviMemory,rememberIviThread,forgetIviThreads,setIviMemoryEnabled} from './iviSessionMemory';

const UNAVAILABLE_COPILOT = Object.freeze({
  available: false,
  guideAvailable: false,
  routeIviAvailable:false, openRouteIvi:()=>null,
  phase: 'idle',
  isOpen: false,
  isPreparing: false,
  proposal: null,
  error: null,
  pendingAction: null,
  isExecuting: false,
  executionError: null,
  retryCopilot: () => null,
  openCopilot: async () => null,
  closeCopilot: () => {},
  prepareCopilotAction: () => {},
  cancelCopilotAction: () => {},
  confirmCopilotAction: async () => null,
});

const ConsoleCopilotContext = createContext(UNAVAILABLE_COPILOT);

export const ConsoleCopilotProvider = ({children})=>{
  const principalKey=iviSessionScope(useAuth());
  return <ScopedConsoleCopilotProvider key={principalKey} principalKey={principalKey}>{children}</ScopedConsoleCopilotProvider>;
};

const ScopedConsoleCopilotProvider = ({ children, principalKey }) => {
  const navigate = useNavigate();
  const {profile,orgId,can}=useAuth();
  const latestPrincipal=useRef(principalKey);latestPrincipal.current=principalKey;
  const runCommand = useCallback(async (command, metadata) => {
    if(latestPrincipal.current!==principalKey)throw new Error('Your workspace changed. Open the workflow again.');
    if (metadata?.actionId==='emergency.map' && command?.requestId && !canReachRoute(profile,'/map',can)) {
      throw new Error('Live Map is unavailable for your current role.');
    }
    if(command?.id==='workflow.open_doctor_create'){
      const current=await getCurrentUser({force:true,quiet:true});
      if(latestPrincipal.current!==principalKey||!canReachRoute(profile,'/doctors',can)||!canLaunchDoctorCreate(profile,current))throw new Error('Doctor creation is unavailable in your current workspace.');
    }
    if(command?.organizationId){
      const destination=getCopilotCommand(command.id)?.destination?.split('?')[0];
      if(!canScopeOrganization(profile,command.organizationId)||!destination||!canReachRoute(profile,destination,can))throw new Error('Organization workflow is unavailable in your current workspace.');
    }
    const receipt = await executeCopilotCommand(command, {
      ...metadata,
      actor:profile,
      navigate,
    });
    return receipt;
  }, [navigate,profile,can,principalKey]);
  const controller = useConsoleCopilotController({ executeCommand: runCommand });
  const {
    close,
    error,
    isOpen,
    isPreparing,
    isExecuting,
    open,
    phase,
    proposal,
    pendingAction,
    executionError,
    selectAction,
    cancelAction,
    confirmAction,
    retry,
  } = controller;
  const { isDesktop } = useBreakpoint();
  const { isContextPanelOpen, closeContextPanel } = useLayout();
  const location = useLocation();
  const [pageIviContext,setPageIviContext]=useState(null);
  const [inlineMapGuide,setInlineMapGuide]=useState(null);
  const inlineMapActive=inlineMapGuide===principalKey&&location.pathname==='/map'&&phase==='guide'&&isOpen;
  const registerPageContext=useCallback((owner,request)=>{setPageIviContext({owner,scope:principalKey,path:location.pathname,request});return ()=>setPageIviContext(current=>current?.owner===owner?null:current);},[principalKey,location.pathname]);
  const [todayRouteContext,setTodayRouteContext]=useState(null);
  const todayRequest=todayRouteContext?.scope===principalKey?todayRouteContext.request:null;
  useEffect(()=>{
    if(location.pathname!=='/'){setTodayRouteContext(null);return;}
    const receive=event=>setTodayRouteContext({scope:principalKey,request:event.detail?.copilotRequest||null});
    window.addEventListener('todayRouteContextUpdated',receive);
    window.dispatchEvent(new CustomEvent('requestTodayRouteContext'));
    return ()=>{window.removeEventListener('todayRouteContextUpdated',receive);setTodayRouteContext(null);};
  },[location.pathname,principalKey]);

  const canCreateHospital=canPreviewHospitalCreate(demoPreviewEnabled,profile)||(!demoPreviewEnabled&&canLiveHospitalCreate(liveHospitalCreateEnabled,profile));
  const guideTopics = useMemo(()=>getGuideTopics(profile,(p,path)=>checkRouteAccess(path.split('?')[0],p,can),canCreateHospital),[profile,can,canCreateHospital]);
  const readTools=useMemo(()=>bindIviTools(guideTopics,{dispatch:canOfferIviDispatch(profile)}),[guideTopics,profile]);
  const {openGuide:openGuideMode}=controller;
  const [guideDraftActive,setGuideDraftActive]=useState(false);
  const [archive,setArchive]=useState(()=>createIviMemory(principalKey));
  const liveScope=useRef(principalKey);liveScope.current=principalKey;
  useLayoutEffect(()=>{liveScope.current=latestPrincipal.current=principalKey;return ()=>{liveScope.current=latestPrincipal.current=null;};},[principalKey]);
  const sessionThreads=archive.scope===principalKey?archive.threads:[];
  const [discardRequested,setDiscardRequested]=useState(null);
  const [restoredThread,setRestoredThread]=useState(null);
  const restored=restoredThread?.scope===principalKey?restoredThread:null;
  const currentArchiveId=restored?.id??controller.sessionId;
  const deleteSessionThread=useCallback(id=>setArchive(previous=>forgetIviThreads(previous,principalKey,[id])),[principalKey]);
  const clearSessionHistory=useCallback(()=>setArchive(previous=>forgetIviThreads(previous,principalKey,[...previous.threads.map(item=>item.id),currentArchiveId])),[principalKey,currentArchiveId]);
  // Opt-out preserves already saved guides and the current draft, but stops
  // recording the current and subsequent conversations until re-enabled.
  const setMemoryEnabled=useCallback(enabled=>setArchive(previous=>setIviMemoryEnabled(previous,principalKey,enabled,currentArchiveId)),[principalKey,currentArchiveId]);
  const saveThread=useCallback((id,snapshot)=>{
    if(liveScope.current!==principalKey)return;
    setArchive(previous=>rememberIviThread(previous,principalKey,id,snapshot));
  },[principalKey]);
  const reviewReturn=useRef(null);
  const canNavigateReview=useCallback(path=>canReachRoute(profile,path,can),[profile,can]);
  const navigateReviewRecord=useCallback(id=>{
    if(!isValidUUID(id)||!canNavigateReview('/emergencies'))return;
    reviewReturn.current={scope:principalKey,from:location.pathname,detail:'/emergencies?id='+encodeURIComponent(id)};
    navigate(reviewReturn.current.detail);
  },[principalKey,location.pathname,navigate,canNavigateReview]);
  const openReviewMap=useCallback(action=>{
    if(liveScope.current!==principalKey||!canNavigateReview('/emergencies')||!canNavigateReview('/map')){
      return Promise.reject(new Error('Live Map is unavailable.'));
    }
    return runCommand(action.command,{actionId:action.id});
  },[canNavigateReview,principalKey,runCommand]);
  const reviewChat=useReviewConversation({tools:readTools,principalKey,profile,orgId,canNavigate:canNavigateReview,navigateRecord:navigateReviewRecord,navigateQueue:navigate,openRecordMap:openReviewMap,onGuideIntent:openGuideMode});
  const openGuide=useCallback((question='')=>{
    if(!guideTopics.length)return;
    closeContextPanel();
    setRestoredThread(null);
    const q=typeof question==='string'?question.slice(0,160):'';
    reviewChat.clear();reviewReturn.current=null;
    if(q&&reviewChat.start(proposal,q)){openGuideMode('');return;}
    openGuideMode(q);
  },[guideTopics.length,closeContextPanel,openGuideMode,proposal,reviewChat]);
  const abandonMapGuide=useCallback(()=>{setInlineMapGuide(null);setDiscardRequested(null);reviewChat.clear();close();},[close,reviewChat.clear]);
  useEffect(()=>{if(!isOpen)setInlineMapGuide(null);},[isOpen]);
  const openMapGuide=useCallback(question=>{
    if(location.pathname!=='/map'||!guideTopics.length||isExecuting||guideBusyRef.current)return false;
    setInlineMapGuide(principalKey);openGuide(question);return true;
  },[location.pathname,principalKey,guideTopics.length,isExecuting,openGuide]);
  const openGuideWorkflow=useCallback(async topicId=>{
    if(phase!=='guide')return null;
    const command=readTools.command(topicId);
    if(!command)return null;
    const receipt=await runCommand(command.command,{actionId:command.actionId});
    close();
    return receipt;
  },[phase,readTools,runCommand,close]);
  const [guideBusy,setGuideBusy]=useState(false);
  const guideBusyRef=useRef(false);guideBusyRef.current=guideBusy;
  const restoreThread=useCallback(id=>{
    const thread=sessionThreads.find(item=>item.id===id);
    if(!thread||guideBusy||isExecuting||pendingAction||!guideTopics.length)return false;
    reviewChat.clear();reviewReturn.current=null;setRestoredThread({scope:principalKey,...thread});closeContextPanel();openGuideMode('');return true;
  },[sessionThreads,guideBusy,isExecuting,pendingAction,guideTopics.length,principalKey,closeContextPanel,openGuideMode,reviewChat]);
  const resumeGuideChat=useCallback(id=>{
    if(guideBusy||isExecuting||pendingAction)return;
    if(guideDraftActive)setDiscardRequested({resume:id});else restoreThread(id);
  },[guideBusy,isExecuting,pendingAction,guideDraftActive,restoreThread]);
  const newGuideChat=useCallback(()=>{if(guideBusy||isExecuting)return;if(guideDraftActive)setDiscardRequested('new');else openGuide();},[guideBusy,isExecuting,guideDraftActive,openGuide]);
  const requestClose=useCallback(()=>{if(reviewReturn.current){close();return;}if(guideBusy||isExecuting)return;if(guideDraftActive)setDiscardRequested('close');else {reviewChat.clear();reviewReturn.current=null;close();}},[guideBusy,isExecuting,guideDraftActive,close,reviewChat]);
  const cancelDiscard=useCallback(()=>setDiscardRequested(null),[]);
  const confirmDiscard=useCallback(()=>{
    if(guideBusy||isExecuting)return;
    const action=discardRequested;setDiscardRequested(null);
    if(action==='new')openGuide();else if(action==='close')close();else if(action?.resume!==undefined)restoreThread(action.resume);
  },[guideBusy,isExecuting,discardRequested,openGuide,close,restoreThread]);
  const onOpenExistingHospital=useCallback(hospital=>{if(phase!=='guide'||!canCreateHospital||!guideTopics.some(t=>t.id==='add-hospital')||hospital?.action!=='existing'||!isValidUUID(hospital.id))return;close();navigate('/hospitals?id='+encodeURIComponent(hospital.id));},[phase,canCreateHospital,guideTopics,close,navigate]);
  const openCopilot = useCallback((request) => {
    if (!canOpenFinalDomainRequest({request,pathname:location.pathname,profile,canReach:(p,path)=>canReachRoute(p,path,can)})) return null;
    closeContextPanel();
    reviewChat.clear();reviewReturn.current=null;setRestoredThread(null);return open(request);
  }, [closeContextPanel, open, location.pathname, profile, can,reviewChat]);

  const currentPageRequest=pageIviContext?.scope===principalKey&&pageIviContext?.path===location.pathname?pageIviContext.request:null;
  const openRouteIvi=useCallback(()=>{if(currentPageRequest&&canOpenFinalDomainRequest({request:currentPageRequest,pathname:location.pathname,profile,canReach:(p,path)=>canReachRoute(p,path,can)}))return openCopilot(currentPageRequest);return openGuide();},[currentPageRequest,location.pathname,profile,can,openCopilot,openGuide]);
  const routeIviAvailable=guideTopics.length>0||Boolean(currentPageRequest&&canOpenFinalDomainRequest({request:currentPageRequest,pathname:location.pathname,profile,canReach:(p,path)=>canReachRoute(p,path,can)}));
  const resumeRecentGuide=useCallback(()=>{const recent=sessionThreads.find(thread=>thread.id!==(restored?.id??controller.sessionId)&&guideTopics.some(topic=>topic.id===thread.snapshot.guideState?.topicId));if(!recent)return false;resumeGuideChat(recent.id);return true;},[sessionThreads,restored,controller.sessionId,guideTopics,resumeGuideChat]);
  const reviewToday=useCallback(()=>{if(location.pathname==='/'&&todayRequest)openCopilot(todayRequest);},[location.pathname,todayRequest,openCopilot]);
  const onReviewAsk=useCallback(question=>{
    if(reviewChat.ask(question))return;
    // A new lesson gets its own thread. Leave the saved review available for Check now.
    if(readinessReply(question))setRestoredThread(null);
    reviewChat.clear();
    openGuideMode(question);
  },[reviewChat,openGuideMode]);
  const guide=useMemo(()=>({review:reviewChat.review,onFactualAsk:q=>reviewChat.start(null,q),onReviewAsk,onReviewChoose:reviewChat.choose,onReviewOpen:reviewChat.open,onReviewStop:reviewChat.stop,onReviewHandoff:reviewChat.handoff,sessionId:controller.sessionId,archiveId:restored?.id,restoredSnapshot:restored?.snapshot,onResumeRecent:resumeRecentGuide,onReviewToday:location.pathname==='/'&&todayRequest?reviewToday:undefined,onSnapshot:saveThread,onDraftStateChange:setGuideDraftActive,draftActive:guideDraftActive,initialQuestion:controller.initialQuestion,initialTopic:controller.initialTopic,contextReply:readinessReply(controller.initialQuestion)?null:controller.contextReply,topics:guideTopics,pathname:location.pathname,onOpenWorkflow:openGuideWorkflow,profile,onBusy:setGuideBusy,busy:guideBusy,onOpenExistingHospital,canCreateHospital}),[reviewChat,onReviewAsk,controller.sessionId,restored,resumeRecentGuide,todayRequest,reviewToday,saveThread,guideDraftActive,controller.initialQuestion,controller.initialTopic,controller.contextReply,guideTopics,location.pathname,openGuideWorkflow,profile,guideBusy,onOpenExistingHospital,canCreateHospital]);

  useEffect(() => {
    if (isContextPanelOpen && isOpen) close();
  }, [close, isContextPanelOpen, isOpen]);

  useEffect(() => {
    setDiscardRequested(null);setRestoredThread(null);setInlineMapGuide(null);
    const returning=reviewReturn.current;
    if(returning?.scope===principalKey){
      if(location.pathname+location.search===returning.detail){close();return;}
      if(location.pathname===returning.from){reviewReturn.current=null;openGuideMode('');return;}
    }
    reviewReturn.current=null;reviewChat.clear();close();
  }, [close, openGuideMode, reviewChat.clear, location.hash, location.pathname, location.search, principalKey]);

  const value = useMemo(() => ({
    available: true,
    guideAvailable: guideTopics.length>0, routeIviAvailable, openRouteIvi, registerPageContext, sessionThreads, memoryEnabled:archive.enabled, setMemoryEnabled, clearSessionHistory, deleteSessionThread, resumeGuideChat, discardRequested, cancelDiscard, confirmDiscard,
    guide, inlineMapActive, openMapGuide, abandonMapGuide,
    openGuide,
    newGuideChat,
    phase,
    isOpen,
    isPreparing,
    proposal,
    error,
    pendingAction,
    isExecuting,
    executionError,
    retryCopilot: retry,
    openCopilot,
    closeCopilot: requestClose,
    prepareCopilotAction: selectAction,
    cancelCopilotAction: cancelAction,
    confirmCopilotAction: confirmAction,
  }), [
    guideTopics.length, routeIviAvailable, openRouteIvi, registerPageContext, sessionThreads, archive.enabled, setMemoryEnabled, clearSessionHistory, deleteSessionThread, resumeGuideChat, discardRequested, cancelDiscard, confirmDiscard, requestClose,
    guide, inlineMapActive, openMapGuide, abandonMapGuide,
    openGuide,
    newGuideChat,
    cancelAction,
    close,
    confirmAction,
    error,
    executionError,
    isExecuting,
    isOpen,
    isPreparing,
    openCopilot,
    pendingAction,
    phase,
    selectAction,
    proposal,
    retry,
  ]);

  return (
    <ConsoleCopilotContext.Provider value={value}>
      {children}
      {!isDesktop && !inlineMapActive && <ConsoleCopilotOrchestrator controller={{...controller,close:requestClose}} guide={phase==="guide"?guide:null} onAsk={guideTopics.length>0?openGuide:undefined} onNewChat={guideTopics.length>0?newGuideChat:undefined} />}
    </ConsoleCopilotContext.Provider>
  );
};

export const useConsoleCopilot = () => {
  return useContext(ConsoleCopilotContext);
};

// Only route owners register their real, current, already scoped context.
// The provider erases it on path/principal change; no transcript storage.
export function useRouteIviContext(request){
  const {registerPageContext}=useConsoleCopilot();
  const owner=useRef(Symbol('ivi-route-context'));
  const serialized=request?JSON.stringify(request):null;
  useEffect(()=>serialized&&registerPageContext?registerPageContext(owner.current,JSON.parse(serialized)):undefined,[registerPageContext,serialized]);
}