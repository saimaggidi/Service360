import React from "react";
import { Badge } from "@/components/ui/badge";

export type PageHeaderProps = {
  title: React.ReactNode;
  subtitle?: string;
  badgeText?: string;
  actions?: React.ReactNode;
};

export function PageHeader({ title, subtitle, badgeText = "Live", actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b bg-background px-4 py-4 sm:px-6">
      <div className="min-w-0">
        <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        {subtitle && (
          <p className="mt-0.5 text-sm text-muted-foreground flex items-center gap-2">
            {subtitle}
            <Badge variant="secondary" className="ml-1 font-normal text-[11px]">
              {badgeText}
            </Badge>
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
