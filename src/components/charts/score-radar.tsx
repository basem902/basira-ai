"use client";

import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const data = [
  { subject: 'الزخم', الشاطئ: 90, أبحر: 70, fullMark: 100 },
  { subject: 'السيولة', الشاطئ: 80, أبحر: 90, fullMark: 100 },
  { subject: 'المخاطرة', الشاطئ: 55, أبحر: 40, fullMark: 100 },
  { subject: 'الفرصة', الشاطئ: 70, أبحر: 85, fullMark: 100 },
  { subject: 'التقييم', الشاطئ: 95, أبحر: 80, fullMark: 100 },
];

export function ScoreRadar() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const secondaryColor = resolvedTheme === 'dark' ? '#34d399' : '#10b981';
  if (!mounted) {
    return <div className="w-full h-full min-h-[200px]" aria-hidden />;
  }
  return (
    <div className="w-full h-full min-h-[200px]">
    <ResponsiveContainer width="100%" height="100%" minHeight={200} minWidth={0}>
      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--foreground)', fontSize: 13, fontWeight: "500" }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip 
          contentStyle={{ 
            borderRadius: '8px', 
            border: '1px solid var(--border)', 
            backgroundColor: 'var(--card)',
            color: 'var(--card-foreground)',
          }}
          itemStyle={{ color: 'var(--card-foreground)' }}
        />
        <Radar name="حي الشاطئ" dataKey="الشاطئ" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.4} />
        <Radar name="أبحر الشمالية" dataKey="أبحر" stroke={secondaryColor} fill={secondaryColor} fillOpacity={0.4} />
        <Legend 
          wrapperStyle={{ paddingTop: "20px" }} 
          formatter={(value) => <span style={{ color: 'var(--foreground)' }}>{value}</span>} 
        />
      </RadarChart>
    </ResponsiveContainer>
    </div>
  );
}
