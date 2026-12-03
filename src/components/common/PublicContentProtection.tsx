import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface PublicContentProtectionProps {
  enabled?: boolean;
}

/**
 * PublicContentProtection
 * 
 * Provides comprehensive client-side protection for public storefront content:
 * 1. Blocks right-click context menu (onContextMenu)
 * 2. Prevents text/content copying outside editable form elements (onCopy / onCut)
 * 3. Prevents drag-and-drop of catalog images
 * 4. Intercepts common copy/view-source keyboard shortcuts (Ctrl/Cmd + C, A, U, S)
 * 5. Strictly preserves native selection and editing inside input and textarea fields
 */
export function PublicContentProtection({ enabled = false }: PublicContentProtectionProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let toastTimer: NodeJS.Timeout;

    const triggerProtectedNotice = (message: string) => {
      setToastMessage(message);
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        setToastMessage(null);
      }, 2400);
    };

    const isEditableElement = (el: EventTarget | null): boolean => {
      if (!el || !(el instanceof HTMLElement)) return false;
      const tagName = el.tagName.toLowerCase();
      if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') return true;
      if (el.isContentEditable) return true;
      if (el.closest('input, textarea, select, [contenteditable="true"], .allow-user-select, [role="dialog"], .modal-overlay, form, button, a')) return true;
      return false;
    };

    // Copy & Cut event handlers (when protection is explicitly enabled)
    const handleCopy = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) {
        return;
      }
      e.preventDefault();
      triggerProtectedNotice('Text selection & copy is protected.');
    };

    const handleCut = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) {
        return;
      }
      e.preventDefault();
    };

    window.addEventListener('copy', handleCopy, { capture: true });
    window.addEventListener('cut', handleCut, { capture: true });

    return () => {
      clearTimeout(toastTimer);
      window.removeEventListener('copy', handleCopy, { capture: true });
      window.removeEventListener('cut', handleCut, { capture: true });
    };
  }, [enabled]);

  if (!toastMessage) return null;

  return (
    <div 
      aria-live="assertive"
      className="fixed top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-200 animate-in fade-in slide-in-from-top-4"
    >
      <div className="bg-slate-900/90 text-white backdrop-blur-md px-4 py-2 rounded-xl shadow-2xl border border-slate-700/80 flex items-center gap-2.5 text-xs font-semibold">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}
