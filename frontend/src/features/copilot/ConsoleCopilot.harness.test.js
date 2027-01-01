import fs from 'fs';
import path from 'path';
import {
  COPILOT_ACTION_IDS,
  CopilotContractError,
  validateCopilotProposal,
  validateCopilotRequest,
} from './model/copilotContracts';
import { COPILOT_ACTION_REGISTRY, getCopilotAction } from './registry/copilotActionRegistry';
import { createLocalCopilotProposal } from './services/consoleCopilotProposalService';
import {
  createHealthNewsGuidanceRequest,
  createQuickSearchAskRequest,
  createSupportTicketGuidanceRequest,
} from './routeRequests';

const COPILOT_ROOT = path.resolve(__dirname);

const read = (relativePath) => fs.readFileSync(path.resolve(COPILOT_ROOT, relativePath), 'utf8');

const getProductionSources = (directory = COPILOT_ROOT) => fs.readdirSync(directory, { withFileTypes: true })
  .flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return getProductionSources(absolutePath);
    return /\.(?:js|jsx)$/.test(entry.name) && !/\.test\.(?:js|jsx)$/.test(entry.name)
      ? [absolutePath]
      : [];
  });

const dashboardRequest = () => ({
  actionId: COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN,
  context: { dashboard: { evidence: [{ label: 'Open requests', value: 2 }] } },
});

