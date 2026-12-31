import React, {useState} from 'react';
import {useReducedMotion} from 'framer-motion';
import {ActionTooltip} from '../ui/ActionTooltip';
import { MobileTodayAtlasLayer } from '../../app/TodayCanvas';
import { IviMark } from '../../features/copilot/components/IviMark';
import './atlasEntry.css';

export function AtlasEntry({children, className = ''}) {
  return (
    <div className={'atlas-entry text-foreground ' + className}>
      <div className="pointer-events-none fixed inset-0 -z-10"><MobileTodayAtlasLayer /></div>
      {children}
    </div>
  );
}

// Balanced edge slots center the title; the independent progress rail sits below.
export function EntrySetupChrome({exit = null, back = null, title = null, caption = null, children = null}) {
  return (
    <nav aria-label="Registration navigation" className="entry-setup-chrome" data-onboarding-navigation>
      <div className="entry-setup-edge" aria-hidden={back ? undefined : true}>{back && <div className="entry-setup-account-back">{back}</div>}</div>
      <div className="entry-setup-center">
        {title && <div className="text-sm font-semibold text-foreground">{title}</div>}
        {caption && <div className="text-xs text-muted-foreground">{caption}</div>}
      </div>
      <div className="entry-setup-edge"><div className="entry-setup-exit">{exit}</div></div>
      {children && <div className="entry-setup-progress">{children}</div>}
    </nav>
  );
}

export function EntryHero({children, reserveSubtitle = false}) {
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const pulseLabel = paused ? "Resume Ivi heartbeat" : "Pause Ivi heartbeat";
  return (
    <header className={reserveSubtitle ? "entry-hero entry-hero-reserve-subtitle" : "entry-hero"}>
      {reducedMotion ? <IviMark size={144} /> : (
        <ActionTooltip label={pulseLabel}>
          <button type="button" className="entry-heartbeat-control" data-paused={paused} aria-label={pulseLabel} onClick={() => setPaused(value => !value)}>
            <IviMark size={144} />
          </button>
        </ActionTooltip>
      )}
      {children}
    </header>
  );
}

export function EntryAuthDivider() {
  return <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
    <span className="h-px flex-1 bg-[hsl(var(--muted-foreground)/0.08)]" />
    or
    <span className="h-px flex-1 bg-[hsl(var(--muted-foreground)/0.08)]" />
  </div>;
}

// Enable only on an origin with a verified web provider and callback.
export function EntryProviders({onGoogle, onApple, busy}) {
  const appleEnabled = process.env.REACT_APP_CONSOLE_APPLE_OAUTH === 'true' && Boolean(onApple);
  return (
    <div className="entry-providers">
      <button type="button" onClick={onGoogle} disabled={busy}
        className="surface-card rounded-button hover:bg-foreground/[0.08] disabled:opacity-55">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M47.5 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h13.19c-.59 3-2.31 5.55-4.91 7.27l7.73 6c4.51-4.18 7.49-10.4 7.49-17.74z"/>
          <path fill="#FBBC05" d="M10.54 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 16.01-5.71l-7.73-6c-2.21 1.48-5.03 2.21-8.28 2.21-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>
        <span><span className="sr-only">Continue with </span>Google</span>
      </button>
      <button type="button" disabled={!appleEnabled || busy} onClick={appleEnabled ? onApple : undefined}
        className="surface-card rounded-button hover:bg-foreground/[0.08] disabled:text-muted-foreground">
        <svg aria-hidden="true" width="18" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.05 12.54c.03 3.61 3.17 4.81 3.21 4.83-.03.09-.5 1.72-1.65 3.41-1 1.46-2.04 2.92-3.68 2.95-1.6.03-2.12-.96-3.96-.96-1.83 0-2.41.93-3.92.99-1.58.06-2.79-1.58-3.8-3.03C1.19 17.75-.39 12.3 1.72 8.63c1.05-1.82 2.93-2.97 4.97-3 1.55-.03 3.02 1.04 3.96 1.04.95 0 2.72-1.29 4.59-1.1.78.03 2.98.31 4.4 2.39-.11.07-2.63 1.54-2.59 4.58ZM14.03 3.6C14.87 2.59 15.44 1.2 15.29 0c-1.21.05-2.68.81-3.55 1.82-.78.89-1.46 2.31-1.28 3.67 1.35.11 2.73-.69 3.57-1.89Z"/>
        </svg>
        <span><span className="sr-only">Continue with </span>Apple{!appleEnabled && <span className="block text-xs font-normal"> Unavailable</span>}</span>
      </button>
    </div>
  );
}
