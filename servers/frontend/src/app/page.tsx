
"use client";

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { DashboardLayout } from '@/components/dashboard/dashboard-layout';
import { Header } from '@/components/dashboard/header';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { AttendanceTable } from '@/components/dashboard/attendance-table';
import { RfidScanner } from '@/components/dashboard/rfid-scanner';
import { AttendanceCharts } from '@/components/dashboard/attendance-charts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from '@/hooks/use-auth-store';
import { useStudentStore } from '@/hooks/use-student-store';
import { useUIStateStore } from '@/hooks/use-ui-state-store';
import { useLogStore } from '@/hooks/use-log-store';
import { useActionLogStore } from '@/hooks/use-action-log-store';
import { Skeleton } from '@/components/ui/skeleton';
import { syncClient } from '@/lib/sync-client';
import { getStudentByIdAction } from '@/app/actions';
import { shrinkStudentForList, getStudentId, parseDate } from '@/lib/utils';
import { getServerToday, getServerTodayKey } from '@/lib/api-client';

// Dynamically import heavy tab components
const AttendanceHistoryTab = dynamic(() => import('@/components/tabs/attendance-history-tab').then(mod => mod.AttendanceHistoryTab), {
  loading: () => null,
});
const ManualAttendanceTab = dynamic(() => import('@/components/tabs/manual-attendance-tab').then(mod => mod.ManualAttendanceTab), {
  loading: () => <Skeleton className="h-[400px] w-full" />,
});
const ManagePrefectsTab = dynamic(() => import('@/components/tabs/manage-prefects-tab').then(mod => mod.ManagePrefectsTab), {
  loading: () => <Skeleton className="h-[400px] w-full" />,
});
const AdminToolsTab = dynamic(() => import('@/components/tabs/admin-tools-tab').then(mod => mod.AdminToolsTab), {
  loading: () => <Skeleton className="h-[400px] w-full" />,
});
const ServerTab = dynamic(() => import('@/components/tabs/server-tab').then(mod => mod.ServerTab), {
  loading: () => <Skeleton className="h-[400px] w-full" />,
});


export default function Home() {
  const { user } = useAuthStore();
  const actions = useStudentStore(state => state.actions)!;
  const { activeTab, setActiveTab } = useUIStateStore();
  const { fetchAndSetStudents, getCurrentAppTime, setSelectedDate } = actions;
  const isAdmin = user?.role === 'admin';
  const isModerator = user?.role === 'moderator';
  const [appDay, setAppDay] = useState('');
  const appDayRef = useRef('');

  const { initialize: initializeAuthLogs } = useLogStore();
  const { initialize: initializeActionLogs } = useActionLogStore();

  useEffect(() => {
    initializeAuthLogs();
    initializeActionLogs();

    const init = async () => {
      await getCurrentAppTime();
      const today = getServerToday();
      const todayKey = getServerTodayKey();
      appDayRef.current = todayKey;
      setAppDay(todayKey);
      setSelectedDate(today);
    };

    init();
    
    // Initialize application data
    
    // Refresh events are handled via long-polling or explicit triggers.
    
    // Debounced, event-driven staleness: on data change request a snapshot refresh
    let dataChangeTimer: number | null = null;
    const debouncedRefresh = () => {
        if (dataChangeTimer) window.clearTimeout(dataChangeTimer);
      dataChangeTimer = window.setTimeout(() => {
        actions.refreshCurrentView!();
        dataChangeTimer = null;
      }, 300);
    };

    const onDataChanged = async (payload: any) => {
      try {
        const type = payload?.type;
        const data = payload?.data || {};

        if ((type === 'scan' || type === 'student_updated' || type === 'student_added') && data?.studentId) {
          try {
            const student = await getStudentByIdAction(String(data.studentId));
            if (student) {
              const sid = getStudentId(student);
              if (sid) {
                actions.applyRealtimeUpdate!({ op: 'upsert', student_id: sid, fields: shrinkStudentForList(student), server_ts: Date.now() });
              }
            }
            return;
          } catch (e) {
            console.warn('Incremental fetch failed, falling back to full refresh', e);
          }
        }

        debouncedRefresh();
      } catch (e) {
        console.error('onDataChanged handler error', e);
        debouncedRefresh();
      }
    };

    // Prefer higher-level sync events; also handle raw 'data_changed' for parity
    const syncListener = (event: string, payload?: any) => {
      try {
        if (event === 'data_changed') {
          onDataChanged(payload);
          return;
        }

        if (event === 'student_summary') {
          const sid = payload?.studentId;
          const summary = payload?.summary;
          if (sid && summary) {
            actions.updateStudentSummaries([{ studentId: String(sid), summary }]);
          }
          return;
        }

        if (event === 'students_refreshed' || event === 'all_summaries' || event === 'attendance_updated') {
          debouncedRefresh();
          return;
        }
      } catch (e) {
        console.error('syncListener error', e);
      }
    };

    syncClient.on(syncListener);

    // Note: tab visibility / beforeunload handlers removed per request.

    const dayCheckIntervalId = setInterval(async () => {
        await getCurrentAppTime();
        const currentAppDay = getServerTodayKey();
        if (currentAppDay !== appDayRef.current) {
            appDayRef.current = currentAppDay;
            setAppDay(currentAppDay);
        }
    }, 60000);

    return () => {
      clearInterval(dayCheckIntervalId);
      try { syncClient.off(syncListener); } catch (e) {}
    };
  }, []);

  useEffect(() => {
    if (!appDay) return;
    setSelectedDate(parseDate(appDay));
  }, [appDay, setSelectedDate]);

  const handleTabChange = (value: string) => {
    actions.resetToDefault?.();
    setActiveTab(value);
  };

  return (
    <DashboardLayout>
      <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
        <Header />
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <div className="w-full overflow-x-auto">
            <TabsList>
              <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
              <TabsTrigger value="attendance-history">Attendance History</TabsTrigger>
              {isAdmin && <TabsTrigger value="manual-attendance">Manual Attendance Marking</TabsTrigger>}
              {(isAdmin || isModerator) && <TabsTrigger value="manage-prefects">Manage Prefects</TabsTrigger>}
              {isAdmin && <TabsTrigger value="server">Server</TabsTrigger>}
              {isAdmin && <TabsTrigger value="admin-tools">Admin Tools</TabsTrigger>}
            </TabsList>
          </div>
          <TabsContent value="dashboard" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <StatsCards />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
              <div className="lg:col-span-4">
                <AttendanceTable />
              </div>
              <div className="lg:col-span-3 flex flex-col gap-4">
                 <AttendanceCharts />
                 <RfidScanner />
              </div>
            </div>
          </TabsContent>
          <TabsContent value="attendance-history">
            <AttendanceHistoryTab />
          </TabsContent>
          {isAdmin && (
            <TabsContent value="manual-attendance">
              <ManualAttendanceTab />
            </TabsContent>
          )}
          {(isAdmin || isModerator) && (
            <TabsContent value="manage-prefects">
              <ManagePrefectsTab />
            </TabsContent>
          )}
           {isAdmin && (
            <TabsContent value="server">
              <ServerTab />
            </TabsContent>
          )}
           {isAdmin && (
            <TabsContent value="admin-tools">
              <AdminToolsTab />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
