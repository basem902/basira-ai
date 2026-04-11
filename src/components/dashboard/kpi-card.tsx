"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  accentColor?: string;
  className?: string;
}

export function KPICard({ title, value, subtitle, icon: Icon, trend, accentColor = "bg-primary/10 text-primary", className }: KPICardProps) {
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <Card className={cn("relative overflow-hidden group hover:shadow-lg transition-all duration-300", className)}>
        <div className="absolute top-0 left-0 w-1 h-full bg-primary/50 rounded-br rounded-tr" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center", accentColor)}>
            <Icon className="h-4 w-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight">{value}</div>
          <div className="flex items-center gap-2 mt-2">
            {trend && (
              <span className={cn("text-xs font-semibold dir-ltr", trend.isPositive ? "text-emerald-500" : "text-rose-500")}>
                {trend.isPositive ? "+" : ""}{trend.value}%
              </span>
            )}
            {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
