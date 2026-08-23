import { MarketplaceAdapter, PageType, buildPageDiagnostics, PageDiagnostics } from './index';

// ─────────────────────────────────────────────────────────────────────────────
// Rule 29 — DYNAMIC PAGE SUPPORT
// Handles SPA navigation, pushState, replaceState, popstate,
// MutationObserver, lazy loading, virtualized content.
// Debounces extraction. Never continuously rescans the full page.
// ─────────────────────────────────────────────────────────────────────────────

export type PageChangeCallback = (diagnostics: PageDiagnostics) => void;

export interface PageObserverConfig {
  /** Debounce interval in ms for DOM mutations (default: 500) */
  debounceMs?: number;
  /** CSS selector(s) to observe for mutations instead of the entire body */
  observeSelectors?: string[];
  /** Maximum number of mutations to batch before triggering (default: 50) */
  maxBatchSize?: number;
}

const DEFAULT_CONFIG: Required<PageObserverConfig> = {
  debounceMs: 500,
  observeSelectors: [],
  maxBatchSize: 50,
};

/**
 * Watches for dynamic page changes on marketplace sites and triggers
 * extraction only when meaningful content changes occur.
 *
 * Supports:
 * - SPA navigation via pushState / replaceState / popstate
 * - DOM mutations via MutationObserver (debounced, not continuous)
 * - Lazy-loaded content via targeted subtree observation
 */
export class PageObserver {
  private config: Required<PageObserverConfig>;
  private adapter: MarketplaceAdapter;
  private callback: PageChangeCallback;

  private mutationObserver: MutationObserver | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastUrl: string = '';
  private lastPageType: PageType = 'UNKNOWN';
  private isObserving = false;

  // Keep references so we can removeEventListener on destroy
  private boundOnPopState: () => void;
  private boundOnPushState: () => void;
  private boundOnReplaceState: () => void;

  constructor(
    adapter: MarketplaceAdapter,
    callback: PageChangeCallback,
    config: PageObserverConfig = {},
  ) {
    this.adapter = adapter;
    this.callback = callback;
    this.config = { ...DEFAULT_CONFIG, ...config };

    this.boundOnPopState = () => this.onNavigationChange();
    this.boundOnPushState = () => this.onNavigationChange();
    this.boundOnReplaceState = () => this.onNavigationChange();
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  /** Start observing the current page. Call once per page load. */
  start(): void {
    if (this.isObserving) return;
    this.isObserving = true;

    this.lastUrl = window.location.href;
    this.lastPageType = this.adapter.detectPageType(this.lastUrl);

    // 1. Listen for popstate (back/forward navigation)
    window.addEventListener('popstate', this.boundOnPopState);

    // 2. Monkey-patch pushState / replaceState to detect SPA navigations
    this.patchHistoryMethod('pushState', this.boundOnPushState);
    this.patchHistoryMethod('replaceState', this.boundOnReplaceState);

    // 3. Set up MutationObserver on targeted subtrees (never the full page blindly)
    this.startMutationObserver();

    // 4. Fire initial diagnostics
    this.emitDiagnostics();
  }

  /** Stop observing. Clean up all listeners and timers. */
  destroy(): void {
    if (!this.isObserving) return;
    this.isObserving = false;

    window.removeEventListener('popstate', this.boundOnPopState);

    // Restore original history methods
    this.restoreHistoryMethod('pushState');
    this.restoreHistoryMethod('replaceState');

    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  // ── Navigation handling ───────────────────────────────────────────────────

  private onNavigationChange(): void {
    const newUrl = window.location.href;
    if (newUrl === this.lastUrl) return; // No actual navigation

    this.lastUrl = newUrl;
    const newPageType = this.adapter.detectPageType(newUrl);

    if (newPageType !== this.lastPageType) {
      this.lastPageType = newPageType;
      // Re-attach mutation observer to new content areas
      this.restartMutationObserver();
    }

    // Debounce the extraction callback
    this.scheduleDebouncedEmit();
  }

  // ── Mutation observation ──────────────────────────────────────────────────

  private startMutationObserver(): void {
    if (typeof MutationObserver === 'undefined') return;

    let mutationCount = 0;

    this.mutationObserver = new MutationObserver((mutations) => {
      mutationCount += mutations.length;

      // Ignore trivially small changes (e.g. cursor blinks, counters)
      const hasSignificantChange = mutations.some(m =>
        m.addedNodes.length > 0 ||
        m.removedNodes.length > 0 ||
        (m.type === 'attributes' && (m.attributeName === 'data-asin' || m.attributeName === 'data-product-id'))
      );

      if (!hasSignificantChange) return;

      // Batch cap: if we've seen too many mutations, flush immediately
      if (mutationCount >= this.config.maxBatchSize) {
        mutationCount = 0;
        this.scheduleDebouncedEmit();
        return;
      }

      this.scheduleDebouncedEmit();
    });

    const targets = this.getObservationTargets();
    targets.forEach(target => {
      this.mutationObserver!.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-asin', 'data-product-id', 'data-listing-id', 'data-item-id', 'data-pid'],
      });
    });
  }

  private restartMutationObserver(): void {
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
    this.startMutationObserver();
  }

  /**
   * Determine which DOM subtrees to observe.
   * If configured selectors exist, use those (targeted observation).
   * Otherwise fall back to document.body but with attribute filtering
   * to avoid continuously rescanning the full page.
   */
  private getObservationTargets(): Element[] {
    if (this.config.observeSelectors.length > 0) {
      const targets: Element[] = [];
      for (const sel of this.config.observeSelectors) {
        const el = document.querySelector(sel);
        if (el) targets.push(el);
      }
      if (targets.length > 0) return targets;
    }

    // Fallback: observe body but with attribute filtering (set in startMutationObserver)
    return document.body ? [document.body] : [];
  }

  // ── Debounced emission ────────────────────────────────────────────────────

  /**
   * Schedule a debounced callback. Multiple rapid changes (lazy loading,
   * virtualized content rendering) are collapsed into a single extraction pass.
   * Rule 29: Never continuously rescan the full page.
   */
  private scheduleDebouncedEmit(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.emitDiagnostics();
    }, this.config.debounceMs);
  }

  private emitDiagnostics(): void {
    const diagnostics = buildPageDiagnostics(this.adapter, this.lastUrl);
    this.callback(diagnostics);
  }

  // ── History API patching ──────────────────────────────────────────────────

  private originalMethods: Record<string, Function> = {};

  private patchHistoryMethod(method: 'pushState' | 'replaceState', handler: () => void): void {
    const original = history[method].bind(history);
    this.originalMethods[method] = history[method];

    (history as any)[method] = function (...args: [any, any, any]) {
      const result = original(...args);
      handler();
      return result;
    };
  }

  private restoreHistoryMethod(method: 'pushState' | 'replaceState'): void {
    if (this.originalMethods[method]) {
      (history as any)[method] = this.originalMethods[method];
      delete this.originalMethods[method];
    }
  }
}
