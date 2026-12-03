import React, { Suspense } from 'react';

export interface PreloadableLayout<P = any> {
  preload: () => Promise<React.ComponentType<P>>;
  Component: React.FC<P>;
}

/**
 * Wraps a dynamic layout import so it code-splits cleanly for lazy loading,
 * can be awaited during configuration queueing / template transitions,
 * and renders synchronously with zero Suspense flicker once preloaded.
 */
export function createPreloadableLayout<P extends object = any>(
  loader: () => Promise<React.ComponentType<P>>
): PreloadableLayout<P> {
  let ResolvedComponent: React.ComponentType<P> | null = null;
  let pendingPromise: Promise<React.ComponentType<P>> | null = null;

  const preload = (): Promise<React.ComponentType<P>> => {
    if (ResolvedComponent) {
      return Promise.resolve(ResolvedComponent);
    }
    if (!pendingPromise) {
      pendingPromise = loader()
        .then((comp) => {
          ResolvedComponent = comp;
          return comp;
        })
        .catch((err) => {
          pendingPromise = null;
          throw err;
        });
    }
    return pendingPromise;
  };

  const LazyFallback = React.lazy(async () => {
    const comp = await preload();
    return { default: comp };
  });

  const Component: React.FC<P> = (props) => {
    if (ResolvedComponent) {
      const ActiveComp = ResolvedComponent;
      return <ActiveComp {...props} />;
    }
    return (
      <Suspense fallback={null}>
        <LazyFallback {...props} />
      </Suspense>
    );
  };

  return { preload, Component };
}
