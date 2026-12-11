import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { AdminShowcaseBanner } from "@/components/AdminShowcaseBanner";
import {
  Heart,
  Users,
  Shield,
  FileCheck,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Plus,
  Zap,
  Loader2,
  ChevronRight,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  X,
  Check,
  CalendarDays,
  Timer,
  Sparkles,
  Eye,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// 格式化日期显示
function formatDate(dateStr: string | Date | null | undefined) {
  if (!dateStr) return "未设置";
  const date = new Date(dateStr);
  return date.toLocaleString("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 格式化完整日期（用于 datetime-local 输入框，返回本地时间格式 YYYY-MM-DDTHH:mm）
function formatDateTimeLocal(dateStr: string | Date | null | undefined) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// 获取状态颜色
function getStatusColor(status: string) {
  switch (status) {
    case "open":
      return "bg-green-100 text-green-700 border-green-200";
    case "processing":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "ready":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "completed":
      return "bg-gray-100 text-gray-700 border-gray-200";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

// 获取状态文字
function getStatusText(status: string) {
  switch (status) {
    case "open":
      return "报名中";
    case "processing":
      return "匹配中";
    case "ready":
      return "待释放";
    case "completed":
      return "已完成";
    default:
      return status;
  }
}

export default function AdminDashboard() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  const { data: stats, isLoading: statsLoading } = trpc.admin.getStats.useQuery(
    undefined,
    {
      enabled: isAuthenticated && user?.role === "admin",
    }
  );

  const {
    data: cycles,
    isLoading: cyclesLoading,
    refetch: refetchCycles,
  } = trpc.match.getAllCycles.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  const createCycleMutation = trpc.match.createCycle.useMutation({
    onSuccess: () => {
      toast.success("新匹配周期已创建");
      refetchCycles();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const runMatchingMutation = trpc.match.runMatching.useMutation({
    onSuccess: () => {
      toast.success("匹配算法已执行，结果已生成");
      refetchCycles();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const releaseResultsMutation = trpc.match.releaseResults.useMutation({
    onSuccess: () => {
      toast.success("匹配结果已释放，用户现在可以查看");
      refetchCycles();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const updateCycleMutation = trpc.match.updateCycle.useMutation({
    onSuccess: () => {
      toast.success("周期已更新");
      setEditingCycle(null);
      refetchCycles();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const deleteCycleMutation = trpc.match.deleteCycle.useMutation({
    onSuccess: () => {
      toast.success("周期已删除");
      refetchCycles();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  // 编辑状态
  const [editingCycle, setEditingCycle] = useState<{
    id: number;
    weekLabel: string;
    optInStartAt: string;
    optInEndAt: string;
    dropAt: string;
    status: string;
  } | null>(null);

  const [deleteConfirmCycle, setDeleteConfirmCycle] = useState<number | null>(
    null
  );
  
  const [runMatchingConfirm, setRunMatchingConfirm] = useState(false);

  if (loading || statsLoading || cyclesLoading) {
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

  // 找到当前活跃周期
  const currentCycle = cycles?.find(c => c.status === "open");
  const latestCycle = cycles?.[0];
  const displayCycle = currentCycle || latestCycle;

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <h1 className="font-bold text-lg">管理后台</h1>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/cards")}
              className="text-xs"
            >
              <FileCheck className="w-3.5 h-3.5 mr-1" /> 审核
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/reports")}
              className="text-xs"
            >
              <AlertTriangle className="w-3.5 h-3.5 mr-1" /> 举报
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/users")}
              className="text-xs"
            >
              <Users className="w-3.5 h-3.5 mr-1" /> 用户
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/announcements")}
              className="text-xs"
            >
              <Zap className="w-3.5 h-3.5 mr-1" /> 通知
            </Button>
          </div>
        </div>
      </nav>

      <div className="container max-w-5xl py-8">
        <AdminShowcaseBanner />
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-1">数据概览</h2>
          <p className="text-sm text-muted-foreground">Hseek 平台运营数据</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: "总用户数",
              value: stats?.totalUsers ?? 0,
              icon: Users,
              color: "text-blue-500",
              bg: "bg-blue-50",
            },
            {
              label: "待审核",
              value: stats?.pendingCards ?? 0,
              icon: FileCheck,
              color: "text-amber-500",
              bg: "bg-amber-50",
            },
            {
              label: "总匹配数",
              value: stats?.totalMatches ?? 0,
              icon: Heart,
              color: "text-primary",
              bg: "bg-primary/10",
            },
            {
              label: "待处理举报",
              value: stats?.pendingReports ?? 0,
              icon: AlertTriangle,
              color: "text-red-500",
              bg: "bg-red-50",
            },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4 pb-4">
                <div
                  className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center mb-3`}
                >
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Current Cycle Status Card */}
        <div className="mb-6">
          <Card className="border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-primary" />
                  当前匹配周期状态
                </CardTitle>
                {displayCycle && (
                  <Badge className={getStatusColor(displayCycle.status)}>
                    {getStatusText(displayCycle.status)}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {displayCycle ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">周期</p>
                      <p className="text-lg font-semibold">
                        {displayCycle.weekLabel}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">状态</p>
                      <p className="font-medium">
                        {getStatusText(displayCycle.status)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="text-muted-foreground mb-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> 报名开始
                      </p>
                      <p className="font-medium">
                        {formatDate(displayCycle.optInStartAt)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="text-muted-foreground mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> 报名截止
                      </p>
                      <p className="font-medium">
                        {formatDate(displayCycle.optInEndAt)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="text-muted-foreground mb-1 flex items-center gap-1">
                        <Timer className="w-3 h-3" /> 结果发布
                      </p>
                      <p className="font-medium">
                        {formatDate(displayCycle.dropAt)}
                      </p>
                    </div>
                  </div>

                  {displayCycle.status === "open" && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <p className="text-sm text-green-700">
                        当前周期开放中，用户可以报名参与匹配
                      </p>
                    </div>
                  )}

                  {displayCycle.status !== "open" && !currentCycle && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <p className="text-sm text-amber-700">
                        当前没有开放的匹配周期，用户无法报名。请创建新周期。
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CalendarDays className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="text-muted-foreground mb-4">暂无匹配周期</p>
                  <p className="text-sm text-muted-foreground/70 mb-4">
                    创建第一个匹配周期，让用户可以报名参与
                  </p>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => createCycleMutation.mutate({ location: 'shenzhen' })}
                  disabled={createCycleMutation.isPending}
                  variant="outline"
                  className="rounded-xl"
                >
                  {createCycleMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  创建新周期
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/admin/matching")}
                  className="rounded-xl"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  匹配预览
                </Button>
                
                {/* 根据周期状态显示不同按钮 */}
                {displayCycle?.status === "open" && (
                  <Button
                    onClick={() => setRunMatchingConfirm(true)}
                    disabled={runMatchingMutation.isPending}
                    className="rounded-xl"
                  >
                    {runMatchingMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Zap className="w-4 h-4 mr-2" />
                    )}
                    执行匹配算法
                  </Button>
                )}
                
                {displayCycle?.status === "ready" && (
                  <Button
                    onClick={() => releaseResultsMutation.mutate({ location: 'shenzhen' })}
                    disabled={releaseResultsMutation.isPending}
                    className="rounded-xl bg-green-600 hover:bg-green-700"
                  >
                    {releaseResultsMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Check className="w-4 h-4 mr-2" />
                    )}
                    释放匹配结果
                  </Button>
                )}
                
                {displayCycle?.status === "completed" && (
                  <Button
                    disabled
                    variant="outline"
                    className="rounded-xl"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    本期已结束
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* All Cycles List */}
        <div className="mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                周期管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cycles && cycles.length > 0 ? (
                <div className="space-y-3">
                  {cycles.map((cycle, index) => (
                    <div
                      key={cycle.id}
                      className={`p-4 rounded-xl border transition-all ${
                        cycle.status === "open"
                          ? "border-green-200 bg-green-50/30"
                          : "border-border hover:border-primary/30"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground w-8">
                            #{cycles.length - index}
                          </span>
                          <span className="font-semibold">
                            {cycle.weekLabel}
                          </span>
                          <Badge className={getStatusColor(cycle.status)}>
                            {getStatusText(cycle.status)}
                          </Badge>
                          {cycle.status === "open" && (
                            <span className="text-xs text-green-600 flex items-center gap-1">
                              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                              进行中
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() =>
                              setEditingCycle({
                                id: cycle.id,
                                weekLabel: cycle.weekLabel,
                                optInStartAt: formatDateTimeLocal(
                                  cycle.optInStartAt
                                ),
                                optInEndAt: formatDateTimeLocal(
                                  cycle.optInEndAt
                                ),
                                dropAt: formatDateTimeLocal(cycle.dropAt),
                                status: cycle.status,
                              })
                            }
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            onClick={() => setDeleteConfirmCycle(cycle.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-xs text-muted-foreground pl-11">
                        <div>
                          <span className="text-muted-foreground/60">
                            报名：
                          </span>
                          {formatDate(cycle.optInStartAt)} -{" "}
                          {formatDate(cycle.optInEndAt)}
                        </div>
                        <div>
                          <span className="text-muted-foreground/60">
                            结果：
                          </span>
                          {formatDate(cycle.dropAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p>暂无匹配周期</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3">
          {[
            {
              icon: Sparkles,
              label: "AI匹配管理",
              desc: "预览匹配效果、分析匹配质量",
              path: "/admin/matching",
              color: "text-purple-500",
              bg: "bg-purple-50",
            },
            {
              icon: FileCheck,
              label: "校园卡审核",
              desc: `${stats?.pendingCards ?? 0} 份待审核`,
              path: "/admin/cards",
              color: "text-amber-500",
              bg: "bg-amber-50",
            },
            {
              icon: AlertTriangle,
              label: "举报管理",
              desc: `${stats?.pendingReports ?? 0} 份待处理`,
              path: "/admin/reports",
              color: "text-red-500",
              bg: "bg-red-50",
            },
            {
              icon: Users,
              label: "用户管理",
              desc: "查看和管理所有用户",
              path: "/admin/users",
              color: "text-blue-500",
              bg: "bg-blue-50",
            },
          ].map(item => (
            <Card
              key={item.path}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => navigate(item.path)}
            >
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-gray-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Edit Cycle Dialog */}
      <Dialog open={!!editingCycle} onOpenChange={() => setEditingCycle(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="w-5 h-5" />
              编辑匹配周期
            </DialogTitle>
            <DialogDescription>修改周期的时间设置和状态</DialogDescription>
          </DialogHeader>
          {editingCycle && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="weekLabel">周期名称</Label>
                <Input
                  id="weekLabel"
                  value={editingCycle.weekLabel}
                  onChange={e =>
                    setEditingCycle({
                      ...editingCycle,
                      weekLabel: e.target.value,
                    })
                  }
                  placeholder="如：2026-W13"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">状态</Label>
                <Select
                  value={editingCycle.status}
                  onValueChange={value =>
                    setEditingCycle({ ...editingCycle, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">报名中 (open)</SelectItem>
                    <SelectItem value="processing">
                      匹配中 (processing)
                    </SelectItem>
                    <SelectItem value="ready">
                      待释放 (ready)
                    </SelectItem>
                    <SelectItem value="completed">
                      已完成 (completed)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {/* 报名开始时间 */}
                <div className="space-y-2">
                  <Label>报名开始时间</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      value={editingCycle.optInStartAt.split("T")[0]}
                      onChange={e => {
                        const time = editingCycle.optInStartAt.split("T")[1] || "00:00";
                        setEditingCycle({
                          ...editingCycle,
                          optInStartAt: `${e.target.value}T${time}`,
                        });
                      }}
                    />
                    <Input
                      type="time"
                      value={editingCycle.optInStartAt.split("T")[1] || "00:00"}
                      onChange={e => {
                        const date = editingCycle.optInStartAt.split("T")[0];
                        setEditingCycle({
                          ...editingCycle,
                          optInStartAt: `${date}T${e.target.value}`,
                        });
                      }}
                    />
                  </div>
                </div>
                
                {/* 报名截止时间 */}
                <div className="space-y-2">
                  <Label>报名截止时间</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      value={editingCycle.optInEndAt.split("T")[0]}
                      onChange={e => {
                        const time = editingCycle.optInEndAt.split("T")[1] || "23:59";
                        setEditingCycle({
                          ...editingCycle,
                          optInEndAt: `${e.target.value}T${time}`,
                        });
                      }}
                    />
                    <Input
                      type="time"
                      value={editingCycle.optInEndAt.split("T")[1] || "23:59"}
                      onChange={e => {
                        const date = editingCycle.optInEndAt.split("T")[0];
                        setEditingCycle({
                          ...editingCycle,
                          optInEndAt: `${date}T${e.target.value}`,
                        });
                      }}
                    />
                  </div>
                </div>
                
                {/* 结果发布时间 */}
                <div className="space-y-2">
                  <Label>结果发布时间</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      value={editingCycle.dropAt.split("T")[0]}
                      onChange={e => {
                        const time = editingCycle.dropAt.split("T")[1] || "21:00";
                        setEditingCycle({
                          ...editingCycle,
                          dropAt: `${e.target.value}T${time}`,
                        });
                      }}
                    />
                    <Input
                      type="time"
                      value={editingCycle.dropAt.split("T")[1] || "21:00"}
                      onChange={e => {
                        const date = editingCycle.dropAt.split("T")[0];
                        setEditingCycle({
                          ...editingCycle,
                          dropAt: `${date}T${e.target.value}`,
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCycle(null)}>
              <X className="w-4 h-4 mr-2" />
              取消
            </Button>
            <Button
              onClick={() => {
                if (editingCycle) {
                  // 将 datetime-local 格式转换为 ISO 8601 格式
                  const toISOString = (datetimeLocal: string | null | undefined) => {
                    if (!datetimeLocal) return undefined;
                    // datetime-local 格式: "2025-03-17T09:00"
                    // 需要转换为: "2025-03-17T09:00:00Z" (UTC)
                    const date = new Date(datetimeLocal);
                    if (isNaN(date.getTime())) return undefined;
                    return date.toISOString();
                  };
                  
                  updateCycleMutation.mutate({
                    cycleId: editingCycle.id,
                    weekLabel: editingCycle.weekLabel,
                    optInStartAt: toISOString(editingCycle.optInStartAt),
                    optInEndAt: toISOString(editingCycle.optInEndAt),
                    dropAt: toISOString(editingCycle.dropAt),
                    status: editingCycle.status as
                      | "open"
                      | "processing"
                      | "ready"
                      | "completed",
                  });
                }
              }}
              disabled={updateCycleMutation.isPending}
            >
              {updateCycleMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Check className="w-4 h-4 mr-2" />
              )}
              保存修改
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog
        open={!!deleteConfirmCycle}
        onOpenChange={() => setDeleteConfirmCycle(null)}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              确认删除
            </DialogTitle>
            <DialogDescription>
              此操作不可撤销，确定要删除这个匹配周期吗？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmCycle(null)}
            >
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteConfirmCycle) {
                  deleteCycleMutation.mutate({ cycleId: deleteConfirmCycle });
                  setDeleteConfirmCycle(null);
                }
              }}
              disabled={deleteCycleMutation.isPending}
            >
              {deleteCycleMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Run Matching Confirm Dialog */}
      <Dialog open={runMatchingConfirm} onOpenChange={setRunMatchingConfirm}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-amber-600 flex items-center gap-2">
              <Zap className="w-5 h-5" />
              确认执行匹配算法
            </DialogTitle>
            <DialogDescription className="space-y-2">
              <p>此操作将为当前周期的所有报名用户执行AI匹配算法，生成匹配结果。</p>
              <p className="text-amber-600 font-medium">⚠️ 注意：匹配结果生成后不会立即对用户可见，需要手动点击「释放匹配结果」按钮后用户才能看到。</p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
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
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              确认执行
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
