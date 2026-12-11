// 简化版 AdminMatching - 用于调试
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Loader2, ArrowLeft, Shield } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export default function AdminMatchingSimple() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const [runMatchingConfirm, setRunMatchingConfirm] = useState(false);

  // 获取匹配预览
  const {
    data: previewData,
    isLoading: previewLoading,
    refetch: refetchPreview,
    error: previewError,
  } = trpc.match.previewMatching.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  // 执行匹配
  const runMatchingMutation = trpc.match.runMatching.useMutation({
    onSuccess: (data) => {
      toast.success(`匹配完成！共生成 ${data.matchCount} 对匹配`);
      refetchPreview();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "admin") {
    navigate("/dashboard");
    return null;
  }

  // 显示错误信息
  if (previewError) {
    return (
      <div className="min-h-screen bg-background p-8">
        <h1 className="text-2xl font-bold text-red-600">API 错误</h1>
        <pre className="mt-4 p-4 bg-red-50 rounded">{JSON.stringify(previewError, null, 2)}</pre>
      </div>
    );
  }

  // 显示原始数据
  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/admin")}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <h1 className="font-bold text-lg">AI匹配管理 (调试版)</h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="container max-w-6xl py-8">
        {previewLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>原始数据</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs bg-muted p-4 rounded overflow-auto max-h-96">
                  {JSON.stringify(previewData, null, 2)}
                </pre>
              </CardContent>
            </Card>

            {previewData?.preview && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>基本信息</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="p-4 bg-blue-50 rounded">
                      <p className="text-2xl font-bold">{previewData.preview.totalUsers ?? 0}</p>
                      <p className="text-xs text-muted-foreground">报名用户</p>
                    </div>
                    <div className="p-4 bg-primary/10 rounded">
                      <p className="text-2xl font-bold">{previewData.preview.expectedMatches ?? 0}</p>
                      <p className="text-xs text-muted-foreground">预期匹配数</p>
                    </div>
                    <div className="p-4 bg-emerald-50 rounded">
                      <p className="text-2xl font-bold">{previewData.preview.averageScore ?? 0}%</p>
                      <p className="text-xs text-muted-foreground">平均契合度</p>
                    </div>
                    <div className="p-4 bg-amber-50 rounded">
                      <p className="text-2xl font-bold">{previewData.preview.highScoreMatches ?? 0}</p>
                      <p className="text-xs text-muted-foreground">高分匹配(≥80)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex gap-3">
              <Button
                onClick={() => setRunMatchingConfirm(true)}
                disabled={runMatchingMutation.isPending}
                size="lg"
              >
                执行匹配
              </Button>
              <Button variant="outline" onClick={() => refetchPreview()} size="lg">
                刷新
              </Button>
            </div>

            {runMatchingConfirm && (
              <Card className="mt-6">
                <CardContent className="pt-6">
                  <p className="mb-4">确定要执行匹配吗？</p>
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={() => setRunMatchingConfirm(false)}>
                      取消
                    </Button>
                    <Button
                      onClick={() => {
                        runMatchingMutation.mutate({ location: 'shenzhen' });
                        setRunMatchingConfirm(false);
                      }}
                      disabled={runMatchingMutation.isPending}
                    >
                      {runMatchingMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      确认
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
