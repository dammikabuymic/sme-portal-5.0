import { createPreloadableLayout } from '../../utils/lazyLayoutHelper';

export const LazyLayoutFactory = createPreloadableLayout(() =>
  import('../layouts/LayoutFactory').then(m => m.default)
);

export const LazyAboutPage = createPreloadableLayout(() =>
  import('../AboutPage').then(m => m.default)
);

export const LazyContactPage = createPreloadableLayout(() =>
  import('../ContactPage').then(m => m.default)
);
