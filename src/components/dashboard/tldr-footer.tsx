"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { FileText, Crown, TrendingUp, AlertTriangle, Lightbulb, Sparkles, Copy, Check } from "lucide-react";

interface TLDRData {
  topCaptain?: string;
  topTransfer?: string;
  biggestRisk?: string;
  dominantStrategy?: string;
  topDifferential?: string;
}

interface TLDRFooterProps {
  data: TLDRData;
  className?: string;
}

export function TLDRFooter({ data, className }: TLDRFooterProps) {
  const [copied, setCopied] = useState(false);

  const items = [
    {
      icon: <Crown className="h-4 w-4 text-amber-500" />,
      label: "Most agreed captain",
      value: data.topCaptain,
    },
    {
      icon: <TrendingUp className="h-4 w-4 text-emerald-500" />,
      label: "Popular transfer",
      value: data.topTransfer,
    },
    {
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
      label: "Biggest risk",
      value: data.biggestRisk,
    },
    {
      icon: <Lightbulb className="h-4 w-4 text-blue-500" />,
      label: "Dominant strategy",
      value: data.dominantStrategy,
    },
    {
      icon: <Sparkles className="h-4 w-4 text-purple-500" />,
      label: "Notable differential",
      value: data.topDifferential,
    },
  ].filter((item) => item.value);

  if (items.length === 0) return null;

  const handleCopy = async () => {
    const text = items.map((item) => `• ${item.label}: ${item.value}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <Card className={cn("border-slate-200 bg-slate-50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <FileText className="h-5 w-5 text-slate-600" />
            TL;DR Summary
          </CardTitle>
          <button
            onClick={handleCopy}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
              copied
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-200 text-slate-600 hover:bg-slate-300"
            )}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-center gap-3 text-base"
            >
              <span className="flex-shrink-0">{item.icon}</span>
              <span className="text-slate-600">{item.label}:</span>
              <span className="font-semibold text-slate-900">{item.value}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-400 border-t border-slate-200 pt-3">
          Based on aggregated analysis from FPL YouTube creators
        </p>
      </CardContent>
    </Card>
  );
}
