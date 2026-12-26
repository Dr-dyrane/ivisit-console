# Adaptive navigation context — founder decision (2026-12-26)

Status: proposed follow-up; not implemented or released in v1.0.43. Preserve the approved V293 baseline.

## Current implementation (verified at 15e66a3b)
- `src/config/mobileNavigation.js` already defines role-specific resting slates and a last-slot route morph. For platform/org admins, Today, Hospitals and Requests remain stable; Map is the default flexible fourth slot, which temporarily represents an eligible off-slate current destination. Dispatcher, responder/provider, sponsor and viewer have their own permitted slates. Do not force four slots for roles with fewer destinations.
- `DynamicBottomBar.jsx` renders the phone/tablet dock from that model. `MobileNavMenu.jsx` gets role-authorized destinations through `getAccessibleNav` and `getMobileMenuNavigation`. `NavigationContext.jsx` owns viewport/sidebar/current-page context, not learned visit ranking.

## New requirement
Introduce a shared smart navigation context/model that learns frequently and recently visited pages per authenticated user, role, provider type and organization scope. Use the same ranked, eligible destination model for the side-sheet Menu/More and the flexible dock slot. Preserve approved role-specific fixed primary destinations and current-route morph/wayfinding. The most useful permitted non-core destination may become the resting flexible slot; when the active route is off-slate, preserve current-page identity. Never promote an unauthorized or hidden route. Do not remove other permitted destinations from Menu/More.

## Guardrails / acceptance
- Preserve spatial memory: use stable deterministic rank, recency decay and minimum evidence/hysteresis; do not shuffle on each tap or while a menu is open. Defaults remain current role-aware slate for cold start.
- Record successful authorized route visits once; not clicks, reload spam, denied navigation, prefetch or transient CRUD sheets. Use canonical route IDs only; never record patient IDs, query strings, addresses or clinical details.
- Isolate preferences between accounts/organizations/roles and synthetic Demo vs live. Clear or reset learned ranking on scope change or explicit reset; never share demo history with live. Prefer local scoped storage in first design pass; no new backend tables without approved need.
- Reuse global navigation identity and established responsive access; retain existing accessibility, keyboard, reduced-motion, dock width and active indicator behavior.
- Verify all role slates, cold start, promotion, current-route override, ties, changing role/account, inaccessible destinations, reset, menu order and all five widths/both themes. Review before changing the released shell.


## X3 implementation clarification
- The conceptual role slate can contain four operational destinations, but the approved phone dock is five icons total: Search + three role workspaces + Notifications. Physical slot four is the third workspace; admin/org defaults are Today / Hospitals / Requests, not Map. Only that last workspace learns or morphs. The desktop vertical dock uses the same preference; roles with fewer workspaces retain their existing geometry.
- Learn only committed authorized canonical routes. Adjacent repeats/reloads, utility routes, denied routes, and raw parameters are not recorded. Candidate evidence requires three visits, seven-day score half-life, and a lead of approximately two visits over the incumbent; decay is evaluated on subsequent visits, not a timer. Existing rank wins ties. Fixed role core and Settings are not promotion candidates. The menu retains baseline primary destinations, adds at most one promoted destination, and orders eligible suffix/More using the same rank; open-menu rank is frozen.
- Browser-local versioned history is isolated by authenticated account, role, provider and organization, with a distinct session-storage Demo namespace. Settings > Navigation > Reset navigation clears the current scope's learned history. No backend/schema, analytics, clinical identifiers, or deployment changes.
