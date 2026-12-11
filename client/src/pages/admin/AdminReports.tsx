import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Flag, CheckCircle, Ban, Shield, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AdminShowcaseBanner } from "@/components/AdminShowcaseBanner";

const REASON_LABELS: Record<string, string> = {
  harassment: "骚扰行为", fake_profile: "虚假资料", inappropriate_content: "不当内容", spam: "垃圾信息", other: "其他",
};

export default function AdminReports() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  const { data: reports, refetch } = trpc.admin.getAllReports.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  const reviewMutation = trpc.admin.reviewReport.useMutation({
    onSuccess: (_, vars) => { toast.success(vars.banUser ? "用户已封禁" : "举报已处理"); refetch(); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }
  if (!isAuthenticated || user?.role !== "admin") { navigate("/dashboard"); return null; }

  const pendingReports = reports?.filter((r: any) => r.status === "pending") ?? [];
  const resolvedReports = reports?.filter((r: any) => r.status !== "pending") ?? [];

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
              <h1 className="font-bold text-lg leading-tight">举报管理</h1>
              <p className="text-xs text-muted-foreground">{pendingReports.length} 份待处理</p>
            </div>
          </div>
        </div>
      </nav>

      <div className="container max-w-2xl py-6">
        <AdminShowcaseBanner />
        {pendingReports.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold mb-3 text-red-500">待处理举报</h2>
            <div className="space-y-3">
              {pendingReports.map((report: any, i: number) => (
                <motion.div key={report.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="border-red-100">
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2">
                          <Flag className="w-4 h-4 text-red-500" />
                          <span className="text-sm font-semibold">{REASON_LABELS[report.reason] ?? report.reason}</span>
                        </div>
                        <Badge variant="destructive" className="text-xs">待处理</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mb-3 text-xs text-muted-foreground">
                        <span>举报人: #{report.reporterUserId}</span>
                        <span>被举报: #{report.reportedUserId}</span>
                      </div>
                      {report.description && (
                        <p className="text-xs mb-3 p-3 rounded-xl bg-muted/50 text-muted-foreground leading-relaxed">{report.description}</p>
                      )}
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => reviewMutation.mutate({ reportId: report.id, status: "resolved", adminNote: "驳回" })}
                          disabled={reviewMutation.isPending} className="flex-1 h-8 rounded-lg text-xs">
                          <CheckCircle className="w-3.5 h-3.5 mr-1" /> 驳回
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => reviewMutation.mutate({ reportId: report.id, status: "reviewed", adminNote: "警告" })}
                          disabled={reviewMutation.isPending} className="flex-1 h-8 rounded-lg text-xs text-amber-600 border-amber-200">
                          警告
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => reviewMutation.mutate({ reportId: report.id, status: "resolved", banUser: true })}
                          disabled={reviewMutation.isPending} className="flex-1 h-8 rounded-lg text-xs">
                          <Ban className="w-3.5 h-3.5 mr-1" /> 封禁
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {resolvedReports.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold mb-3 text-muted-foreground">已处理举报</h2>
            <div className="space-y-2">
              {resolvedReports.slice(0, 10).map((report: any) => (
                <Card key={report.id}>
                  <CardContent className="pt-3 pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{REASON_LABELS[report.reason] ?? report.reason}</span>
                        <span className="text-xs text-muted-foreground">#{report.reporterUserId} → #{report.reportedUserId}</span>
                      </div>
                      <Badge variant={report.status === "banned" ? "destructive" : "secondary"} className="text-xs">
                        {report.status === "banned" ? "已封禁" : report.status === "warned" ? "已警告" : "已驳回"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {!reports?.length && (
          <Card className="border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              <Flag className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">暂无举报记录</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
