
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "../ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Input } from "../ui/input";
import { useAuthStore, Role } from "@/hooks/use-auth-store";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, Lock, Unlock } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { AdminAuthDialog } from "./admin-auth-dialog";
import { cn } from "@/lib/utils";
import { useActionLogStore } from "@/hooks/use-action-log-store";

const formSchema = z.object({
  admin: z.string().min(4, { message: "Password must be at least 4 characters." }).optional(),
  moderator: z.string().min(4, { message: "Password must be at least 4 characters." }).optional(),
});

type PasswordFormValues = z.infer<typeof formSchema>;

const roleColors: Record<Role, string> = {
  moderator: "text-yellow-500",
  admin: "text-red-500",
};

function AdminLocker({ title, onUnlock }: { title: string, onUnlock: () => void }) {
  const { isAdminUnlocked } = useAuthStore();
  return (
    <Button variant="ghost" size="icon" onClick={onUnlock} className="h-6 w-6">
      {isAdminUnlocked ? <Unlock className="text-green-500" /> : <Lock className="text-red-500" />}
       <span className="sr-only">Toggle lock for {title}</span>
    </Button>
  )
}

export function PasswordManagement({ onUnlockRequest }: { onUnlockRequest?: () => void }) {
  const { isInitialized, changePasswordForRole, user, isAdminUnlocked } = useAuthStore();
  const { toast } = useToast();
  const { addActionLog } = useActionLogStore();
  const [isPending, setIsPending] = useState<Role | null>(null);
  const [authDialog, setAuthDialog] = useState<{ isOpen: boolean; roleToChange: Role | null, newPass: string | null }>({ isOpen: false, roleToChange: null, newPass: null });

  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      admin: "••••••••",
      moderator: "••••••••",
    },
  });

  const handleSaveClick = (roleToChange: Role) => {
    const newPassword = form.getValues(roleToChange);

    if (!newPassword || newPassword === '••••••••') {
      form.setError(roleToChange, { message: "Please enter a new password." });
      return;
    }

    const parsed = formSchema.shape[roleToChange].safeParse(newPassword);
    if (!parsed.success) {
      form.setError(roleToChange, { message: parsed.error.issues[0]?.message || "Invalid password." });
      return;
    }
    form.clearErrors(roleToChange);

    if (user?.role !== 'admin') {
        toast({ variant: "destructive", title: "Unauthorized", description: "You do not have permission to perform this action."});
        return;
    }

    setAuthDialog({ isOpen: true, roleToChange, newPass: newPassword });
  };

  const handleAuthorizedSave = async (authorizerPassword?: string) => {
    if (!authDialog.roleToChange || !authDialog.newPass) return;
    
    setIsPending(authDialog.roleToChange);
    try {
      await changePasswordForRole(authDialog.roleToChange, authDialog.newPass, 'admin', authorizerPassword);
      addActionLog(`[admin] Changed password for ${authDialog.roleToChange}.`);
      toast({
        title: "Password Updated",
        description: `The password for ${authDialog.roleToChange} has been updated.`,
      });
      // Reset form field to masked value after successful save
      form.setValue(authDialog.roleToChange, '••••••••');
      form.clearErrors(authDialog.roleToChange);
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "An unexpected error occurred while saving the password.",
      });
    } finally {
      setIsPending(null);
      setAuthDialog({ isOpen: false, roleToChange: null, newPass: null });
    }
  };

  const handleAuthDialogClose = () => {
    setAuthDialog({ isOpen: false, roleToChange: null, newPass: null });
  };


  if (!isInitialized) {
    return (
       <Card className="glassmorphic glowing-border">
          <CardHeader>
             <CardTitle className="font-headline text-primary">System Passwords</CardTitle>
             <CardDescription>Manage passwords for user roles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
          </CardContent>
       </Card>
    )
  }

  const isSaveDisabled = () => {
      if (!!isPending) return true;
      if (user?.role !== 'admin') return true;
      if (!isAdminUnlocked) return true;
      return false;
  }

  const rolesToShow: Role[] = ['admin', 'moderator'];

  const getDescription = () => "Change passwords for Admin and Moderator.";

  return (
    <>
      <Card className="glassmorphic glowing-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-headline text-primary">Manage Passwords</CardTitle>
            <CardDescription>
              {getDescription()}
            </CardDescription>
          </div>
          {user?.role === 'admin' && onUnlockRequest && (
            <AdminLocker title="System Passwords" onUnlock={onUnlockRequest} />
          )}
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form className="space-y-6">
              {rolesToShow.map((role) => (
                <FormField
                  key={role}
                  control={form.control}
                  name={role}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={cn(roleColors[role])}>{role.charAt(0).toUpperCase() + role.slice(1)} Password</FormLabel>
                      <div className="flex items-center gap-2">
                        <FormControl>
                          <Input type="password" {...field} className="glassmorphic" disabled={isSaveDisabled()} />
                        </FormControl>
                        <Button type="button" size="icon" onClick={() => handleSaveClick(role)} disabled={isSaveDisabled()}>
                           {isPending === role ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                           <span className="sr-only">Save {role} password</span>
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </form>
          </Form>
        </CardContent>
      </Card>
      
      <AdminAuthDialog
          open={authDialog.isOpen}
          onOpenChange={(isOpen) => !isOpen && handleAuthDialogClose()}
          onSuccess={handleAuthorizedSave}
      />
    </>
  );
}

    