
"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useUIStateStore } from "@/hooks/use-ui-state-store";
import { Pie, PieChart, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LineChart as RechartsLineChart, Line } from "recharts";
import { Search, X, Calendar as CalendarIcon, FilterX, LineChart } from "lucide-react";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useStudentStore } from "@/hooks/use-student-store";
import type { AttendanceStatus, Student } from "@/lib/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Input } from "../ui/input";
// Use `useStudentStore`'s reactive lists instead of importing module-level arrays
import { Button } from "../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Calendar } from "../ui/calendar";
import { MonthYearSelector } from "../ui/month-year-selector";
import { getAttendanceAggregate, getAttendanceTrend, getServerToday } from "@/lib/api-client";
import { syncClient } from "@/lib/sync-client";
import { cn, parseDate, getStudentId, formatDateKey } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS: Record<AttendanceStatus, string> = {
  "on time": "hsl(var(--chart-2))",
  late: "hsl(var(--chart-3))",
  absent: "hsl(var(--destructive))",
  weekend: "hsl(var(--muted-foreground))",
};



const renderCustomizedLabel = ({ cx, cy, midAngle, outerRadius, percent, payload, index }: any) => {
  // Avoid rendering labels for very small slices (costly and noisy)
  if (!percent || percent < 0.03) return null;

  const RADIAN = Math.PI / 180;
  const sin = Math.sin(-midAngle * RADIAN);
  const cos = Math.cos(-midAngle * RADIAN);
  // Move the elbow and labels further out for a larger, thicker donut
  const sx = cx + (outerRadius + 12) * cos;
  const sy = cy + (outerRadius + 12) * sin;
  const mx = cx + (outerRadius + 48) * cos;
  const my = cy + (outerRadius + 48) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 46;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g className={`attendance-pie-label attendance-pie-label-${index}`}>
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={payload.fill} fill="none" strokeWidth={2.4} />
      <text x={ex + (cos >= 0 ? 1 : -1) * 18} y={ey} textAnchor={textAnchor} fill="hsl(var(--foreground))" dy={-10} style={{ fontSize: 16, fontWeight: 700 }}>{`${payload.name}`}</text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 18} y={ey} dy={14} textAnchor={textAnchor} fill="hsl(var(--muted-foreground))" style={{ fontSize: 16, fontWeight: 600 }}>
        {`${(Math.round(percent * 100 * 10) / 10).toFixed(1)}%`}
      </text>
    </g>
  );
};

const chartVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, y: direction * 8 }),
  center: { opacity: 1, y: 0 },
  exit: (direction: number) => ({ opacity: 0, y: direction * -8 }),
};

const getSliceOffset = (data: { value: number }[], index: number, shift = 12) => {
  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0);
  if (total <= 0 || !data[index]) return { dx: 0, dy: 0 };
  const before = data.slice(0, index).reduce((sum, d) => sum + Math.max(0, d.value), 0);
  const midAngle = ((before + Math.max(0, data[index].value) / 2) / total) * 360;
  const rad = -midAngle * (Math.PI / 180);
  return { dx: shift * Math.cos(rad), dy: shift * Math.sin(rad) };
};

const isMonthWithinRange = (month: Date) => {
  // backend 'month' aggregate covers last ~30 days ending today; consider month has possible data if it overlaps last 30 days
  const today = getServerToday();
  const thirtyDaysAgo = getServerToday();
  thirtyDaysAgo.setDate(today.getDate() - 29);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  return monthEnd >= thirtyDaysAgo && monthStart <= today;
};

const computeMonthHasDataFromPoints = (points: any[], month: Date) => {
  if (!points || points.length === 0) return false;
  const startIso = formatDateKey(new Date(month.getFullYear(), month.getMonth(), 1));
  const endIso = formatDateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  for (const p of points) {
    const label = p.label || p.date || p[0];
    if (!label) continue;
    // labels are often YYYY-MM-DD for month/week ranges
    if (typeof label === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(label)) {
      if (label >= startIso && label <= endIso) {
        // determine if this point contains any attendance (counts or percent)
        const hasCount = (p.on_time || p.late || p.absent) && ((p.on_time||0) + (p.late||0) + (p.absent||0) > 0);
        const hasPercent = typeof p.percent === 'number' ? (p.percent > 0) : false;
        if (hasCount || hasPercent) return true;
      }
    }
  }
  return false;
};

