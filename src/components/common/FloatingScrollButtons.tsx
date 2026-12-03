import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

export function FloatingScrollButtons() {
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const [isIdle, setIsIdle] = useState(true);
  const idleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const resetIdleTimer = useCallback(() => {
    setIsIdle(false);
    if (idleTimeoutRef.current) {
      clearTimeout(idleTimeoutRef.current);
    }
    idleTimeoutRef.current = setTimeout(() => {
      setIsIdle(true);
    }, 2500);
  }, []);

  const checkScroll = useCallback(() => {
    const el = document.scrollingElement || document.documentElement || document.body;
    const scrollTop = window.pageYOffset ?? window.scrollY ?? el.scrollTop ?? 0;
    const clientHeight = window.innerHeight || el.clientHeight || 0;
    const scrollHeight = Math.max(
      el.scrollHeight || 0,
      document.documentElement.scrollHeight || 0,
      document.body.scrollHeight || 0
    );

    const maxScroll = Math.max(0, scrollHeight - clientHeight);
    const isScrollable = maxScroll > 60;
    
    setCanScroll(isScrollable);
    setAtTop(scrollTop <= 30);
    setAtBottom(!isScrollable || (scrollHeight - (scrollTop + clientHeight) <= 50));

    resetIdleTimer();
  }, [resetIdleTimer]);

  useEffect(() => {
    window.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll, { passive: true });
    
    checkScroll();

    const t1 = setTimeout(checkScroll, 200);
    const t2 = setTimeout(checkScroll, 600);
    const t3 = setTimeout(checkScroll, 1200);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      observer = new ResizeObserver(() => {
        checkScroll();
      });
      observer.observe(document.body);
    }

    return () => {
      window.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
      if (observer) {
        observer.disconnect();
      }
    };
  }, [checkScroll]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBottom = () => {
    const el = document.scrollingElement || document.documentElement || document.body;
    const target = Math.max(
      el.scrollHeight || 0,
      document.documentElement.scrollHeight || 0,
      document.body.scrollHeight || 0
    );
    window.scrollTo({ top: target, behavior: 'smooth' });
  };

  if (!canScroll || (atTop && atBottom)) return null;

  return (
    <div 
      onMouseEnter={() => setIsIdle(false)}
      onMouseLeave={() => resetIdleTimer()}
      onFocus={() => setIsIdle(false)}
      onBlur={() => resetIdleTimer()}
      className={`fixed bottom-20 right-3.5 sm:bottom-24 sm:right-6 z-30 flex flex-col gap-2 transition-all duration-300 motion-reduce:transition-none pointer-events-none ${
        isIdle ? 'opacity-40 hover:opacity-100 focus-within:opacity-100' : 'opacity-95 hover:opacity-100'
      }`}
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)'
      }}
      aria-label="Page navigation scroll controls"
    >
      {/* Up Arrow Button: Hidden when at the top of the page */}
      {!atTop && (
        <button
          type="button"
          onClick={scrollToTop}
          className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-full text-slate-100 shadow-md border border-white/20 bg-slate-900/85 hover:bg-slate-900 active:bg-slate-950 backdrop-blur-md flex items-center justify-center transition-all transform active:scale-95 pointer-events-auto cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:opacity-100 focus-visible:outline-hidden"
          title="Scroll to Top"
          aria-label="Scroll to Top"
        >
          <ChevronUp className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 stroke-[2.5]" />
        </button>
      )}

      {/* Down Arrow Button: Hidden when at the bottom of the page */}
      {!atBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-full text-slate-100 shadow-md border border-white/20 bg-slate-900/85 hover:bg-slate-900 active:bg-slate-950 backdrop-blur-md flex items-center justify-center transition-all transform active:scale-95 pointer-events-auto cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:opacity-100 focus-visible:outline-hidden"
          title="Scroll to Bottom"
          aria-label="Scroll to Bottom"
        >
          <ChevronDown className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 stroke-[2.5]" />
        </button>
      )}
    </div>
  );
}

export default FloatingScrollButtons;
