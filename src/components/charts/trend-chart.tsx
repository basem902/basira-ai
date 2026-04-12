"use client";

import React, { useEffect, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const data = [
  { month: 'يناير', price: 4000 },
  { month: 'فبراير', price: 4200 },
  { month: 'مارس', price: 4100 },
  { month: 'أبريل', price: 4500 },
  { month: 'مايو', price: 4800 },
  { month: 'يونيو', price: 5100 },
];

export function TrendChart() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <div className="w-full h-full min-h-[200px]" aria-hidden />;
  }
  return (
    <div className="w-full h-full min-h-[200px]">
    <ResponsiveContainer width="100%" height="100%" minHeight={200} minWidth={0}>
      <AreaChart
        data={data}
        margin={{
          top: 5,
          right: 0,
          left: 0,
          bottom: 0,
        }}
      >
        <defs>
          <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.8}/>
            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis 
          dataKey="month" 
          tickLine={false} 
          axisLine={false} 
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} 
          dy={10}
        />
        <YAxis 
          tickLine={false} 
          axisLine={false} 
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          tickFormatter={(value) => `${value} ر.س`}
        />
        <Tooltip 
          contentStyle={{ 
            borderRadius: '8px', 
            border: '1px solid var(--border)',
            backgroundColor: 'var(--card)',
            color: 'var(--card-foreground)',
            boxShadow: '0 4px 12px rgb(0 0 0 / 0.15)',
          }}
          labelStyle={{ fontWeight: 'bold', color: 'var(--card-foreground)', marginBottom: '4px' }}
          itemStyle={{ color: 'var(--card-foreground)' }}
          formatter={(value) => [`${Number(value ?? 0).toLocaleString()} ر.س/م²`, 'السعر']}
        />
        <Area 
          type="monotone" 
          dataKey="price" 
          stroke="var(--primary)" 
          strokeWidth={3}
          fillOpacity={1} 
          fill="url(#colorPrice)" 
        />
      </AreaChart>
    </ResponsiveContainer>
    </div>
  );
}