export function AttendanceHistoryTab() {
  const { students, actions, searchQuery, gradeFilter, classFilter, roleFilter, statusFilter, isLoading, availableGrades, availableClasses, availableRoles } = useStudentStore(
    (state: any) => ({
      students: state.students,
      actions: state.actions,
      searchQuery: state.searchQuery,
      gradeFilter: state.gradeFilter,
      classFilter: state.classFilter,
      roleFilter: state.roleFilter,
      statusFilter: state.statusFilter,
      isLoading: state.isLoading,
      availableGrades: state.availableGrades,
      availableClasses: state.availableClasses,
      availableRoles: state.availableRoles,
    })
  );
  const { setSearchQuery, setGradeFilter, setClassFilter, setRoleFilter, setStatusFilter, selectStudent, setSelectedDate, fetchAndSetStudents } = actions;
  const clearFilters = () => useStudentStore.getState().actions.clearFilters();

  const selectedDate = useStudentStore((state: any) => state.selectedDate);

  // Synchronize displayedMonth with selectedDate when it changes (e.g. from clearFilters)
  useEffect(() => {
    if (selectedDate) {
      // Create a new Date object to avoid reference issues, and set to start of month
      // to avoid potential issues with different days in the same month triggering fetches.
      const d = new Date(selectedDate);
      setDisplayedMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!useStudentStore.getState().selectedDate) {
      setSelectedDate(getServerToday());
    }
  }, [setSelectedDate]);

  // Refetch when any filter changes
  useEffect(() => {
    fetchAndSetStudents();
  }, [searchQuery, gradeFilter, classFilter, roleFilter, statusFilter, selectedDate, fetchAndSetStudents]);

  // Global handler clears filters on tab change; no per-tab cleanup here.

  const [activeIndex, setActiveIndex] = useState(-1);

  const activeTab = useUIStateStore(state => state.activeTab);
  const { setActiveTab } = useUIStateStore();
  // Local toggle to show inline line-graph instead of pie+bar
  const [showLineGraph, setShowLineGraph] = useState(false);
  const [chartDirection, setChartDirection] = useState(1);
  // Visibility and websocket-driven refreshes are handled centrally in `page.tsx`.

  // `availableGrades` is provided by the student store (derived from DB)

  // Displayed month for the popover calendar (controls month navigation independent of selectedDate)
  const [displayedMonth, setDisplayedMonth] = useState<Date>(selectedDate ? new Date(selectedDate) : getServerToday());
  const [monthHasData, setMonthHasData] = useState<boolean | null>(null); // null = unknown/loading
  const [fetchError, setFetchError] = useState<boolean>(false);
  const [monthPoints, setMonthPoints] = useState<any[] | null>(null);
  const [monthAggregate, setMonthAggregate] = useState<any | null>(null);
  const [dayAggregate, setDayAggregate] = useState<any | null>(null);

  const onPieClick = useCallback((data: any, index: number, event?: any) => {
    event?.stopPropagation();
    setActiveIndex(index);
  }, [setActiveIndex]);

  const onContainerClick = (e: React.MouseEvent) => {
    // Only reset if clicking on empty space in the chart area
    const target = e.target as HTMLElement;
    if (target.closest('.recharts-pie-sector') === null &&
        target.closest('.recharts-legend-item') === null &&
        !target.closest('.recharts-tooltip-wrapper')) {
      setActiveIndex(-1);
    }
  };

  const handleBarClick = (data: any) => {
    if (data && data.activePayload && data.activePayload.length > 0) {
      const gradeString = data.activePayload[0].payload.grade;
      const grade = gradeString.replace('Grade ', '');

      if (grade === gradeFilter) {
        setGradeFilter("all");
      } else {
        setGradeFilter(grade);
      }
      // Removed automatic scrolling to avoid jumping the UI when users
      // interact with the grade bar chart.
    } else {
      setGradeFilter("all");
    }
  };

  type AttendanceDatum = { name: string; value: number; color: string; percent: number };
  const attendanceData = useMemo<AttendanceDatum[]>(() => {
    // Rely entirely on server-provided day aggregate. Do NOT fabricate
    // values client-side or fall back to month aggregates.
    if (dayAggregate && dayAggregate.pie) {
      const p = dayAggregate.pie;
      const totalStudents = Number(p.studentCount || 0);
      const onTimeVal = Number(p.onTimeDays ?? p.on_time_days ?? p.on_time ?? p.onTime ?? 0);
      const lateVal = Number(p.lateDays ?? p.late_days ?? p.late ?? 0);
      const absentVal = Number(p.absentDays ?? p.absent_days ?? p.absent ?? (totalStudents - (onTimeVal + lateVal)));

      return [
        { name: "On Time", value: onTimeVal, color: COLORS["on time"], percent: totalStudents > 0 ? (onTimeVal / totalStudents) : 0 },
        { name: "Late", value: lateVal, color: COLORS.late, percent: totalStudents > 0 ? (lateVal / totalStudents) : 0 },
        { name: "Absent", value: absentVal, color: COLORS.absent, percent: totalStudents > 0 ? (absentVal / totalStudents) : 0 },
      ];
    }

    // No authoritative day aggregate -> render no slices (UI should show empty state)
    return [];
  }, [dayAggregate]);

  // Use API/derived `attendanceData` directly so Recharts handles animation

  const selectedStatus = activeIndex !== -1 ? attendanceData[activeIndex]?.name.toLowerCase() as AttendanceStatus : null;

  // Per-slice outward offsets exposed as CSS variables so selecting a slice
  // animates via CSS transitions without changing Recharts' chart props (which
  // would restart the pie sweep and hide the labels).
  const pieSliceVars = useMemo(() => {
    const vars: Record<string, string> = {};
    attendanceData.forEach((_, index) => {
      const { dx, dy } = getSliceOffset(attendanceData, index);
      vars[`--pie-slice-${index}-dx`] = `${dx.toFixed(2)}px`;
      vars[`--pie-slice-${index}-dy`] = `${dy.toFixed(2)}px`;
    });
    return vars as React.CSSProperties;
  }, [attendanceData]);

  type GradeBarDatum = { grade: string; onTime: number; late: number; absent: number; onTimeCount: number; lateCount: number; absentCount: number };
  const gradeWiseStatusData = useMemo<GradeBarDatum[]>(() => {
    // Helper to normalize server gradeBars to the UI shape
    const normalize = (arr: any[] = []) => arr.map((g: any) => ({
      grade: `${g.grade}`.startsWith('Grade') ? g.grade : g.grade,
      onTime: g.onTime || 0,
      late: g.late || 0,
      absent: g.absent || 0,
      onTimeCount: g.onTimeCount || 0,
      lateCount: g.lateCount || 0,
      absentCount: g.absentCount || 0,
    })).map((gb:any) => ({
      grade: `Grade ${gb.grade}`,
      onTime: gb.onTime,
      late: gb.late,
      absent: gb.absent,
      onTimeCount: gb.onTimeCount,
      lateCount: gb.lateCount,
      absentCount: gb.absentCount,
    }));

    // Only use the authoritative day-level `gradeBars`. Do not fall back
    // to month aggregates or compute client-side equivalents.
    let base: GradeBarDatum[] = [];
    if (dayAggregate && Array.isArray(dayAggregate.gradeBars) && dayAggregate.gradeBars.length > 0) {
      base = normalize(dayAggregate.gradeBars);
    } else {
      base = [];
    }

    // Ensure grades render from smallest (top) to largest (bottom).
    // Extract numeric portion from labels like "Grade 1" and sort ascending.
    const extractNum = (g: string) => {
      const m = String(g).match(/(\d+)/);
      return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
    };
    base.sort((a, b) => extractNum(a.grade) - extractNum(b.grade));

    // When a specific status filter is active, hide grades with zero count for that status
    const sf = (statusFilter || 'all').toLowerCase();
    if (sf === 'all') return base;
    const countKey = sf === 'on time' || sf === 'ontime' ? 'onTimeCount' : (sf === 'late' ? 'lateCount' : (sf === 'absent' ? 'absentCount' : null));
    if (!countKey) return base;

    return base.filter((g) => Number((g as any)[countKey] || 0) > 0);
  }, [dayAggregate, monthAggregate, classFilter, roleFilter, statusFilter]);

  // Use API/derived `gradeWiseStatusData` directly so Recharts handles animation

  // Compute DayPicker modifiers from server-provided month points.

  // Compute DayPicker modifiers from server-provided month points.
  const calendarModifiers = useMemo(() => {
    if (!monthPoints || monthPoints.length === 0) return {};
    const onTime: Date[] = [];
    const late: Date[] = [];
    const absent: Date[] = [];
    const startIso = formatDateKey(new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), 1));
    const endIso = formatDateKey(new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 0));
    for (const p of monthPoints) {
      const label = p.label || p.date || p[0];
      if (!label || typeof label !== 'string') continue;
      if (label < startIso || label > endIso) continue;
      try {
        const d = parseDate(label);
        if (p.on_time && (p.on_time > 0)) onTime.push(d);
        if (p.late && (p.late > 0)) late.push(d);
        if (p.absent && (p.absent > 0)) absent.push(d);
        if ((p.percent || 0) > 0) {
          if (!p.on_time && !p.late) onTime.push(d);
        }
      } catch (e) {
        continue;
      }
    }
    return { onTime, late, absent } as any;
  }, [monthPoints, displayedMonth]);
  const fetchTimerRef = useRef<number | null>(null);



  // Control popover open state so we can intercept Radix outside events
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState<boolean>(false);
  const monthPickerNodeRef = useRef<HTMLElement | null>(null);

  // When the popover opens, reset the loading state. We do NOT perform a
  // quick backend check here — the `MonthYearSelector` component emits the
  // authoritative `month-no-data` event which we listen for instead.
  useEffect(() => {
    if (calendarOpen) {
      // Show the current month each time the popover is opened
      setDisplayedMonth(getServerToday());
      setMonthHasData(null);
      setFetchError(false);
    }
  }, [calendarOpen]);

  const fetchMonthAggregate = useCallback(async (month: Date) => {
    // Debounce rapid month navigation
    if (fetchTimerRef.current) window.clearTimeout(fetchTimerRef.current);
    return new Promise<void>((resolve) => {
      fetchTimerRef.current = window.setTimeout(async () => {
        // If a quick-check already marked the month as having data,
        // keep the calendar visible while we fetch the full aggregate.
        setMonthHasData((cur) => (cur === true ? true : null)); // loading unless already true
        setFetchError(false);
            try {
              const monthStr = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;

              // Always fetch the full aggregate here — do not rely on a
              // cached boolean. The selector emits quick events that we
              // use to toggle the UI immediately, but we still perform
              // the authoritative aggregate fetch for accuracy.

              // Otherwise fetch full aggregate/trend from the backend
              const resp = await getAttendanceTrend({ month: monthStr, grade: gradeFilter || 'all', classFilter: classFilter || undefined, roleFilter: roleFilter || undefined });
              const normalizedPoints = resp?.points ?? resp?.data ?? [];
              setMonthPoints(normalizedPoints);
              setMonthAggregate(resp ?? null);
              const has = computeMonthHasDataFromPoints(normalizedPoints, month);
              setMonthHasData(has);
              // No caching: nothing to clear here — aggregate result will
              // directly update `monthHasData` and `monthPoints`.
              setFetchError(false);
            } catch (err) {
              console.warn('attendance aggregate fetch failed', err);
              setFetchError(true);
              // Do NOT override `monthHasData` here. The month selector
              // issues quick client events (`month-has-data`) which are
              // authoritative for whether a calendar should be shown.
            }
        resolve();
      }, 250);
    });
  }, [gradeFilter, classFilter, roleFilter]);

  const fetchDayAggregate = useCallback(async (date: Date | null) => {
    if (!date) {
      setDayAggregate(null);
      return;
    }
    try {
      const iso = formatDateKey(date);
      const resp = await getAttendanceAggregate({ start: iso, end: iso, grade: gradeFilter || 'all', classFilter: classFilter || undefined, roleFilter: roleFilter || undefined });
      setDayAggregate(resp ?? null);
    } catch (e) {
      console.warn('day aggregate fetch failed', e);
      setDayAggregate(null);
    }
  }, [gradeFilter, classFilter, roleFilter]);

  // Listen for client-only quick-notifications from the month selector.
  // The selector dispatches a `month-no-data` CustomEvent when it detects
  // the backend explicitly reports no data for a selected month. Only
  // react if the event's month matches our currently displayed month.
  useEffect(() => {
    const monthStr = `${displayedMonth.getFullYear()}-${String(displayedMonth.getMonth() + 1).padStart(2, '0')}`;

    const noHandler = (ev: Event) => {
      try {
        const detail = (ev as CustomEvent)?.detail || {};
        if (detail && typeof detail.month === 'string') {
          // If the selector reports no data for the month currently
          // displayed, clear points/aggregate and show the no-data placeholder.
          if (detail.month === monthStr) {
            setMonthPoints([]);
            setMonthAggregate(null);
            setMonthHasData(false);
          }
        }
      } catch (e) {
        // ignore
      }
    };

    const yesHandler = (ev: Event) => {
      try {
        const detail = (ev as CustomEvent)?.detail || {};
        if (detail && typeof detail.month === 'string') {
          if (detail.month === monthStr) {
            // Immediately show the calendar while we fetch the full aggregate
            setMonthHasData(true);
            // Re-fetch aggregate for the current month now that we know data exists
            fetchMonthAggregate(displayedMonth);
          }
        }
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener('month-no-data', noHandler as EventListener);
    window.addEventListener('month-has-data', yesHandler as EventListener);
    return () => {
      window.removeEventListener('month-no-data', noHandler as EventListener);
      window.removeEventListener('month-has-data', yesHandler as EventListener);
    };
  }, [displayedMonth, fetchMonthAggregate]);

  // Run fetch whenever displayedMonth or any filter changes
  useEffect(() => {
    // Only attempt server fetch if the month overlaps the backend's month window; otherwise we can compute that it's likely empty
    if (!isMonthWithinRange(displayedMonth)) {
      // Month is out of the backend's typical aggregate window — leave
      // the state as "unknown/loading" so we don't forcibly render the
      // "No Data" placeholder. The month selector's quick-check or the
      // full aggregate fetch will update this state when appropriate.
      setMonthHasData(null);
      setFetchError(false);
      return;
    }
    let mounted = true;
    (async () => {
      await fetchMonthAggregate(displayedMonth);
      if (!mounted) return;
    })();
    const onDataChanged = (payload?: any) => fetchMonthAggregate(displayedMonth);
    const onSummaryUpdate = () => fetchMonthAggregate(displayedMonth);
    const syncListener = (event: string, payload?: any) => {
      try {
        if (event === 'data_changed') return onDataChanged(payload);
        if (event === 'summary_update' || event === 'all_summaries' || event === 'students_refreshed') return onSummaryUpdate();
      } catch (e) {
        onSummaryUpdate();
      }
    };
    try { syncClient.on(syncListener); } catch (e) {}
    return () => {
      mounted = false;
      try { syncClient.off(syncListener); } catch (e) {}
    };
  }, [displayedMonth, fetchMonthAggregate]);

  // Fetch day-level aggregate when selectedDate (the calendar pick) changes
  useEffect(() => {
    fetchDayAggregate(selectedDate || null);
  }, [selectedDate, fetchDayAggregate]);

  const filteredStudentsForTable = useMemo(() => {
    if (!selectedStatus) return students;
    return students.filter((student: Student) => student.status === selectedStatus);
  }, [students, selectedStatus]);

  // Keep the status dropdown and the pie chart selection in sync (two-way)
  useEffect(() => {
    // statusFilter -> pie selection
    if (!attendanceData || attendanceData.length === 0) {
      setActiveIndex(-1);
      return;
    }

    if (!statusFilter || statusFilter === 'all') {
      setActiveIndex(-1);
      return;
    }

    const idx = attendanceData.findIndex((d) => d.name.toLowerCase() === statusFilter.toLowerCase());
    setActiveIndex(idx >= 0 ? idx : -1);
  }, [statusFilter, attendanceData]);

  useEffect(() => {
    // pie selection -> statusFilter
    if (activeIndex === -1) {
      setStatusFilter(null);
      return;
    }
    const s = attendanceData[activeIndex]?.name?.toLowerCase();
    if (s) setStatusFilter(s);
  }, [activeIndex, attendanceData]);

  const lineGraphData = useMemo(() => {
    return (monthPoints || []).map((p: any) => {
      const label = p.label || p.date || p[0] || '';
      const studentCount = Number((p.studentCount ?? p.student_count ?? ((p.on_time || 0) + (p.late || 0) + (p.absent || 0))) || 0);
      const onTimePct = studentCount > 0 ? ((Number(p.on_time || 0) / studentCount) * 100) : (typeof p.on_time_percent === 'number' ? p.on_time_percent : (p.percent || 0));
      const latePct = studentCount > 0 ? ((Number(p.late || 0) / studentCount) * 100) : (typeof p.late_percent === 'number' ? p.late_percent : 0);
      const absentPct = studentCount > 0 ? ((Number(p.absent || 0) / studentCount) * 100) : (typeof p.absent_percent === 'number' ? p.absent_percent : 0);
      return { date: label, onTimePct: Number(onTimePct), latePct: Number(latePct), absentPct: Number(absentPct) };
    });
  }, [monthPoints]);

  const percentageFormatter = (value: number) => `${(Math.round(value * 100 * 10) / 10).toFixed(1)}%`;

  const GradeTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;
    const p = payload[0]?.payload || {};
    const total = (p.onTimeCount || 0) + (p.lateCount || 0) + (p.absentCount || 0);
    return (
      <div className="rounded-lg border border-white/15 p-3 bg-glass/30 text-foreground shadow-2xl backdrop-blur-2xl">
        <div className="font-bold mb-1 text-base text-foreground">{label}</div>

        <div className="flex justify-between items-center gap-4 py-1 text-sm">
          <div className="font-medium" style={{ color: COLORS['on time'] }}>On Time</div>
          <div className="font-medium" style={{ color: COLORS['on time'] }}>{p.onTimeCount || 0}</div>
        </div>

        <div className="flex justify-between items-center gap-4 py-1 text-sm">
          <div className="font-medium" style={{ color: COLORS.late }}>Late</div>
          <div className="font-medium" style={{ color: COLORS.late }}>{p.lateCount || 0}</div>
        </div>

        <div className="flex justify-between items-center gap-4 py-1 text-sm">
          <div className="font-medium" style={{ color: COLORS.absent }}>Absent</div>
          <div className="font-medium" style={{ color: COLORS.absent }}>{p.absentCount || 0}</div>
        </div>

        <div className="border-t border-border/40 mt-2 pt-2">
          <div className="flex justify-between items-center gap-4 text-sm">
              <div className="text-muted-foreground font-medium">Total</div>
              <div className="text-muted-foreground font-medium">{total}</div>
          </div>
        </div>
      </div>
    );
  };


  return (
    <div className="space-y-4">
      <AnimatePresence mode="wait" custom={chartDirection} initial={false}>
        {showLineGraph ? (
          <motion.div
            key="trend"
            custom={chartDirection}
            variants={chartVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
            transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
          >
          <Card className="glassmorphic glowing-border col-span-1 lg:col-span-2">
            <CardHeader>
              <CardTitle className="font-headline text-primary">Attendance Trend</CardTitle>
              <CardDescription>Daily attendance percentages for the selected month</CardDescription>
            </CardHeader>
            <CardContent className="h-[420px] w-full">
              <div className="h-full">
                <ResponsiveContainer>
                  <RechartsLineChart
                    data={lineGraphData}
                    margin={{ left: 12, right: 24, top: 20, bottom: 20 }}
                  >
                    <XAxis dataKey="date" tickFormatter={(d) => String(d).slice(5)} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis domain={[0, 100]} tickFormatter={(v) => `${Math.round(Number(v))}%`} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="rounded-lg border border-white/15 p-3 bg-glass/30 shadow-2xl backdrop-blur-2xl">
                              <div className="text-xs text-muted-foreground mb-1">{label}</div>
                              <div className="space-y-1">
                                {payload.map((entry: any, index: number) => (
                                  <div key={index} className="flex items-center gap-2 text-sm font-medium" style={{ color: entry.stroke }}>
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.stroke }} />
                                    <span>{entry.name}:</span>
                                    <span>{Number(entry.value).toFixed(1)}%</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="onTimePct" name="On Time" stroke={COLORS['on time']} strokeWidth={2} dot={false} isAnimationActive={true} animationDuration={650} animationEasing="ease-out" />
                    <Line type="monotone" dataKey="latePct" name="Late" stroke={COLORS.late} strokeWidth={2} dot={false} isAnimationActive={true} animationDuration={650} animationEasing="ease-out" />
                    <Line type="monotone" dataKey="absentPct" name="Absent" stroke={COLORS.absent} strokeWidth={2} dot={false} isAnimationActive={true} animationDuration={650} animationEasing="ease-out" />
                  </RechartsLineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          </motion.div>
        ) : (
          <motion.div
            key="breakdown"
            custom={chartDirection}
            variants={chartVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
            transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
          >
        <Card className="glassmorphic glowing-border">
          <CardHeader className="pb-2">
            <CardTitle className="font-headline text-primary">Attendance Breakdown</CardTitle>
            <CardDescription>
                Overview for {selectedDate ? format(selectedDate, "PPP") : "today"}. Click a slice to filter the list
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] w-full" onClick={onContainerClick}>
            <div
              className="attendance-pie-chart h-full"
              data-active-index={activeIndex}
              style={pieSliceVars}
            >
              <ResponsiveContainer>
                <PieChart margin={{ top: 30, right: 30, bottom: 30, left: 30 }}>
                  <Pie
                    data={attendanceData}
                    cx="50%"
                    cy="60%"
                    innerRadius={100}
                    outerRadius={130}
                    dataKey="value"
                    onClick={onPieClick}
                    className="cursor-pointer outline-none"
                    rootTabIndex={-1}
                    labelLine={false}
                    label={renderCustomizedLabel}
                    isAnimationActive={true}
                    animationDuration={650}
                    animationBegin={0}
                    animationEasing="ease-out"
                  >
                    {attendanceData.map((entry: any, index: number) => (
                      <Cell
                        key={`cell-${index}`}
                        className={`attendance-pie-slice attendance-pie-slice-${index}`}
                        fill={entry.color}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="glassmorphic glowing-border">
            <CardHeader>
              <CardTitle className="font-headline text-primary">Section wise Presence</CardTitle>
              <CardDescription>Percentage of students on time, late, and absent for each grade on the selected date</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[350px] w-full">
                <div className="h-full">
                  <ResponsiveContainer>
                    <BarChart data={gradeWiseStatusData} layout="vertical" margin={{ top: 20, right: 30, left: 20, bottom: 5 }} onClick={handleBarClick} className="cursor-pointer">
                      <XAxis type="number" domain={[0, 1]} tickFormatter={percentageFormatter} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="grade" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        content={<GradeTooltip />}
                        cursor={{ fill: "hsla(var(--muted), 0.5)" }}
                        itemStyle={{ textTransform: 'capitalize' }}
                        separator=": "
                      />
                      <Legend />
                      <Bar dataKey="onTime" name="On Time" stackId="a" fill={COLORS["on time"]} isAnimationActive={true} animationDuration={650} animationBegin={0} animationEasing="ease-out" />
                      <Bar dataKey="late" name="Late" stackId="a" fill={COLORS["late"]} isAnimationActive={true} animationDuration={650} animationBegin={0} animationEasing="ease-out" />
                      <Bar dataKey="absent" name="Absent" stackId="a" fill={COLORS["absent"]} isAnimationActive={true} animationDuration={650} animationBegin={0} animationEasing="ease-out" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </CardContent>
          </Card>
          </motion.div>
        )}
      </AnimatePresence>

        <Card className="glassmorphic glowing-border">
          <CardHeader className="relative">
                <CardTitle className="font-headline text-primary capitalize">
                     {selectedStatus ? `${selectedStatus} Students` : `All Students`}
                </CardTitle>
                 <CardDescription>
                    A list of students based on the selected filters, Click a student to view details
                </CardDescription>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setChartDirection(showLineGraph ? -1 : 1);
                    setShowLineGraph((s) => !s);
                  }}
                  aria-label="Toggle line graph"
                  className="absolute right-3 top-3 z-20"
                >
                  <LineChart className="h-5 w-5 text-muted-foreground" />
                </Button>
            </CardHeader>
            <CardContent>
              <div>
                <div className="flex flex-wrap gap-2 w-full mb-4">
                <div className="relative flex-grow min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                    placeholder="Search by name, phone, WhatsApp or email"
                    className="pl-9 pr-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
                        onClick={() => setSearchQuery('')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                </div>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                    <Button
                        variant={"outline"}
                        className={cn(
                        "w-full sm:w-[240px] justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                        )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-auto p-0"
                      onPointerDownOutside={(e: any) => {
                        // If the pointerdown that would dismiss the popover started
                        // inside the month-picker node, prevent Radix from closing.
                        const target = e?.target as Node | null;
                        if (monthPickerNodeRef.current && target && monthPickerNodeRef.current.contains(target)) {
                          e.preventDefault();
                          return;
                        }
                        // Otherwise, close the popover
                        setCalendarOpen(false);
                      }}
                    >
                    <div className="p-2">
                      <MonthYearSelector
                        displayedMonth={displayedMonth}
                        onMonthChange={setDisplayedMonth}
                        showYearSelector={true}
                        disableFutureMonths={true}
                        onMonthPickerMount={(n) => (monthPickerNodeRef.current = n)}
                        onMonthPickerOpenChange={setMonthPickerOpen}
                      />

                      {/* Choose UI: if we know the month has data, always show the calendar first.
                          Otherwise show error skeleton, loading placeholder, or no-data message. */}
                      <div className={cn(
                        "relative min-w-[280px] min-h-[280px] transition-[filter] duration-200",
                        monthPickerOpen && "blur-[8px]"
                      )}>
                        <AnimatePresence initial={false}>
                          {monthHasData === true ? (
                            <motion.div
                              key="calendar"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                              className="absolute inset-0 [&_button]:transition-colors [&_button]:duration-200"
                            >
                              <Calendar
                                mode="single"
                                month={displayedMonth}
                                onMonthChange={(m) => setDisplayedMonth(m)}
                                selected={selectedDate}
                                onSelect={(date) => setSelectedDate(date)}
                                classNames={{ nav: 'hidden', caption: 'hidden' }}
                                modifiers={calendarModifiers}
                                modifiersClassNames={{ onTime: 'day-on-time', late: 'day-late', absent: 'day-absent' }}
                                disabled={(date) => {
                                  const isOutOfRange = date > getServerToday() || date < new Date("2000-01-01");
                                  const day = date.getDay();
                                  const isWeekend = day === 0 || day === 6;
                                  return isOutOfRange || isWeekend;
                                }}
                                initialFocus
                                weekStartsOn={1}
                              />
                            </motion.div>
                          ) : monthHasData === false ? (
                            <motion.div
                              key="no-data"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-muted-foreground rounded-md border border-white/10 bg-glass/15 backdrop-blur-xl"
                            >
                              <div className="text-lg font-semibold mb-2">No Data Available</div>
                              <div className="text-sm">There is no attendance data for this month</div>
                            </motion.div>
                          ) : (
                            <motion.div
                              key="loading"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                              className="absolute inset-0"
                            >
                              <Skeleton className="h-full w-full" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                    </PopoverContent>
                </Popover>
                <Select value={statusFilter || 'all'} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[160px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="on time">On Time</SelectItem>
                    <SelectItem value="late">Late</SelectItem>
                    <SelectItem value="absent">Absent</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={gradeFilter} onValueChange={setGradeFilter}>
                <SelectTrigger className="w-full sm:w-[140px]">
                    <SelectValue placeholder="Filter by grade" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Grades</SelectItem>
                    {availableGrades.map((grade: string) => (
                        <SelectItem key={grade} value={grade}>Grade {grade}</SelectItem>
                    ))}
                </SelectContent>
                </Select>
                <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger className="w-full sm:w-[140px]">
                    <SelectValue placeholder="Filter by class" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                  {(availableClasses || []).map((c: string) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
                </Select>
                 <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filter by role" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Roles</SelectItem>
                        <SelectItem value="none">No Role</SelectItem>
                        {(availableRoles || []).map((role: string) => (
                          <SelectItem key={role} value={role}>{role}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                    <div className="ml-auto flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          // Clear global filters in the store
                          useStudentStore.getState().actions.clearFilters();
                          // Reset pie selection local state
                            setActiveIndex(-1);
                            // Reset new local status filter as well
                            setStatusFilter(null);
                        }}
                        aria-label="Clear filters"
                      >
                        <FilterX className="h-5 w-5 text-muted-foreground" />
                      </Button>


                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Showing {filteredStudentsForTable.length} {filteredStudentsForTable.length === 1 ? 'student' : 'students'}
                </p>
            <div className="h-[645px] overflow-y-auto rounded-md border border-border/40">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <Table>
                      <TableHeader className="sticky top-0 z-10 bg-glass/25 backdrop-blur-xl">
                          <TableRow className="hover:bg-transparent">
                              <TableHead>Name</TableHead>
                              <TableHead>Grade</TableHead>
                              <TableHead>Class</TableHead>
                              <TableHead>Status</TableHead>
                          </TableRow>
                      </TableHeader>
                      <TableBody>
                            {filteredStudentsForTable.length > 0 ? (
                              filteredStudentsForTable.map((student: Student, i: number) => {
                                const sid = getStudentId(student);
                                const status = (student.status || 'unknown').toLowerCase();
                                return (
                                <TableRow key={sid ?? i} onClick={() => selectStudent(student)} className="cursor-pointer border-border/40 hover:bg-muted/60 transition-colors duration-200 ease-in-out">
                                  <TableCell className="font-medium">{student.name}</TableCell>
                                  <TableCell>{student.grade}</TableCell>
                                  <TableCell>{student.className}</TableCell>
                                  <TableCell>
                                    <span className="capitalize font-medium" style={{ color: COLORS[status as AttendanceStatus] || 'hsl(var(--muted-foreground))' }}>
                                      {status}
                                    </span>
                                  </TableCell>
                                </TableRow>
                                );
                              })
                            ) : (
                              <TableRow>
                                  <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                                      No matches found
                                  </TableCell>
                              </TableRow>
                          )}
                      </TableBody>
                  </Table>
                )}
            </div>
        </CardContent>
       </Card>
    </div>
  );
}
