"use client";

import React from "react";
import { Brain, TrendingUp, MapPin, BarChart3 } from "lucide-react";
import { motion } from "framer-motion";
import type { GeneratedInsight, NeighborhoodWithScores } from "@/types/database";

interface ExecutiveSummaryProps {
  insight: GeneratedInsight | null;
  neighborhoods: NeighborhoodWithScores[];
}

interface SummaryPoint {
  icon: typeof TrendingUp;
  title: string;
  text: string;
}

function buildFallbackPoints(
  neighborhoods: NeighborhoodWithScores[]
): SummaryPoint[] {
  const sorted = [...neighborhoods].sort(
    (a, b) => (b.area_score?.overall_score ?? 0) - (a.area_score?.overall_score ?? 0)
  );
  const top = sorted[0];
  const topOpportunity = [...neighborhoods].sort(
    (a, b) => (b.area_score?.opportunity_score ?? 0) - (a.area_score?.opportunity_score ?? 0)
  )[0];
  const topLiquidity = [...neighborhoods].sort(
    (a, b) => (b.area_score?.liquidity_score ?? 0) - (a.area_score?.liquidity_score ?? 0)
  )[0];

  const points: SummaryPoint[] = [];

  if (top && top.area_score) {
    points.push({
      icon: TrendingUp,
      title: "أفضل أداء",
      text: `${top.name_ar || top.name} يتصدر التقييم العام بدرجة ${top.area_score.overall_score.toFixed(
        1
      )} / 100 مع مؤشر زخم قوي.`,
    });
  }

  if (topOpportunity && topOpportunity.area_score) {
    points.push({
      icon: MapPin,
      title: "الأحياء الواعدة",
      text: `${topOpportunity.name_ar || topOpportunity.name} يسجّل أعلى درجة فرصة (${topOpportunity.area_score.opportunity_score.toFixed(
        1
      )}) ويعد بإمكانات نمو مبكرة.`,
    });
  }

  if (topLiquidity && topLiquidity.area_score) {
    points.push({
      icon: BarChart3,
      title: "مؤشر السيولة",
      text: `${topLiquidity.name_ar || topLiquidity.name} يقود مؤشر السيولة بقيمة ${topLiquidity.area_score.liquidity_score.toFixed(
        1
      )}، مما يعكس نشاط السوق.`,
    });
  }

  return points;
}

export function ExecutiveSummary({ insight, neighborhoods }: ExecutiveSummaryProps) {
  // TODO(dashboard): الخدمة الحالية لا توفر نقاط ملخص مهيكلة. نستخدم أفضل الأحياء كنقاط احتياطية.
  const summaryPoints = buildFallbackPoints(neighborhoods);

  const headlineTitle =
    insight?.title_ar || insight?.title || "ملخص تنفيذي — سوق جدة العقاري";

  const headlineText =
    insight?.content_ar ||
    insight?.content ||
    (neighborhoods.length > 0
      ? `بناءً على تحليل ${neighborhoods.length} حياً مسجلاً في المنصة، يُظهر السوق ديناميكية متفاوتة بين الأحياء مع تركّز الطلب في المناطق ذات الدرجات الأعلى.`
      : "لا تتوفر بعد بيانات كافية لإنتاج ملخص تنفيذي. الرجاء تحميل بيانات السوق للبدء.");

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-xl border bg-card p-6 shadow-sm"
    >
      <motion.h3
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="font-semibold text-lg flex items-center gap-2 mb-6"
      >
        <Brain className="h-5 w-5 text-primary" />
        {headlineTitle}
      </motion.h3>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="text-sm text-muted-foreground leading-relaxed mb-6 line-clamp-4"
      >
        {headlineText}
      </motion.p>
      {summaryPoints.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {summaryPoints.map((point, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.15 + i * 0.05 }}
              className="p-4 rounded-lg bg-muted/30 border border-border/50 space-y-2"
            >
              <div className="flex items-center gap-2">
                <point.icon className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">{point.title}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{point.text}</p>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
