// Mobile canon kit - centralized behavioral constants (CANON_COMPONENT_SPECS
// "Tokens to add"). One home; pages import instead of re-declaring.
export const SKELETON_WARMUP_MS = 400;   // forced skeleton on EVERY mobile mount
// draft -> committed filter; the value lives with the lane-neutral hook.
export { SEARCH_DEBOUNCE_MS } from '../../../hooks/useSearchDraft';
export const ROUTE_FEEDBACK_MS = 320;    // opening-feedback window
export const SCROLL_COOLDOWN_MS = 180;   // KPI rail scroll cooldown
export const LOAD_MORE_ROOT_MARGIN = '120px';
export const HAPTIC_THROTTLE_MS = 260;

// Shared resting sheet material, paired with the same scrim across responsive presentations.
// Legacy MOBILE aliases are retained so existing sheet consumers stay on this source.
export const SHEET_MATERIAL = "bg-background/[0.78] backdrop-blur-[4px] dark:bg-background/[0.74] shadow-none";
// Reading-intensive contextual sheets need more separation from text behind them.
export const FOCUSED_SHEET_MATERIAL = "bg-background/[0.86] backdrop-blur-[12px] dark:bg-background/[0.88] shadow-none";
export const MOBILE_SHEET_MATERIAL = SHEET_MATERIAL;
export const MOBILE_FOCUSED_SHEET_MATERIAL = FOCUSED_SHEET_MATERIAL;
export const SHARED_MENU_SHEET_WIDTH = "w-[88%] max-w-[365px] sm:max-w-sm";
export const MOBILE_SHEET_SCRIM = "bg-black/[0.28] backdrop-blur-[1px] dark:bg-black/[0.28]";
