import { resolveTemplateRenderArchetype, DEFAULT_TEMPLATE_ID } from './templateHelper';
import { preloadHomeLayout } from '../components/home';
import { preloadAboutLayout } from '../components/about';
import { LazyLayoutFactory, LazyAboutPage, LazyContactPage } from '../components/app/pageLoaders';

export type PreloadPriorityPage = 'home' | 'shop' | 'about' | 'contact';

const preloadedTemplates = new Set<string>();
const inflightPriorityPreloads = new Map<string, Promise<void>>();
const idlePrefetchedTemplates = new Set<string>();

function detectActivePageFromUrl(): PreloadPriorityPage {
  if (typeof window === 'undefined') return 'home';
  try {
    const search = window.location.search || '';
    const params = new URLSearchParams(search);
    const page = (params.get('page') || '').toLowerCase();
    if (page === 'shop' || page === 'about' || page === 'contact' || page === 'home') {
      return page;
    }
    const path = (window.location.pathname || '').toLowerCase();
    if (path.startsWith('/shop')) return 'shop';
    if (path.startsWith('/about')) return 'about';
    if (path.startsWith('/contact')) return 'contact';
  } catch {}
  return 'home';
}

function scheduleIdleBackgroundPrefetch(archetypeId: string, priorityPage: PreloadPriorityPage): void {
  if (idlePrefetchedTemplates.has(archetypeId) || typeof window === 'undefined') return;

  const runPrefetch = () => {
    if (idlePrefetchedTemplates.has(archetypeId)) return;
    idlePrefetchedTemplates.add(archetypeId);

    const tasks: Promise<unknown>[] = [];
    if (priorityPage !== 'home') {
      tasks.push(preloadHomeLayout(archetypeId));
    }
    if (priorityPage !== 'shop') {
      tasks.push(
        LazyLayoutFactory.preload(),
        import('../components/layouts/LayoutFactory').then((m) => m.preloadShopLayout(archetypeId))
      );
    }
    if (priorityPage !== 'about') {
      tasks.push(LazyAboutPage.preload(), preloadAboutLayout(archetypeId));
    }
    if (priorityPage !== 'contact') {
      tasks.push(LazyContactPage.preload());
    }

    Promise.allSettled(tasks).catch(() => {});
  };

  if (typeof (window as any).requestIdleCallback === 'function') {
    (window as any).requestIdleCallback(runPrefetch, { timeout: 1200 });
  } else {
    window.setTimeout(runPrefetch, 120);
  }
}

export function isTemplatePreloaded(layoutId?: string | null, siteTemplates?: any[]): boolean {
  const archetypeId = resolveTemplateRenderArchetype(layoutId || DEFAULT_TEMPLATE_ID, siteTemplates);
  return preloadedTemplates.has(archetypeId);
}

/**
 * Priority-preloads only the active route's lazy UI chunks BEFORE revealing or switching layouts,
 * then background-prefetches remaining storefront pages during idle time to eliminate boot blocking.
 */
export function preloadTemplateBundle(
  layoutId?: string | null,
  siteTemplates?: any[],
  priorityPage?: PreloadPriorityPage
): Promise<void> {
  const archetypeId = resolveTemplateRenderArchetype(layoutId || DEFAULT_TEMPLATE_ID, siteTemplates);
  const targetPage = priorityPage || detectActivePageFromUrl();
  const cacheKey = `${archetypeId}:${targetPage}`;

  if (preloadedTemplates.has(archetypeId)) {
    scheduleIdleBackgroundPrefetch(archetypeId, targetPage);
    return Promise.resolve();
  }

  const existing = inflightPriorityPreloads.get(cacheKey);
  if (existing) {
    return existing;
  }

  const criticalTasks: Promise<unknown>[] = [];
  if (targetPage === 'shop') {
    criticalTasks.push(
      LazyLayoutFactory.preload(),
      import('../components/layouts/LayoutFactory').then((m) => m.preloadShopLayout(archetypeId))
    );
  } else if (targetPage === 'about') {
    criticalTasks.push(LazyAboutPage.preload(), preloadAboutLayout(archetypeId));
  } else if (targetPage === 'contact') {
    criticalTasks.push(LazyContactPage.preload());
  } else {
    criticalTasks.push(preloadHomeLayout(archetypeId));
  }

  const promise = Promise.allSettled(criticalTasks)
    .then(() => {
      preloadedTemplates.add(archetypeId);
      inflightPriorityPreloads.delete(cacheKey);
      scheduleIdleBackgroundPrefetch(archetypeId, targetPage);
    })
    .catch(() => {
      inflightPriorityPreloads.delete(cacheKey);
    });

  inflightPriorityPreloads.set(cacheKey, promise);
  return promise;
}
