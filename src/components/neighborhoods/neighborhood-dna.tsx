"use client";

import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

const data = [
  { subject: "الطلب السكني", A: 95, fullMark: 100 },
  { subject: "العائد الاستثماري", A: 85, fullMark: 100 },
  { subject: "المرافق والخدمات", A: 70, fullMark: 100 },
  { subject: "سهولة الوصول", A: 90, fullMark: 100 },
  { subject: "المخاطرة", A: 30, fullMark: 100 }, 
  { subject: "جودة الحياة", A: 80, fullMark: 100 },
];

export function NeighborhoodDNA() {
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid />
          <PolarAngleAxis dataKey="subject" tick={{ fill: "var(--foreground)", fontSize: 12 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip 
             contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--background)' }}
          />
          <Radar name="بصمة الحي" dataKey="A" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.5} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