describe('Console Copilot independent harness', () => {
  it('uses the approved shared Ivi bloom and contextual record identities', () => {
    const rail = read('./variants/DesktopCopilotRail.jsx');
    const mobile = read('./variants/MobileCopilotSheet.jsx');
    const mark = read('./components/IviMark.jsx');
    const summary = read('./components/ProposalSummary.jsx');
    expect(rail).toContain('<IviHeader');
    expect(mobile).toContain('<IviHeader mobile');
    expect(mark).toContain('data-ivi-mark');
    expect(mark).toContain('<linearGradient');
    expect(mark).not.toMatch(/animate-|stroke=|Sparkles[^a-z]/);
    expect(summary).toContain('<IviMark size={36}');
    expect(summary).toContain('rounded-pill identity-orb ${ROW_IDENTITY_TONES[identity.tone]}');
    expect(summary).not.toContain('rounded-icon bg-primary/12');
  });


  it('keeps the action allowlist exact and rejects arbitrary table, RPC, and SQL input', () => {
    const expectedActionIds = [
      'map.statistics.explain',
      'map.record.explain',
      'analytics.statistics.explain',
      'wallet.statistics.explain',
      'wallet.record.explain',
      'insurance.statistics.explain',
      'insurance.record.explain',
      'subscribers.statistics.explain',
      'subscribers.record.explain',
      'support.statistics.explain',
      'health_news.statistics.explain',
      'dashboard.explain',
      'organization.explain_readiness',
      'emergency.explain_next_action',
      'support.explain_ticket',
      'search.ask_visible_results',
      'health_news.explain_entry',
      'hospital.explain_statistics',
      'pricing.explain_statistics',
      'pricing.explain_rule',
      'fleet.explain_statistics',
      'fleet.explain_readiness',
      'fleet.explain_unit',
      'visit.statistics.explain',
      'visit.record.explain',
      'staff.statistics.explain',
      'staff.record.explain',
      'approval.statistics.explain',
      'approval.record.explain',
      'users.statistics.explain',
      'users.record.explain',
    ];

    expect(Object.values(COPILOT_ACTION_IDS)).toEqual(expectedActionIds);
    expect(Object.keys(COPILOT_ACTION_REGISTRY)).toEqual(expectedActionIds);
    expectedActionIds.forEach((actionId) => {
      expect(getCopilotAction(actionId)).toEqual(expect.objectContaining({
        id: actionId,
        kind: 'explanation',
        mode: 'capability-ladder',
      }));
    });

    expect(() => validateCopilotRequest({
      actionId: 'invite.prepare',
      context: { invitation: { evidence: [] } },
    })).toThrow(CopilotContractError);
    expect(() => validateCopilotRequest({ ...dashboardRequest(), table: 'profiles' })).toThrow(CopilotContractError);
    expect(() => validateCopilotRequest({
      ...dashboardRequest(),
      context: { dashboard: { evidence: [], rpc: 'dispatch_emergency' } },
    })).toThrow(CopilotContractError);
    expect(() => validateCopilotRequest({
      ...dashboardRequest(),
      context: { dashboard: { evidence: [], sql: 'select * from profiles' } },
    })).toThrow(CopilotContractError);
  });

  it('models loading, failure, unavailable, and no-write lifecycle honestly', () => {
    const controller = read('./hooks/useConsoleCopilotController.js');
    const summary = read('./components/ProposalSummary.jsx');
    const unavailable = createLocalCopilotProposal({
      actionId: COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION,
      context: { emergency: { evidence: [] } },
    });

    expect(controller).toContain("phase: 'idle'");
    expect(controller).toContain("phase: 'preparing'");
    expect(controller).toContain("phase: 'ready'");
    expect(controller).toContain("phase: 'error'");
    expect(summary).toContain('aria-busy="true"');
    expect(summary).toContain('role="alert"');
    expect(unavailable).toMatchObject({ availability: 'unavailable', proposalOnly: true });
    expect(unavailable).not.toHaveProperty('execution');
    expect(unavailable).not.toHaveProperty('stale');
    expect(unavailable).not.toHaveProperty('reflected');

    // Invalid/unavailable authority is a visible controller error, rather than
    // a guessed fallback. P0 has no write, so stale/reflected states are rejected.
    expect(() => validateCopilotRequest({ actionId: 'emergency.dispatch', context: {} })).toThrow(CopilotContractError);
    expect(() => validateCopilotProposal({ ...unavailable, stale: true })).toThrow(CopilotContractError);
    expect(() => validateCopilotProposal({ ...unavailable, reflected: true })).toThrow(CopilotContractError);
  });

  it('keeps all feature sources free of Supabase, mutation, Edge, and raw-SQL ownership', () => {
    const forbidden = [
      /from\s+['"][^'"]*(?:supabase|@supabase\/supabase-js)[^'"]*['"]/i,
      /\bsupabase\s*\./i,
      /\.(?:from|rpc|insert|update|upsert|delete)\s*\(/,
      /\bfunctions\s*\.\s*invoke\s*\(/,
      /\b(?:select|insert|update|delete|alter|create|drop)\s+(?:\*|from|into|table)\b/i,
    ];

    getProductionSources().forEach((absolutePath) => {
      const relative = path.relative(COPILOT_ROOT, absolutePath);
      const raw = fs.readFileSync(absolutePath, 'utf8');
      // Allow only preview flags and the two exact session reads in Ivi's transport; no database ownership.
      const flags = {
        'ConsoleCopilotContext.jsx': /import\s*\{\s*demoPreviewEnabled\s*\}\s*from\s*['"]\.\.\/\.\.\/lib\/supabase['"];?/,
        'services/iviIntentService.js': /import\s*\{\s*localReviewEnabled,demoPreviewEnabled,supabase\s*\}\s*from\s*['"]\.\.\/\.\.\/\.\.\/lib\/supabase['"];?/,
      };
      const isIviTransport = relative === 'services/iviIntentService.js';
      if (isIviTransport) {
        expect(raw.match(/\bsupabase\.auth\.getSession\(\)/g) || []).toHaveLength(2);
        expect(raw).toContain('const {data,error}=await supabase.auth.getSession();const accessToken=data?.session?.access_token;');
        expect(raw).toContain('if(error||!accessToken||timeout.signal.aborted)return null;');
        expect(raw).toContain('guideToken=accessToken;');
        expect(raw).toContain('if(guideToken){');
        expect(raw).toContain('const current=await supabase.auth.getSession();');
        expect(raw).toContain('if(current.error||current.data?.session?.access_token!==guideToken)return null;');
        expect(raw.indexOf('const current=await supabase.auth.getSession();')).toBeGreaterThan(raw.indexOf('const {done,value}=await reader.read()'));
      }
      const source = (flags[relative] ? raw.replace(flags[relative], '') : raw).replace(isIviTransport ? /\bsupabase\.auth\.getSession\(\)/g : /$^/, 'getSession()').replace(/\bArray\.from\s*\(/g, 'ArrayFrom(');
      if (isIviTransport) {
        expect((source.match(/\bfetch\s*\(/g) || [])).toHaveLength(2);
        expect(source).toContain("fetch('http://127.0.0.1:4901/ivi-intent'");
        expect(source).toContain("new URL('/functions/v1/ivi-intent',process.env.REACT_APP_SUPABASE_URL)");
        expect(source).toContain("body:JSON.stringify(publicInput)");
        expect(source).toContain("redirect:'error'");
        expect(source).toContain("context==='guide'");
        expect(source).toContain("credentials:'omit'");
        expect(source).toContain("cache:'no-store'");
        expect(source).toContain("if(!iviLanguagePreview");
      } else {
        expect(source).not.toMatch(/\bfetch\s*\(/);
      }
      forbidden.forEach((pattern) => {
        expect({ file: path.relative(COPILOT_ROOT, absolutePath), pattern: pattern.toString(), matches: pattern.test(source) })
          .toEqual({ file: path.relative(COPILOT_ROOT, absolutePath), pattern: pattern.toString(), matches: false });
      });
    });
  });

  it('shares the approved compact sheet on phone and tablet, retaining desktop rail', () => {
    const orchestrator = read('./components/ConsoleCopilotOrchestrator.jsx');

    expect(orchestrator).toContain('const { isPhone, isTablet, isDesktop } = useBreakpoint();');
    expect(orchestrator).toContain('if (isPhone || isTablet) return <MobileCopilotSheet');
    expect(orchestrator).not.toContain('TabletCopilotOverlay');
    expect(orchestrator).toContain('if (isDesktop) return <DesktopCopilotRail');
    expect(orchestrator).not.toContain('isMobile');
  });

  it('mounts one approved provider, keeps desktop inside the existing Context Panel, and uses route-local triggers', () => {
    const appLayout = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../app/AppLayout.jsx'), 'utf8');
    const provider = read('./ConsoleCopilotContext.jsx');
    const contextPanelShell = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/navigation/ResponsiveSidebar.jsx'), 'utf8');
    const desktopRail = read('./variants/DesktopCopilotRail.jsx');

    expect((appLayout.match(/<ConsoleCopilotProvider>/g) || [])).toHaveLength(1);
    expect(appLayout).toContain('<ConsoleCopilotProvider>');
    expect(appLayout).toContain('</ConsoleCopilotProvider>');
    expect(provider).toContain('{!isDesktop && !inlineMapActive && <ConsoleCopilotOrchestrator controller={{...controller,close:requestClose}}');
    expect(contextPanelShell).toContain("import { useConsoleCopilot } from '../../features/copilot';");
    expect(contextPanelShell).toContain('const isCopilotPanel = copilot.isOpen && isDesktop;');
    expect(contextPanelShell).toContain("data-context-panel-mode={isCopilotPanel ? 'copilot' : 'route'}");
    expect(contextPanelShell).toContain('<DesktopCopilotRail');
    expect(desktopRail).not.toContain('<aside');
    expect(desktopRail).not.toMatch(/className=.*\bfixed\b/);

    [
      '../../components/tablet/TabletToday.jsx',
      '../../components/mobile/requests/MobileEmergencyDetailSheet.jsx',
      '../../components/pages/organizations/OrganizationFacts.jsx',
      '../../components/pages/organizations/OrganizationStatisticsSheet.jsx',
    ].forEach((relativePath) => {
      const source = fs.readFileSync(path.resolve(COPILOT_ROOT, relativePath), 'utf8');
      expect(source).toContain('<CopilotActionButton');
      expect(source).toContain('request={copilotRequest}');
    });

    const requestRail = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/pages/requests/RequestDetailRail.jsx'), 'utf8');
    expect(requestRail).toContain('<MobileEmergencyDetailSheet');
    expect(requestRail).toContain('embedded');

    const mobileHeader=fs.readFileSync(path.resolve(COPILOT_ROOT,'../../components/navigation/SmartHeader.jsx'),'utf8');
    const quickPanel=fs.readFileSync(path.resolve(COPILOT_ROOT,'../../components/navigation/MobileNavMenu.jsx'),'utf8');
    expect(mobileHeader).toContain('useRouteIvi={compactStack}');
    expect(mobileHeader).not.toContain('aria-label="Ask Ivi"');
    expect(quickPanel).toContain('useRouteIvi ? copilot.routeIviAvailable : copilot.guideAvailable');
    expect(quickPanel).toContain('if(useRouteIvi) copilot.openRouteIvi();else copilot.openGuide();');
    expect(fs.readFileSync(path.resolve(COPILOT_ROOT,'../../components/pages/today/TodayDesktopView.jsx'),'utf8')).not.toContain('<CopilotActionButton');
    expect(provider).toContain("window.dispatchEvent(new CustomEvent('requestTodayRouteContext'))");
    expect(fs.readFileSync(path.resolve(COPILOT_ROOT,'../../components/mobile/MobileToday.jsx'),'utf8')).not.toContain('<CopilotActionButton');
    const mobileEmergency = fs.readFileSync(
      path.resolve(COPILOT_ROOT, '../../components/mobile/requests/MobileEmergencyDetailSheet.jsx'),
      'utf8',
    );
    expect(mobileEmergency).not.toContain('onBeforeOpen={() => setActiveRequestId(null)}');
    const mobileEmergencyPage = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/mobile/MobileEmergency.jsx'), 'utf8');
    expect(mobileEmergencyPage).toContain('<MobileEmergencyDetailSheet');
    const mobileOrganization = fs.readFileSync(
      path.resolve(COPILOT_ROOT, '../../components/mobile/organizations/MobileOrganizationDetailSheet.jsx'),
      'utf8',
    );
    expect(mobileOrganization).toContain('onBeforeCopilot={onClose}');
    expect(mobileOrganization).toContain('<OrganizationOverview');
  });

  it('uses the AI mark, concise product copy, and complete interaction contrast states', () => {
    const actionButton = read('./components/CopilotActionButton.jsx');
    const summary = read('./components/ProposalSummary.jsx');
    const proposalService = read('./services/consoleCopilotProposalService.js');
    const desktopRail = read('./variants/DesktopCopilotRail.jsx');
    const mobileSheet = read('./variants/MobileCopilotSheet.jsx');

    expect(actionButton).toContain('<IviMark');
    expect(desktopRail).toContain('<IviHeader');
    expect(actionButton).not.toContain('MessageSquareText');
    expect(actionButton).toContain('hover:text-foreground');
    expect(actionButton).toContain('focus-visible:text-foreground');
    expect(actionButton).toContain('active:bg-foreground/15');
    expect(actionButton).toContain('disabled={!available || !request || isPreparing}');
    expect(summary).toContain('onRetry');
    expect(summary).toContain('Try again');
    expect(desktopRail).not.toContain('Quick insights');
    expect(mobileSheet).toContain('<MobileDetailSheet');
    expect(mobileSheet).toContain('workflowActive focusedMaterial');
    expect(mobileSheet).toContain('<WorkflowSheetHeader title={title}');
    expect(mobileSheet).toContain('onBack={back}');
    expect(mobileSheet).toContain('data-copilot-guidance');
    expect(mobileSheet).toContain('suggested={groupIndex===0&&index===0');
    expect(mobileSheet).toContain('<ProposalSummary mobile');
    expect(summary).not.toContain('{proposal.guardrail}');
    expect(proposalService).not.toMatch(/This response explains only|evidence passed from the current screen/i);
  });

  it('keeps Ivi in the authorized dock and stack Quick Panel without a duplicate route, FAB or context shell', () => {
    [
      '../../app/AppRoutes.jsx',
      '../../config/mobileRouteActions.js',
      '../../components/navigation/ContextAwareFAB.jsx',
      '../../components/navigation/ContextPanel.jsx',
    ].forEach((relativePath) => {
      const source = read(relativePath);
      expect(source).not.toMatch(/copilot|IviMark|openRouteIvi/i);
    });
    const navigation=read('../../config/mobileNavigation.js');
    const dock=read('../../components/navigation/PhoneDock.jsx');
    const bottomBar=read('../../components/navigation/DynamicBottomBar.jsx');
    const header=read('../../components/navigation/SmartHeader.jsx');
    expect(navigation).toContain("action:'ivi'");
    expect(dock).toContain("item.action==='ivi'");
    expect(dock).toContain('onClick={onAskIvi}');
    expect(dock).toContain('disabled={iviUnavailable}');
    expect(bottomBar).toContain('onAskIvi={openIvi}');
    expect(bottomBar).toContain('copilot.openRouteIvi()');
    expect(bottomBar).toContain('iviUnavailable={!copilot.routeIviAvailable}');
    expect(header).toContain('iviUnavailable={!copilot.routeIviAvailable}');
    expect(read('../../components/navigation/MobileNavMenu.jsx')).toContain('useRouteIvi ? copilot.routeIviAvailable : copilot.guideAvailable');
  });


  it('keeps Support, visible Search, and Health News guidance evidence-only with no send, publish, or navigation command', () => {
    const requests = [
      createSupportTicketGuidanceRequest({
        ticket: {
          subject: 'Coverage help',
          message: 'I need help updating coverage.',
          status: 'open',
          priority: 'normal',
          category: 'billing',
        },
        faqs: [{ question: 'How do I add coverage?', category: 'Billing' }],
      }),
      createQuickSearchAskRequest({
        query: 'ambulance',
        resultGroups: [{ category: 'Requests', items: [{ id: 'req-1', title: 'REQ-1' }] }],
      }),
      createHealthNewsGuidanceRequest({
        article: {
          id: 'news-1',
          title: 'Heat safety',
          category: 'Wellness',
          published: true,
          source: 'Public Health',
          source_url_valid: false,
        },
      }),
    ];

    requests.forEach((request) => {
      const proposal = createLocalCopilotProposal(request);
      expect(proposal).toMatchObject({
        proposalOnly: true,
        kind: 'explanation',
        suggestedActions: [],
      });
      expect(proposal).not.toHaveProperty('execution');
      expect(proposal.evidence).toEqual(expect.arrayContaining([
        expect.objectContaining({ label: 'Suggested next step' }),
      ]));
    });

    const supportProposal = createLocalCopilotProposal(requests[0]);
    expect(JSON.stringify(requests[0])).not.toContain('Coverage help');
    expect(JSON.stringify(requests[0])).not.toContain('I need help updating coverage.');
    const draft = supportProposal.evidence.find((item) => item.label === 'Local reply draft');
    expect(draft).toEqual(expect.objectContaining({
      copyText: expect.stringMatching(/thank you/i),
      description: expect.stringMatching(/not sent or saved/i),
    }));

    expect(() => validateCopilotRequest({
      ...requests[0],
      context: {
        supportTicket: {
          ...requests[0].context.supportTicket,
          suggestedActions: [{
            id: 'unsafe.navigate',
            label: 'Open hidden route',
            availability: 'available',
            stages: ['prepare', 'confirm', 'execute'],
            requiresConfirmation: true,
            command: { id: 'workflow.open_requests' },
          }],
        },
      },
    })).toThrow(CopilotContractError);
  });

  it('takes evidence only from the mounted Support, visible Search, and News projections', () => {
    const supportRail = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/pages/support/SupportDetailRail.jsx'), 'utf8');
    const quickSearch = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/navigation/QuickSearch.jsx'), 'utf8');
    const healthNewsRail = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/pages/health-news/HealthNewsDetailRail.jsx'), 'utf8');
    const proposalService = read('./services/consoleCopilotProposalService.js');

    const supportOverview = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/pages/support/SupportRequestOverview.jsx'), 'utf8');
    expect(supportRail).toContain('<SupportRequestOverview');
    expect(supportRail).toContain('record={ticket}');
    expect(supportRail).toContain('faqs={faqs}');
    expect(supportOverview).toContain('createSupportTicketGuidanceRequest({ticket:record,faqs})');
    expect(quickSearch).toContain('resultGroups: visibleResults');
    expect(quickSearch).toContain('onBeforeOpen={onClose}');
    const healthNewsWorkflow = fs.readFileSync(path.resolve(COPILOT_ROOT, '../../components/modals/HealthNewsModal.jsx'), 'utf8');
    expect(healthNewsRail).toContain('<HealthNewsRecordWorkflow key={news.id} news={news} relatedEntries={relatedEntries}');
    expect(healthNewsWorkflow).toContain('createHealthNewsGuidanceRequest({article:news,relatedEntries})');
    expect(proposalService).toContain('This guidance only reflects the results currently visible in search.');
    expect(proposalService).toContain('does not create, edit, publish, or validate editorial content.');
  });
});
