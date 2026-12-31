import React from 'react';
import { FinanceAction as Action } from './FinanceAction';
import { GroupPanel, MetricRow } from '../mobile/canon/GroupedList';
import {
  BarChart3,
  CheckCircle,
  ChevronDown,
  Filter,
  Headphones,
  MessageSquare,
  Plus
} from 'lucide-react';

const toCount = (value, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const titleCase = (value) => String(value || '')
  .replace(/_/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

const statusTone = {
  open: {
    label: 'Open',
    iconClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
    chipClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
  },
  in_progress: {
    label: 'Active',
    iconClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
    chipClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
  },
  resolved: {
    label: 'Resolved',
    iconClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
    chipClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
  },
  closed: {
    label: 'Closed',
    iconClass: 'bg-muted/40 text-muted-foreground',
    chipClass: 'bg-muted/40 text-muted-foreground',
  },
};

const getStatusTone = (status) => statusTone[status] || {...statusTone.closed,label: status ? titleCase(status) : 'Unknown'};

const getTicketTitle = (ticket) => (
  ticket?.subject ||
  ticket?.title ||
  (ticket?.id ? `Request ${String(ticket.id).slice(0, 4)}` : 'Support request')
);

const getTicketMeta = (ticket) => {
  const priority = titleCase(ticket?.priority || 'normal');
  const category = titleCase(ticket?.category || 'general');
  return `${priority} priority - ${category}`;
};

export const SupportTicketsPanel = ({ supportContext }) => {
  const context = supportContext || {};
  const stats = context.stats || {};
  const recent = Array.isArray(context.recent) ? context.recent : [];
  const total = toCount(stats.total ?? context.count, recent.length);
  const active = toCount(stats.active ?? stats.inProgress ?? stats.in_progress, 0);
  const resolved = toCount(stats.resolved, 0);
  const loading = Boolean(context.loading) || !supportContext;
  // Fail-CLOSED default (consistent with EmergencyPanel/WalletPanel): before the page's
  // route-context event fires, context = {} and the create control stays DISABLED until the
  // page proves authority (SupportTicketsPage publishes canCreate). Never fail-open.
  const canCreate = context.canCreate === true;
  const canViewStats = context.canManage === true;
  // ADOPT-61: route-owned FAQ reference tile. The route controller fetches the
  // previously dormant support_faqs read; this panel only renders what arrives
  // in the published context -- no second fetch path and no FAQ authoring.
  const faqTile = context.faqs || null;
  const [panelNotice, setPanelNotice] = React.useState('Support actions ready.');
  const [openFaqId, setOpenFaqId] = React.useState(null);

  const handleCreateTicket = () => {
    if (!canCreate) {
      setPanelNotice('New tickets are unavailable for this role.');
      return;
    }

    setPanelNotice('Opening support form.');
    window.dispatchEvent(new CustomEvent('openSupportTicketModal'));
  };

  const handleOpenFilters = () => {
    setPanelNotice('Opening filters.');
    window.dispatchEvent(new CustomEvent('openFilters'));
  };

  const handleOpenAnalytics = () => {
    if (!canViewStats) {
      setPanelNotice('Support statistics are unavailable for this role.');
      return;
    }

    setPanelNotice('Opening support statistics.');
    window.dispatchEvent(new CustomEvent('openAnalyticsModal'));
  };

  return (
    <div className="space-y-5 px-1">
      <GroupPanel label="Panel actions" frosted={false} surface="canvas">
        <Action icon={Plus} label="New ticket" tone="success" unavailable={!canCreate} reason={!canCreate ? 'New tickets are unavailable for this role.' : undefined} onClick={handleCreateTicket} />
        <Action icon={Filter} label="Filters" unavailable={!supportContext} onClick={handleOpenFilters} />
        <Action icon={BarChart3} label="Stats" unavailable={!canViewStats} reason={!canViewStats ? 'Support statistics are unavailable for this role.' : undefined} onClick={handleOpenAnalytics} />
      </GroupPanel>
      {panelNotice !== 'Support actions ready.' && <p className="px-1 text-xs text-muted-foreground" role="status" aria-live="polite">{panelNotice}</p>}
      <GroupPanel label="Support overview" frosted={false} family="metric">
        <MetricRow icon={Headphones} tone="primary" label="Current route scope" value={loading ? 'Loading' : total} />
        <MetricRow icon={MessageSquare} tone="active" label="Active" value={loading ? 'Loading' : active}/>
        <MetricRow icon={CheckCircle} tone="success" label="Resolved" value={loading ? 'Loading' : resolved}/>
      </GroupPanel>

      <section className="space-y-2" aria-label="Current list">
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Current list
        </p>

        <div className="space-y-2">
          {recent.map((ticket, index) => {
            const tone = getStatusTone(ticket?.status);

            return (
              <div
                key={ticket?.id || index}
                className="group rounded-inner bg-background/46 p-3 shadow-[0_4px_12px_rgb(0_0_0/0.07)] transition-[background,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:bg-muted/36"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon transition-transform duration-200 group-hover:scale-105 ${tone.iconClass}`}>
                      <Headphones className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block max-w-[150px] truncate text-sm font-semibold text-foreground">
                        {getTicketTitle(ticket)}
                      </span>
                      <span className="mt-0.5 block truncate text-xs font-medium text-muted-foreground">
                        {getTicketMeta(ticket)}
                      </span>
                    </span>
                  </div>
                  <span className={`shrink-0 rounded-pill px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${tone.chipClass}`}>
                    {tone.label}
                  </span>
                </div>
              </div>
            );
          })}

          {!loading && recent.length === 0 && (
            <div className="rounded-inner bg-muted/24 px-4 py-5 text-center text-xs font-medium text-muted-foreground">
              No support requests in the current view.
            </div>
          )}

          {loading && recent.length === 0 && (
            <div className="rounded-inner bg-muted/24 px-4 py-5 text-center text-xs font-medium text-muted-foreground">
              Loading support.
            </div>
          )}
        </div>
      </section>

      <section className="space-y-2" aria-label="FAQ reference">
        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          FAQ reference
        </p>

        {(!faqTile || faqTile.loading) ? (
          <div className="h-12 animate-pulse rounded-inner bg-muted/24" />
        ) : faqTile.errorMessage ? (
          <div className="rounded-inner bg-muted/24 px-4 py-5 text-center text-xs font-medium text-muted-foreground">
            {faqTile.errorMessage}
          </div>
        ) : faqTile.count === 0 ? (
          <div className="rounded-inner bg-muted/24 px-4 py-5 text-center text-xs font-medium text-muted-foreground">
            No FAQs published yet.
          </div>
        ) : (
          <div className="space-y-2">
            {faqTile.faqs.map((faq) => {
              const expanded = openFaqId === faq.id;

              return (
                <div
                  key={faq.id}
                  className="rounded-inner bg-background/46 shadow-[0_4px_12px_rgb(0_0_0/0.07)] transition-[background,box-shadow] duration-200 hover:bg-muted/36"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(expanded ? null : faq.id)}
                    aria-expanded={expanded}
                    className="flex w-full items-start justify-between gap-2 p-3 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">
                        {faq.question}
                      </span>
                      {faq.category && (
                        <span className="mt-1 inline-flex rounded-pill bg-muted/40 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                          {faq.category}
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      className={`mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <p className="whitespace-pre-wrap px-3 pb-3 text-xs font-medium text-muted-foreground">
                      {faq.answer || 'No answer recorded.'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
