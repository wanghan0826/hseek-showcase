import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Users, Ban, CheckCircle, Shield, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AdminShowcaseBanner } from "@/components/AdminShowcaseBanner";

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  active: { label: "活跃", variant: "default" },
  pending_card: { label: "待审核", variant: "secondary" },
  pending_profile: { label: "待填写", variant: "outline" },
  pending_email: { label: "待验证", variant: "outline" },
  banned: { label: "已封禁", variant: "destructive" },
};

export default function AdminUsers() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  const { data: users, isLoading, refetch } = trpc.admin.getAllUsers.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  const updateStatusMutation = trpc.admin.updateUserStatus.useMutation({
    onSuccess: (_, vars) => { toast.success(vars.status === "banned" ? "用户已封禁" : "状态已更新"); refetch(); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (loading || isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  if (!isAuthenticated || user?.role !== "admin") { navigate("/dashboard"); return null; }

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14 gap-3">
          <button onClick={() => navigate("/admin")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <div>
              <h1 className="font-bold text-lg leading-tight">用户管理</h1>
              <p className="text-xs text-muted-foreground">共 {users?.length ?? 0} 位用户</p>
            </div>
          </div>
        </div>
      </nav>

      <div className="container max-w-2xl py-6">
        <AdminShowcaseBanner />
        {!users?.length ? (
          <Card className="border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <Users className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">暂无用户数据</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {users.map((u: any, i: number) => {
              const statusInfo = STATUS_MAP[u.accountStatus ?? "pending_email"] ?? STATUS_MAP.pending_email;
              return (
                <motion.div key={u.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card>
                    <CardContent className="pt-3 pb-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                            {u.name?.[0]?.toUpperCase() ?? "#"}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{u.name ?? `用户 #${u.id}`}</span>
                              {u.role === "admin" && <Shield className="w-3.5 h-3.5 text-primary" />}
                            </div>
                            <p className="text-xs text-muted-foreground">{u.email ?? "无邮箱"} · #{u.id}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={statusInfo.variant} className="text-xs">{statusInfo.label}</Badge>
                          {u.accountStatus !== "banned" ? (
                            <Button size="sm" variant="ghost" onClick={() => updateStatusMutation.mutate({ userId: u.id, status: "banned" })}
                              disabled={updateStatusMutation.isPending || u.role === "admin"} className="h-7 px-2 text-red-500 hover:text-red-600 hover:bg-red-50">
                              <Ban className="w-3.5 h-3.5" />
                            </Button>
                          ) : (
                            <Button size="sm" variant="ghost" onClick={() => updateStatusMutation.mutate({ userId: u.id, status: "active" })}
                              disabled={updateStatusMutation.isPending} className="h-7 px-2 text-green-500 hover:text-green-600 hover:bg-green-50">
                              <CheckCircle className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
