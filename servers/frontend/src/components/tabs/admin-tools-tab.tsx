
"use client";

import { useState, useEffect } from "react";
import { useStudentStore } from "@/hooks/use-student-store";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "../ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PasswordManagement } from "../dashboard/password-management";
import { Clock, Lock, Unlock } from "lucide-react";
import { getCurrentTime, formatServerDateTime, getServerTimezone, serverNow } from "@/lib/api-client";
import { useActionLogStore } from "@/hooks/use-action-log-store";
import { useAuthStore } from "@/hooks/use-auth-store";
import { RolePasswordDialog } from "../dashboard/role-password-dialog";
import { useLogStore } from "@/hooks/use-log-store";

function AdminLocker({ title, onUnlock }: { title: string, onUnlock: () => void }) {
  const { isAdminUnlocked } = useAuthStore();
  return (
    <Button variant="ghost" size="icon" onClick={onUnlock} className="h-6 w-6">
      {isAdminUnlocked ? <Unlock className="text-green-500" /> : <Lock className="text-red-500" />}
       <span className="sr-only">Toggle lock for {title}</span>
    </Button>
  )
}

function CurrentAppTime() {
  const [time, setTime] = useState(() => serverNow());
  const [timezone, setTimezone] = useState(() => getServerTimezone());

  useEffect(() => {
    getCurrentTime().then(() => {
      setTime(serverNow());
      setTimezone(getServerTimezone());
    }).catch(() => {});

    const timer = setInterval(() => setTime(serverNow()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Card className="glassmorphic glowing-border">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
                <CardTitle className="font-headline text-primary">Application Time</CardTitle>
                <CardDescription>
                    Server timezone: {timezone}
                </CardDescription>
            </div>
            <Clock className="h-6 w-6 text-muted-foreground"/>
        </CardHeader>
        <CardContent>
            <div className="text-3xl font-bold font-mono text-center py-4">
                {formatServerDateTime(time)}
            </div>
        </CardContent>
    </Card>
  )
}

function DebugActions({ onUnlockRequest }: { onUnlockRequest: () => void }) {
  const { actions } = useStudentStore();
  const { toast } = useToast();
  const { addActionLog } = useActionLogStore();
  const { isAdminUnlocked } = useAuthStore();
  
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [actionToConfirm, setActionToConfirm] = useState<'delete-history' | 'delete-students' | 'reset-daily' | null>(null);

  const handleScan = () => {
    // Simulate a random fingerprint scan
    const { students } = useStudentStore.getState();
    if (students.length > 0) {
      const randomStudent = students[Math.floor(Math.random() * students.length)];
      const randomFingerprint = randomStudent.fingerprints[Math.floor(Math.random() * 4)];
      if (randomFingerprint) {
        actions.scanStudent(randomFingerprint);
        addActionLog(`[Admin] Simulated scan for ${randomStudent.name}.`);
        toast({
          title: "Admin Scan Simulated",
          description: `Scanned for ${randomStudent.name}.`,
        });
      } else {
         toast({
            variant: "destructive",
            title: "No fingerprint to scan",
            description: `${randomStudent.name} does not have a registered fingerprint to simulate a scan with`,
         });
      }
    } else {
      toast({
        variant: "destructive",
        title: "No students to scan",
        description: "Please add students before simulating a scan",
      });
    }
  };
  
  const handleRequest = (action: 'delete-history' | 'delete-students' | 'reset-daily') => {
    setActionToConfirm(action);
    setConfirmDialogOpen(true);
  };
  
  const handleConfirmation = () => {
    // For always-auth actions, go to auth dialog. For others, execute directly.
    if (actionToConfirm === 'delete-history' || actionToConfirm === 'delete-students') {
        setConfirmDialogOpen(false);
        setAuthDialogOpen(true);
    } else if (actionToConfirm === 'reset-daily') {
        handleAuthorizedAction();
        setConfirmDialogOpen(false);
    }
  };
  
  const handleAuthorizedAction = async (password?: string) => {
    if (!actionToConfirm) return;
    
    // Close any open dialogs
    setAuthDialogOpen(false);
    setConfirmDialogOpen(false);

    if (actionToConfirm === 'delete-history') {
      await actions.deleteEntireHistory();
      addActionLog('[Admin] Deleted all attendance history');
      toast({
        title: "Attendance History Deleted",
        description: "All historical attendance data has been cleared",
      });
    } else if (actionToConfirm === 'delete-students') {
      await actions.deleteAllStudentData();
      addActionLog('[Admin] Deleted all student data');
      toast({
        title: "All Student Data Deleted",
        description: "All student profiles and related history have been cleared",
      });
    } else if (actionToConfirm === 'reset-daily') {
        await actions.resetDailyData();
        addActionLog('[Admin] Reset daily data');
        toast({
            title: "Daily Data Reset",
            description: "All student statuses have been reset to 'absent'",
        });
    }
    setActionToConfirm(null);
  }

  const getDialogContent = () => {
    switch(actionToConfirm) {
        case 'delete-history':
            return {
                title: "Are you absolutely sure?",
                description: "This will permanently delete all attendance history for every student. This action requires password authorization and cannot be undone."
            };
        case 'delete-students':
             return {
                title: "Are you absolutely sure?",
                description: "This will permanently delete all student profiles and all attendance history. This action requires password authorization and cannot be undone."
            };
        case 'reset-daily':
             return {
                title: "Are you absolutely sure?",
                description: "This will reset all student statuses to 'absent' for the current day. This action cannot be undone."
            };
        default:
            return { title: '', description: '' };
    }
  }
  
  const { title, description } = getDialogContent();
  const authAction = actionToConfirm === 'delete-history' || actionToConfirm === 'delete-students';

  return (
    <>
    <Card className="glassmorphic glowing-border">
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle className="font-headline text-primary">Debug Actions</CardTitle>
                <CardDescription>
                Tools to test and debug application functionality
                </CardDescription>
            </div>
              <AdminLocker title="Debug Actions" onUnlock={onUnlockRequest} />
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">Simulate Fingerprint Scan</h3>
                    <p className="text-sm text-muted-foreground">Trigger a scan for a random student</p>
                </div>
                <Button onClick={handleScan} disabled={!isAdminUnlocked}>Simulate Scan</Button>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                    <h3 className="font-semibold">Reset Daily Data</h3>
                    <p className="text-sm text-muted-foreground">Reset all students to `absent` for today</p>
                </div>
                <Button variant="secondary" onClick={() => handleRequest('reset-daily')} disabled={!isAdminUnlocked}>Reset Data</Button>
            </div>
             <div className="flex items-center justify-between p-4 border border-destructive/50 rounded-lg">
                <div>
                    <h3 className="font-semibold text-destructive">Delete All Student Data</h3>
                    <p className="text-sm text-muted-foreground">Permanently delete all students and their history</p>
                </div>
                <Button variant="destructive" onClick={() => handleRequest('delete-students')}>Delete Data</Button>
            </div>
            <div className="flex items-center justify-between p-4 border border-destructive/50 rounded-lg">
                <div>
                    <h3 className="font-semibold text-destructive">Delete All Attendance History</h3>
                    <p className="text-sm text-muted-foreground">Permanently delete all historical attendance records</p>
                </div>
                <Button variant="destructive" onClick={() => handleRequest('delete-history')}>Delete History</Button>
            </div>
        </CardContent>
    </Card>
    <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent className="glassmorphic glowing-border">
            <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>
                {description}
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setActionToConfirm(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmation}>
              {authAction ? 'Continue to Authorization' : 'Continue'}
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
      <RolePasswordDialog
         role="admin"
         open={authDialogOpen}
         onOpenChange={(isOpen) => {
           if (!isOpen) {
             setAuthDialogOpen(false);
             setActionToConfirm(null);
           }
         }}
         onSuccess={handleAuthorizedAction}
         title="Admin Authorization Required"
         description="This is a highly destructive action, Please enter the Admin password to confirm"
       />
    </>
  );
}


// Global handler clears filters on tab change; no per-tab cleanup here.

export function AdminToolsTab() {
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const { isAdminUnlocked, unlockAdminMode, lockAdminMode } = useAuthStore();
  const { addLog } = useLogStore();
  const { addActionLog } = useActionLogStore();
  const { toast } = useToast();

  const handleUnlockRequest = () => {
    if (isAdminUnlocked) {
      lockAdminMode();
      addActionLog("[Admin] Locked admin mode");
      toast({ title: "Admin Mode Locked", description: "Sensitive actions are now disabled" });
    } else {
      setIsAuthDialogOpen(true);
    }
  }

  const handleUnlockAttempt = async (password: string) => {
    const success = await unlockAdminMode(password);
    if(success) {
      addActionLog("[Admin] Unlocked admin mode");
      toast({ title: "Admin Mode Unlocked", description: "Sensitive actions are now enabled" });
      setIsAuthDialogOpen(false);
    } else {
      addLog("Failed admin authorization attempt.");
      toast({ variant: "destructive", title: "Authorization Failed", description: "Incorrect Admin password" });
      return false;
    }
    return true;
  }

  return (
    <>
      <div className="space-y-4">
        <CurrentAppTime />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <PasswordManagement onUnlockRequest={handleUnlockRequest} />
            <DebugActions onUnlockRequest={handleUnlockRequest} />
        </div>
      </div>

      <RolePasswordDialog
        role="admin"
        open={isAuthDialogOpen}
        onOpenChange={setIsAuthDialogOpen}
        onSuccess={async (password) => {
          if (password) {
            const success = await unlockAdminMode(password);
            if (success) {
              addActionLog("[Admin] Unlocked admin mode");
              toast({ title: "Admin Mode Unlocked", description: "Sensitive actions are now enabled" });
              setIsAuthDialogOpen(false);
              return true;
            } else {
              addLog("Failed admin authorization attempt");
              return false;
            }
          }
          return true;
        }}
        title="Admin Authorization"
        description="Enter the Admin password to unlock sensitive controls"
        isUnlockAttempt={true}
      />
    </>
  );
}
