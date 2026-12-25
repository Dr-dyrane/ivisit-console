# Hospital tablet adaptation — 24 December 2026

## Design decisions
- The released phone experience is the visual source of truth. Tablet reuses the same identity map, icon-only dock, Today recommendation stack, grouped Hospital rows, management workspace, role restrictions and workflow sheets. Only available-width layout changes.
- Search and Notifications remain pages. No tablet-specific FAB. Wider layouts use the existing shared sidebar and contextual controls.
- In a usable split, the first visible scoped Hospital opens automatically; an explicit selection or scoped deep link takes precedence. Active record highlighting is distinct from selection for bulk operations. No guessed urgency score.
- Split detail collapses rather than dismissing the selection; the directory expands, and tapping the selected record restores the retained step. Narrow layout presents the directory or its detail, never two cramped panes. A genuine missing/empty result uses an empty state.
- Both Hospital panes scroll vertically, without horizontal panning. All status chips fit or wrap; edge fades apply to entire scrollports only where content is clipped.
- Short pages retain a viewport-height canvas rather than ending their background beneath short content. Dock clearance belongs to the shared canvas. No filler cards or duplicate information.

## Boundaries
No backend, patient-app, permission, or production desktop redesign is included. Existing scoped record and payment/capacity workflows remain the authority. Before production, verify light/dark, narrow/wide tablet, role personas, directory and deep links, collapse/reopen, width changes, save confirmations and scroll bounds; regression-check mobile and desktop. Keep the prior mobile release available for rollback.

### Today canvas ownership (phone + tablet)
The existing Today atlas is a viewport-shell sibling of the scrolling main content, not a child of the height-changing recommendation stack. Expanding or collapsing recommendations changes foreground content only; the original gradient positions, artwork, palette, and viewport dimensions remain fixed. This prevents a short page seam and moving background graphics. Desktop Today keeps its existing presentation.

Single-lane Today and Hospital card content uses the existing 40rem readable-width cap; the atlas remains edge-to-edge. The directory retains its full pane width when the detail pane collapses but the list lane itself stays readable. The two-column layout adapts automatically when space allows; no additional styles or duplicate components.

Tablet Today vertically centers the entire foreground group when its content fits the usable viewport. Expansion uses available space, then naturally scrolls; it does not resize the atlas or force a default-expanded stack. Card text stays left-aligned. Phone and desktop keep their established vertical alignment.

Search and Notifications use the same centered 40rem content lane, rather than stretching rows or adding an empty second pane. Phone/tablet Copilot shares the approved action-first workflow sheet, including its deeper details and confirmation, with a 40rem maximum width on tablet. Desktop Copilot rail remains unchanged.

Wide tablet Today has two independently centered/scrollable panes. Expanding recommendations never moves the left summary or removes its glance cards. Their existing routes remain owned by the left pane, with duplicate actions omitted from the right; single-lane phone behavior is unchanged.

A new authorized Copilot navigation intent explicitly updates an already-mounted Hospital record workspace, without remounting the detail or overwriting an active save/draft. Each scoped intent is consumed once, so Back remains meaningful.
