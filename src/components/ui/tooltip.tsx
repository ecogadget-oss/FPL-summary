"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  children: React.ReactNode;
  content: string;
  source?: string;
  className?: string;
  maxWidth?: number;
}

export function Tooltip({
  children,
  content,
  source,
  className,
  maxWidth = 360,
}: TooltipProps) {
  const [isVisible, setIsVisible] = React.useState(false);
  const [position, setPosition] = React.useState<"top" | "bottom">("top");
  const triggerRef = React.useRef<HTMLDivElement>(null);
  const tooltipRef = React.useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      // Check if there's enough space above
      setPosition(rect.top > 200 ? "top" : "bottom");
    }
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    setIsVisible(false);
  };

  return (
    <div
      ref={triggerRef}
      className={cn("relative inline-block", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {isVisible && (
        <div
          ref={tooltipRef}
          className={cn(
            "absolute z-50 px-3 py-2 rounded-lg bg-white border border-slate-200 shadow-lg",
            "animate-in fade-in-0 zoom-in-95 duration-150",
            position === "top" ? "bottom-full mb-2" : "top-full mt-2",
            "left-1/2 -translate-x-1/2"
          )}
          style={{ maxWidth: `${maxWidth}px`, minWidth: "200px" }}
        >
          <p className="text-sm text-slate-700 leading-relaxed">{content}</p>
          {source && (
            <p className="mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
              {source}
            </p>
          )}
          {/* Arrow */}
          <div
            className={cn(
              "absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-white border-slate-200 rotate-45",
              position === "top"
                ? "top-full -mt-1 border-b border-r"
                : "bottom-full -mb-1 border-t border-l"
            )}
          />
        </div>
      )}
    </div>
  );
}

// Simpler inline tooltip for longer content that expands on click
interface ExpandableTextProps {
  text: string;
  maxLines?: number;
  source?: string;
  className?: string;
}

export function ExpandableText({
  text,
  maxLines = 2,
  source,
  className,
}: ExpandableTextProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  return (
    <div className={cn("relative", className)}>
      <p
        className={cn(
          "text-sm text-slate-600 cursor-pointer transition-all",
          !isExpanded && `line-clamp-${maxLines}`
        )}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {text}
      </p>
      {isExpanded && source && (
        <p className="mt-1 text-xs text-slate-400">{source}</p>
      )}
      {!isExpanded && text.length > 100 && (
        <button
          onClick={() => setIsExpanded(true)}
          className="text-xs text-slate-500 hover:text-slate-700 mt-1"
        >
          Show more
        </button>
      )}
    </div>
  );
}
