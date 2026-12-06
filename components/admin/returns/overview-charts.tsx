"use client";

import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { returnClaimLabel } from "@/lib/returns/admin-labels";

const CLAIM_COLORS: Record<string, string> = {
  DEFECT: "var(--returns-purple-500, #7c5cff)",
  NOT_AS_DESCRIBED: "var(--returns-purple-700, #4b2fd6)",
  CHANGE_OF_MIND: "var(--returns-champagne, #c9a86a)",
  OTHER: "var(--returns-purple-300, #b5a6ff)",
};

export function ReturnsOverviewCharts({
  ar,
  byClaimKind,
  timeline,
}: {
  ar: boolean;
  byClaimKind: { key: string; count: number }[];
  timeline: { day: string; requests: number; refunded: number }[];
}) {
  const pieData = byClaimKind.map((s) => ({
    key: s.key,
    label: returnClaimLabel(s.key, ar),
    value: s.count,
    color: CLAIM_COLORS[s.key] || CLAIM_COLORS.OTHER,
  }));
  const pieSum = pieData.reduce((a, b) => a + b.value, 0);

  return (
    <section
      className="grid gap-4 lg:grid-cols-2"
      aria-label={ar ? "مخططات الإرجاع" : "Returns charts"}
    >
      <div className="rad-card p-4">
        <h3 className="mb-3 text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "الطلبات بحسب السبب" : "Requests by reason"}
        </h3>
        {pieSum <= 0 ? (
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar ? "لا بيانات بعد." : "No data yet."}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <PieChart width={148} height={148}>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="label"
                innerRadius={40}
                outerRadius={64}
                strokeWidth={0}
                isAnimationActive
                animationDuration={700}
              >
                {pieData.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "var(--rad-surface2)",
                  border: "1px solid var(--rad-bd)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--rad-tx)",
                }}
              />
            </PieChart>
            <ul className="space-y-1.5 text-sm">
              {pieData.map((d) => (
                <li key={d.key} className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ background: d.color }}
                    aria-hidden
                  />
                  <span className="text-[color:var(--rad-tx2)]">{d.label}</span>
                  <span className="tabular-nums text-[color:var(--rad-tx)]">
                    <bdi dir="ltr">{d.value}</bdi>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="rad-card p-4">
        <h3 className="mb-3 text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "الطلبات خلال 30 يوماً" : "Requests over 30 days"}
        </h3>
        <p className="mb-2 text-xs text-[color:var(--rad-tx2)]">
          {ar
            ? "المتصل: الطلبات · المتقطع: المسترد ($)"
            : "Solid: requests · dashed: refunded ($)"}
        </p>
        <div className="h-44 w-full min-h-[11rem]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--rad-bd)" strokeDasharray="3 3" />
              <XAxis
                dataKey="day"
                tick={{ fill: "var(--rad-tx3)", fontSize: 10 }}
                tickFormatter={(v) => String(v).slice(5)}
                minTickGap={24}
              />
              <YAxis
                yAxisId="left"
                allowDecimals={false}
                tick={{ fill: "var(--rad-tx3)", fontSize: 10 }}
                width={28}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: "var(--rad-tx3)", fontSize: 10 }}
                width={36}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--rad-surface2)",
                  border: "1px solid var(--rad-bd)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--rad-tx)",
                }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="requests"
                name={ar ? "طلبات" : "Requests"}
                stroke="var(--returns-purple-400, #8f7aff)"
                strokeWidth={2}
                dot={false}
                isAnimationActive
                animationDuration={700}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="refunded"
                name={ar ? "مسترد $" : "Refunded $"}
                stroke="var(--returns-champagne, #c9a86a)"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive
                animationDuration={700}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
