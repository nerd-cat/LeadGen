import React from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface Point {
  date: string;
  status?: string;
  on_time?: number;
  late?: number;
  absent?: number;
  arrival_minutes?: number | null;
  arrival_local?: string | null;
  checkInTime?: string | null;
  check_in_time?: string | null;
}

function minutesToHHMM(mins: number) {
  const hh = Math.floor(mins / 60).toString().padStart(2, '0');
  const mm = (mins % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatCheckInToHHMM(input?: string | null) {
  if (!input) return null;
  const match = String(input).match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh > 23 || mm > 59) return null;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function arrivalMinutesFromPoint(point: Point) {
  if (typeof point.arrival_minutes === 'number' && Number.isFinite(point.arrival_minutes)) {
    return point.arrival_minutes;
  }
  const hhmm = formatCheckInToHHMM(point.arrival_local || point.checkInTime || point.check_in_time);
  if (!hhmm) return null;
  const [hh, mm] = hhmm.split(':').map(Number);
  return hh * 60 + mm;
}

function statusOf(point: Point) {
  return String(point.status || (point.on_time ? 'on time' : point.late ? 'late' : point.absent ? 'absent' : '')).trim().toLowerCase().replace('_', ' ');
}

function statusColorOf(status: string, statusColors: Record<string, string>) {
  return statusColors[status] || 'hsl(var(--muted-foreground))';
}

export default function MiniTrendChart({ points, statusColors }: { points: Point[]; statusColors: Record<string, string> }) {
  const sorted = [...(points || [])].sort((a, b) => a.date.localeCompare(b.date));
  const dayLabels = sorted.map((p) => ({ ...p, day: Number(String(p.date).slice(8, 10)) }));

  const withMinutes = dayLabels.map((p) => {
    const isAbsent = !!p.absent || statusOf(p) === 'absent';
    return { ...p, isAbsent, arrivalMinutes: isAbsent ? null : arrivalMinutesFromPoint(p) };
  });

  const numericValues = withMinutes
    .map((p) => p.arrivalMinutes)
    .filter((v): v is number => v !== null);

  const rawMin = numericValues.length ? Math.min(...numericValues) : 420;
  const rawMax = numericValues.length ? Math.max(...numericValues) : 540;
  const domainMin = Math.max(0, Math.floor((rawMin - 20) / 30) * 30);
  const domainMax = Math.max(domainMin + 30, Math.ceil((rawMax + 20) / 30) * 30);
  const absentBaseline = domainMin + (domainMax - domainMin) * 0.05;

  const plotted = withMinutes.map((p) => ({
    ...p,
    plot_minutes: p.arrivalMinutes,
    absent_plot: p.isAbsent ? absentBaseline : null,
  }));

  const absentColor = statusColors['absent'] || 'hsl(var(--destructive))';
  // Replay the single left-to-right sweep whenever the plotted data changes.
  const revealKey = plotted.map((p) => `${p.date}:${p.plot_minutes ?? ''}:${p.absent_plot ?? ''}`).join('|');

  return (
    <div className="w-full h-full flex flex-col" style={{ color: 'var(--muted-foreground-high)' }}>
      <div className="flex-1 min-h-0 w-full">
        <motion.div
          key={revealKey}
          initial={{ clipPath: 'inset(0% 100% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          transition={{ duration: 0.65, ease: [0.4, 0, 0.2, 1] }}
          className="w-full h-full"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={plotted} margin={{ top: 8, right: 10, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'currentColor', fontSize: 11 }}
                tickFormatter={(value: string) => String(value).slice(8)}
                tickMargin={6}
                minTickGap={20}
              />
              <YAxis
                domain={[domainMin, domainMax]}
                tickCount={5}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'currentColor', fontSize: 11 }}
                tickFormatter={(v) => minutesToHHMM(Number(v))}
                width={44}
              />
              <Tooltip
                content={({ active, label }) => {
                  if (!active || !label) return null;
                  const data = plotted.find((p) => p.date === label);
                  if (!data) return null;
                  const status = statusOf(data) || 'Unknown';
                  const color = statusColorOf(status, statusColors);
                  const arrival = data.isAbsent
                    ? null
                    : (formatCheckInToHHMM(data.arrival_local || data.checkInTime || data.check_in_time)
                      ?? (data.arrivalMinutes !== null ? minutesToHHMM(data.arrivalMinutes) : null));
                  return (
                    <div className="glassmorphic rounded-md p-2 space-y-1 text-sm text-card-foreground shadow-md">
                      <div className="font-medium">{data.date}</div>
                      <div style={{ color }}>Status: <span className="font-semibold">{status}</span></div>
                      {arrival ? (
                        <div style={{ color }}>Arrival: {arrival}</div>
                      ) : null}
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="plot_minutes"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                connectNulls={false}
                isAnimationActive={false}
                dot={(props: any) => {
                  const p = props.payload as (typeof plotted)[number];
                  return (
                    <circle
                      key={`dot-${p.date}`}
                      cx={props.cx}
                      cy={props.cy}
                      r={3.5}
                      fill={statusColorOf(statusOf(p), statusColors)}
                      stroke="hsl(var(--background))"
                      strokeWidth={1}
                    />
                  );
                }}
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
              <Line
                dataKey="absent_plot"
                stroke="none"
                connectNulls={false}
                isAnimationActive={false}
                legendType="none"
                tooltipType="none"
                dot={(props: any) => {
                  const p = props.payload as (typeof plotted)[number];
                  if (props.value === null || props.value === undefined) {
                    return <g key={`absent-${p.date}`} />;
                  }
                  return (
                    <circle
                      key={`absent-${p.date}`}
                      cx={props.cx}
                      cy={props.cy}
                      r={3}
                      fill={absentColor}
                      stroke="none"
                    />
                  );
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
      <div className="flex items-center justify-center gap-4 pt-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusColors['on time'] || 'hsl(var(--chart-2))' }} />
          On Time
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusColors['late'] || 'hsl(var(--chart-3))' }} />
          Late
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: absentColor }} />
          Absent
        </span>
      </div>
    </div>
  );
}
