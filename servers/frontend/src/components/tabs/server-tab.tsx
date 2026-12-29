"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "../ui/button";
import { useToast } from "@/hooks/use-toast";
import { Server, Activity, Database, Wifi } from "lucide-react";
import { ActionLog } from "../dashboard/action-log";
import { AuthLog } from "../dashboard/auth-log";
import { BackupManagement } from "../dashboard/backup-management";
import { cn } from "@/lib/utils";
// Use HTTP polling for server connection counts

export function ServerTab() {
  const { toast } = useToast();
  const [serverStatus, setServerStatus] = useState<'online' | 'offline'>('online');
  const [totalConnections, setTotalConnections] = useState<number | null>(null);
  const [authenticatedConnections, setAuthenticatedConnections] = useState<number | null>(null);

  // Global handler clears filters on tab change; no per-tab cleanup needed here.

  const handleCheckStatus = async () => {
    try {
      const resp = await fetch('/api/health');
      const online = resp.ok;
      setServerStatus(online ? 'online' : 'offline');
      toast({
        variant: online ? 'default' : 'destructive',
        title: "Server Status",
        description: `Server is currently ${online ? 'online' : 'offline'}.`,
      });
    } catch {
      setServerStatus('offline');
      toast({ variant: "destructive", title: "Server Status", description: "Could not reach the backend server." });
    }
  };

  useEffect(() => {
    let mounted = true;
    const fetchCounts = async () => {
      try {
        const resp = await fetch('/api/server/connections');
        if (!resp.ok) return;
        const data = await resp.json();
        if (!mounted) return;
        if (data && data.success) {
          setTotalConnections(data.total ?? 0);
          setAuthenticatedConnections(data.authenticated ?? 0);
        }
      } catch (e) {
        // ignore network errors; keep existing state
      }
    };
    fetchCounts();
    const interval = setInterval(fetchCounts, 5000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Server Status</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", serverStatus === 'online' ? 'text-emerald-500' : 'text-destructive')}>
              {serverStatus === 'online' ? 'Online' : 'Offline'}
            </div>
            <p className="text-xs text-muted-foreground">
              {serverStatus === 'online' ? 'Backend responding' : 'Backend unreachable'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Connections</CardTitle>
            <Wifi className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalConnections === null ? '-' : totalConnections}</div>
            <p className="text-xs text-muted-foreground">
              {authenticatedConnections === null ? 'HTTP long-poll connections' : `${authenticatedConnections} authenticated`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Backend Health</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", serverStatus === 'online' ? 'text-emerald-500' : 'text-destructive')}>
              {serverStatus === 'online' ? 'Healthy' : 'Unavailable'}
            </div>
            <p className="text-xs text-muted-foreground">
              {serverStatus === 'online' ? 'API responding' : 'API unreachable'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ActionLog />
        <AuthLog />
      </div>

      <BackupManagement />

      <Card>
        <CardHeader>
          <CardTitle>Server Management</CardTitle>
          <CardDescription>Administrative controls for server operations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={handleCheckStatus} variant="outline">
              <Activity className="h-4 w-4 mr-2" />
              Check Status
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}