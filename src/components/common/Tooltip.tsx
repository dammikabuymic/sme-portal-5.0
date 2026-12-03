import React, { useState, useRef } from 'react';

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  disabled?: boolean;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = 'top',
  className = '',
  disabled = false
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);

  if (disabled || !content) {
    return <>{children}</>;
  }

  const handleShow = () => setIsVisible(true);
  const handleHide = () => setIsVisible(false);
  const handleToggle = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    setIsVisible(!isVisible);
  };

  return (
    <div 
      ref={triggerRef}
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={handleShow}
      onMouseLeave={handleHide}
      onFocus={handleShow}
      onBlur={handleHide}
      onClick={handleToggle}
      tabIndex={0}
      role="tooltip"
      aria-label={content}
    >
      {children}
      {isVisible && (
        <div
          className={`absolute z-50 px-2.5 py-1 text-[11px] font-medium text-white bg-slate-900 dark:bg-slate-700 rounded-lg shadow-xl whitespace-nowrap pointer-events-none transition-opacity duration-150 animate-fade-in ${
            position === 'top' ? 'bottom-full left-1/2 -translate-x-1/2 mb-1.5' :
            position === 'bottom' ? 'top-full left-1/2 -translate-x-1/2 mt-1.5' :
            position === 'left' ? 'right-full top-1/2 -translate-y-1/2 mr-1.5' :
            'left-full top-1/2 -translate-y-1/2 ml-1.5'
          }`}
        >
          {content}
          <div className={`absolute w-2 h-2 bg-slate-900 dark:bg-slate-700 rotate-45 ${
            position === 'top' ? 'top-full left-1/2 -translate-x-1/2 -mt-1' :
            position === 'bottom' ? 'bottom-full left-1/2 -translate-x-1/2 -mb-1' :
            position === 'left' ? 'left-full top-1/2 -translate-y-1/2 -ml-1' :
            'right-full top-1/2 -translate-y-1/2 -mr-1'
          }`} />
        </div>
      )}
    </div>
  );
};
