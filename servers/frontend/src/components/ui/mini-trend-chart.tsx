import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, LabelList } from 'recharts';

interface Point { date: string; status?: string; on_time?: number; late?: number; absent?: number; arrival_minutes?: number | null; arrival_local?: string | null; checkInTime?: string | null; check_in_time?: string | null }

function minutesToHHMM(mins: number) {
  const hh = Math.floor(mins / 60).toString().padStart(2, '0');
  const mm = (mins % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatCheckInToHHMM(input?: string | null) {
  if (!input) return null;
  // If already in HH:MM or H:MM format, normalize to HH:MM
  const hhmmMatch = input.match(/^(\d{1,2}):(\d{2})/);
  if (hhmmMatch) {
    const hh = hhmmMatch[1].padStart(2, '0');
    const mm = hhmmMatch[2];
    return `${hh}:${mm}`;
  }

  // Attempt to parse ISO timestamp or other parsable date string
  const maybeTs = Date.parse(input);
  if (!isNaN(maybeTs)) {
    const d = new Date(maybeTs);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  return null;
}

export default function MiniTrendChart({ points, statusColors }: { points: Point[]; statusColors: Record<string,string> }) {
  // Sort by date - only school days with attendance records are included
  const sorted = [...(points || [])].sort((a,b) => a.date.localeCompare(b.date));
  const dayLabels = sorted.map(p => {
    const d = new Date(p.date + 'T00:00:00');
    return { ...p, day: d.getDate() };
  });

  const numericValues = dayLabels.map(p => (typeof p.arrival_minutes === 'number' ? p.arrival_minutes : NaN)).filter(v => !isNaN(v));
  const minVal = numericValues.length ? Math.min(...numericValues) : 480; // default 08:00
  const maxVal = numericValues.length ? Math.max(...numericValues) : 540; // default 09:00

  // If there are records without arrival minutes (e.g. absent), assign
  // them a sentinel plotting value slightly earlier than the earliest
  // arrival so they are visible on the chart as markers.
  const absentMarker = Math.max(0, minVal - 45);

  const plotted = dayLabels.map(p => {
    const hasArrival = typeof p.arrival_minutes === 'number' && !isNaN(p.arrival_minutes as any);
    const isAbsent = !!p.absent;
    return {
      ...p,
      plot_minutes: hasArrival ? p.arrival_minutes : (isAbsent ? absentMarker : NaN),
    };
  });

  return (
    <div className="w-full h-full" style={{ color: 'var(--muted-foreground-high)', paddingLeft: 0, marginLeft: 0, overflow: 'visible' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={plotted} margin={{ top: 5, right: 5, left: -15, bottom: -5 }}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.08} stroke="var(--border)" />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'currentColor', fontSize: 12 }}
          />
          <YAxis
            domain={[Math.max(0, minVal - 60), maxVal + 15]}
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'currentColor', fontSize: 12 }}
            tickFormatter={(v) => (isNaN(Number(v)) ? '' : minutesToHHMM(Number(v)))}
          />
          <Tooltip
            contentStyle={{ background: 'var(--popover)', borderRadius: 6, border: '1px solid var(--border)' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length > 0) {
                const data = payload[0].payload as Point & { day: number };
                // Prefer the API-provided `status` string when available; otherwise
                // fall back to flag fields.
                const rawStatus = (data.status && String(data.status)) || (data.on_time ? 'on time' : data.late ? 'late' : data.absent ? 'absent' : 'Unknown');
                const status = String(rawStatus);
                const statusKey = status.toLowerCase();
                let statusColor = 'hsl(var(--muted-foreground))';
                if (statusKey.includes('on')) statusColor = statusColors['on time'] || 'hsl(var(--chart-2))';
                else if (statusKey.includes('late')) statusColor = statusColors['late'] || 'hsl(var(--chart-3))';
                else if (statusKey.includes('absent')) statusColor = statusColors['absent'] || 'hsl(var(--destructive))';

                // Derive a single raw arrival string from API fields and strictly
                // format it to HH:MM. If formatting fails, do not show arrival.
                let arrivalTime: string | null = null;
                const arrivalTimeRaw = (data.checkInTime || data.check_in_time || data.arrival_local) ? String((data.checkInTime || data.check_in_time || data.arrival_local)) : null;
                if (arrivalTimeRaw) {
                  arrivalTime = formatCheckInToHHMM(arrivalTimeRaw);
                }

                return (
                  <div className="glassmorphic rounded-md p-2 space-y-1 text-sm text-card-foreground shadow-md">
                    <div className="font-medium">Day {data.day}</div>
                    <div style={{ color: statusColor }}>Status: <span className="font-semibold">{status}</span></div>
                    {(!data.absent && arrivalTime) ? (
                      <div style={{ color: statusColor }}>Arrival: {arrivalTime}</div>
                    ) : null}
                  </div>
                );
              }
              return null;
            }}
          />
          <Line
            type="monotone"
            dataKey="plot_minutes"
            stroke={statusColors['on time'] || 'hsl(var(--chart-2))'}
            strokeWidth={2}
            dot={(props: any) => {
              const p = props.payload as Point;
              const key = p.status || (p.on_time ? 'on time' : p.late ? 'late' : p.absent ? 'absent' : '');
              const fill = statusColors[key] || 'hsl(var(--muted-foreground))';
              return <circle cx={props.cx} cy={props.cy} r={3} fill={fill} stroke="none" />;
            }}
            connectNulls={false}
            isAnimationActive={true}
          />

        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
