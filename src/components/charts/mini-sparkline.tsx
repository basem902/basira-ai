"use client";

import { ResponsiveContainer, LineChart, Line } from "recharts";
import { cn } from "@/lib/utils";

interface MiniSparklineProps {
  data: number[];
  color?: "emerald" | "rose" | "primary" | "amber";
  height?: number;
  className?: string;
}

const colorMap = {
  emerald: "#10b981",
  rose: "#f43f5e",
  primary: "#6366f1",
  amber: "#f59e0b",
};

export function MiniSparkline({ data, color = "primary", height = 32, className }: MiniSparklineProps) {
  const chartData = data.map((value, index) => ({ index, value }));
  const strokeColor = colorMap[color];

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={strokeColor}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
