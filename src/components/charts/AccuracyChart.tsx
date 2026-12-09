import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RAI } from "@/components/rai/ui";

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border px-3 py-2 text-xs" style={{ background: "rgba(255,255,255,0.95)", borderColor: RAI.line, boxShadow: "0 12px 30px -14px rgba(35,40,80,0.45)" }}>
      <div className="font-semibold" style={{ color: RAI.inkSoft }}>{label}</div>
      <div className="font-extrabold" style={{ color: RAI.blue }}>{payload[0].value}% accuracy</div>
    </div>
  );
};

export function AccuracyChart({ data }: { data: { date: string; accuracy: number }[] }) {
  const gid = useId().replace(/:/g, "");
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`accFill-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={RAI.blue} stopOpacity={0.3} />
              <stop offset="100%" stopColor={RAI.sky} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(31,36,64,0.08)" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: RAI.inkSoft }} stroke={RAI.line} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: RAI.inkSoft }} stroke={RAI.line} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="accuracy" stroke={RAI.blue} strokeWidth={2} fill={`url(#accFill-${gid})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
