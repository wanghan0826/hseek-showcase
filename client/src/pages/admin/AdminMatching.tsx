import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { AdminShowcaseBanner } from "@/components/AdminShowcaseBanner";
import {
  ArrowLeft,
  Shield,
  Loader2,
  Eye,
  BarChart3,
  Sparkles,
  Users,
  Heart,
  Target,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Search,
  Star,
  School,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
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

// 分数颜色
function getScoreColor(score: number): string {
  if (score >= 90) return "text-green-600 bg-green-50 border-green-200";
  if (score >= 80) return "text-emerald-600 bg-emerald-50 border-emerald-200";
  if (score >= 70) return "text-blue-600 bg-blue-50 border-blue-200";
  if (score >= 60) return "text-amber-600 bg-amber-50 border-amber-200";
  return "text-red-600 bg-red-50 border-red-200";
}

// 分数标签
function getScoreLabel(score: number): string {
  if (score >= 90) return "极佳";
  if (score >= 80) return "优秀";
  if (score >= 70) return "良好";
  if (score >= 60) return "一般";
  return "待提升";
}

export default function AdminMatching() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCycleId, setSelectedCycleId] = useState<number | null>(null);
  const [previewUserId, setPreviewUserId] = useState<string>("");
  const [userPreviewOpen, setUserPreviewOpen] = useState(false);
  const [runMatchingConfirm, setRunMatchingConfirm] = useState(false);

  // 获取周期列表
  const { data: cycles, isLoading: cyclesLoading } = trpc.match.getAllCycles.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  // 获取匹配预览
  const {
    data: previewData,
    isLoading: previewLoading,
    refetch: refetchPreview,
  } = trpc.match.previewMatching.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  // 获取周期分析
  const {
    data: cycleAnalysis,
    isLoading: analysisLoading,
  } = trpc.match.analyzeCycle.useQuery(
    { cycleId: selectedCycleId! },
    {
      enabled: !!selectedCycleId && isAuthenticated && user?.role === "admin",
    }
  );

  // 获取用户匹配预览
  const {
    data: userPreview,
    isLoading: userPreviewLoading,
    refetch: refetchUserPreview,
  } = trpc.match.previewUserMatching.useQuery(
    { userId: parseInt(previewUserId) || 0 },
    {
      enabled: false,
    }
  );

  // 执行匹配
  const runMatchingMutation = trpc.match.runMatching.useMutation({
    onSuccess: (data) => {
      toast.success(`匹配完成！共生成 ${data.matchCount} 对匹配`);
      refetchPreview();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (loading || cyclesLoading) {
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

  const preview = previewData?.preview;
  const analysis = previewData?.analysis;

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
              <h1 className="font-bold text-lg">AI匹配管理</h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="container max-w-6xl py-8">
        <AdminShowcaseBanner />
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-1">AI智能匹配系统</h2>
          <p className="text-sm text-muted-foreground">
            预览匹配效果、分析匹配质量、管理匹配周期
          </p>
        </div>

        <Tabs defaultValue="preview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
            <TabsTrigger value="preview">
              <Eye className="w-4 h-4 mr-2" />
              匹配预览
            </TabsTrigger>
            <TabsTrigger value="analysis">
              <BarChart3 className="w-4 h-4 mr-2" />
              质量分析
            </TabsTrigger>
            <TabsTrigger value="user">
              <Search className="w-4 h-4 mr-2" />
              用户分析
            </TabsTrigger>
          </TabsList>

          {/* 匹配预览 */}
          <TabsContent value="preview" className="space-y-6">
            {previewLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : preview ? (
              <>
                {/* 预览概览卡片 */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="pt-4 pb-4">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center mb-3">
                        <Users className="w-4 h-4 text-blue-500" />
                      </div>
                      <p className="text-2xl font-bold">{preview?.totalUsers ?? 0}</p>
                      <p className="text-xs text-muted-foreground">报名用户</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-4">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                        <Heart className="w-4 h-4 text-primary" />
                      </div>
                      <p className="text-2xl font-bold">{preview?.expectedMatches ?? 0}</p>
                      <p className="text-xs text-muted-foreground">预期匹配数</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-4">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center mb-3">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                      </div>
                      <p className="text-2xl font-bold">{preview?.averageScore ?? 0}%</p>
                      <p className="text-xs text-muted-foreground">平均契合度</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-4">
                      <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center mb-3">
                        <Star className="w-4 h-4 text-amber-500" />
                      </div>
                      <p className="text-2xl font-bold">{preview?.highScoreMatches ?? 0}</p>
                      <p className="text-xs text-muted-foreground">高分匹配(≥80)</p>
                    </CardContent>
                  </Card>
                </div>

                {/* 用户统计数据 */}
                {preview?.userStats && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" />
                        报名用户统计
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-blue-50 rounded-xl">
                          <p className="text-sm text-muted-foreground mb-1">男女比例</p>
                          <p className="text-xl font-bold text-blue-600">
                            {preview?.userStats?.maleCount ?? 0}:{preview?.userStats?.femaleCount ?? 0}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            男{preview?.userStats?.maleCount ?? 0}人 / 女{preview?.userStats?.femaleCount ?? 0}人
                          </p>
                        </div>
                        <div className="text-center p-4 bg-indigo-50 rounded-xl">
                          <p className="text-sm text-muted-foreground mb-1">男生平均身高</p>
                          <p className="text-xl font-bold text-indigo-600">
                            {preview?.userStats?.maleAvgHeight ?? "--"}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">cm</p>
                        </div>
                        <div className="text-center p-4 bg-pink-50 rounded-xl">
                          <p className="text-sm text-muted-foreground mb-1">女生平均身高</p>
                          <p className="text-xl font-bold text-pink-600">
                            {preview?.userStats?.femaleAvgHeight ?? "--"}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">cm</p>
                        </div>
                        <div className="text-center p-4 bg-teal-50 rounded-xl">
                          <p className="text-sm text-muted-foreground mb-1">平均体重</p>
                          <p className="text-xl font-bold text-teal-600">
                            {preview?.userStats?.maleAvgWeight ?? "--"} / {preview?.userStats?.femaleAvgWeight ?? "--"}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">男/女 kg</p>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-xl">
                          <p className="text-sm font-medium text-slate-700 mb-2">男生期望对方身高</p>
                          <p className="text-lg font-bold text-slate-900">
                            {preview?.userStats?.malePreferHeightMinAvg ?? "--"} - {preview?.userStats?.malePreferHeightMaxAvg ?? "--"} cm
                          </p>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-xl">
                          <p className="text-sm font-medium text-slate-700 mb-2">女生期望对方身高</p>
                          <p className="text-lg font-bold text-slate-900">
                            {preview?.userStats?.femalePreferHeightMinAvg ?? "--"} - {preview?.userStats?.femalePreferHeightMaxAvg ?? "--"} cm
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 学校维度统计 */}
                {preview?.schoolStats && Object.keys(preview.schoolStats).length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <School className="w-4 h-4 text-primary" />
                        各学校报名情况
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(preview.schoolStats)
                          .filter(([_, stats]) => stats && typeof stats === 'object')
                          .sort((a, b) => (b[1]?.total || 0) - (a[1]?.total || 0))
                          .map(([school, stats]) => {
                            const total = stats?.total || 0;
                            const male = stats?.male || 0;
                            const female = stats?.female || 0;
                            return (
                              <div key={school} className="p-4 bg-gradient-to-br from-violet-50 to-purple-50 rounded-xl border border-violet-100">
                                <p className="font-semibold text-violet-900 mb-3 truncate" title={school}>
                                  {school}
                                </p>
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-sm text-muted-foreground">总人数</span>
                                  <span className="text-xl font-bold text-violet-700">{total}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                  <span className="text-blue-600">👨 {male}人</span>
                                  <span className="text-pink-600">👩 {female}人</span>
                                </div>
                                <div className="mt-2 h-2 bg-white rounded-full overflow-hidden flex">
                                  {total > 0 && (
                                    <>
                                      <div className="h-full bg-blue-400" style={{ width: `${(male / total) * 100}%` }} />
                                      <div className="h-full bg-pink-400" style={{ width: `${(female / total) * 100}%` }} />
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 维度分析 */}
                {analysis?.dimensionAnalysis && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-primary" />
                        匹配维度分析
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-6">
                        <div className="text-center">
                          <div className="relative w-24 h-24 mx-auto mb-3">
                            <svg className="w-full h-full -rotate-90">
                              <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none" className="text-muted/20" />
                              <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none"
                                strokeDasharray={`${((analysis?.dimensionAnalysis?.personality?.average || 0) / 100) * 251} 251`}
                                className="text-purple-500" />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-lg font-bold">{analysis?.dimensionAnalysis?.personality?.average || 0}%</span>
                            </div>
                          </div>
                          <p className="text-sm font-medium">性格向量</p>
                          <p className="text-xs text-muted-foreground">相关性: {analysis?.dimensionAnalysis?.personality?.correlation || 0}</p>
                        </div>
                        <div className="text-center">
                          <div className="relative w-24 h-24 mx-auto mb-3">
                            <svg className="w-full h-full -rotate-90">
                              <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none" className="text-muted/20" />
                              <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none"
                                strokeDasharray={`${((analysis?.dimensionAnalysis?.interest?.average || 0) / 100) * 251} 251`}
                                className="text-blue-500" />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-lg font-bold">{analysis?.dimensionAnalysis?.interest?.average || 0}%</span>
                            </div>
                          </div>
                          <p className="text-sm font-medium">兴趣标签</p>
                          <p className="text-xs text-muted-foreground">相关性: {analysis?.dimensionAnalysis?.interest?.correlation || 0}</p>
                        </div>
                        <div className="text-center">
                          <div className="relative w-24 h-24 mx-auto mb-3">
                            <svg className="w-full h-full -rotate-90">
                              <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none" className="text-muted/20" />
                              <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none"
                                strokeDasharray={`${((analysis?.dimensionAnalysis?.mbti?.average || 0) / 100) * 251} 251`}
                                className="text-amber-500" />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-lg font-bold">{analysis?.dimensionAnalysis?.mbti?.average || 0}%</span>
                            </div>
                          </div>
                          <p className="text-sm font-medium">MBTI兼容</p>
                          <p className="text-xs text-muted-foreground">相关性: {analysis?.dimensionAnalysis?.mbti?.correlation || 0}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 洞察 */}
                {analysis?.insights && analysis.insights.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Target className="w-4 h-4 text-primary" />
                        关键洞察
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analysis.insights.map((insight: string, index: number) => (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-start gap-3 p-3 rounded-lg bg-muted/50"
                          >
                            <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                            <p className="text-sm">{insight}</p>
                          </motion.div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 潜在高分匹配 */}
                {preview?.potentialMatches && preview.potentialMatches.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        潜在高分匹配（未入选）
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {preview.potentialMatches.slice(0, 5).map((match: any, index: number) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:border-primary/30 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground w-6">#{index + 1}</span>
                              <div>
                                <p className="text-sm font-medium">{match?.userAName || "未知用户"} ↔ {match?.userBName || "未知用户"}</p>
                                {match?.isMutualHighInterest && (
                                  <p className="text-xs text-amber-600">双方高意愿匹配</p>
                                )}
                              </div>
                            </div>
                            <Badge className={getScoreColor(match?.overallScore || 0)}>
                              {match?.overallScore || 0}分
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* 操作按钮 */}
                <div className="flex gap-3">
                  <Button
                    onClick={() => setRunMatchingConfirm(true)}
                    disabled={runMatchingMutation.isPending}
                    className="rounded-xl"
                    size="lg"
                  >
                    {runMatchingMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-2" />
                    )}
                    确认执行匹配
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => refetchPreview()}
                    className="rounded-xl"
                    size="lg"
                  >
                    刷新预览
                  </Button>
                </div>
              </>
            ) : (
              <Card>
                <CardContent className="pt-8 pb-8 text-center">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="text-muted-foreground mb-2">暂无匹配预览数据</p>
                  <p className="text-sm text-muted-foreground/70">需要至少有2名用户报名才能生成预览</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* 质量分析 */}
          <TabsContent value="analysis" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  历史周期质量分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 mb-6">
                  <Select
                    value={selectedCycleId?.toString() || ""}
                    onValueChange={(value) => setSelectedCycleId(parseInt(value))}
                  >
                    <SelectTrigger className="w-[280px]">
                      <SelectValue placeholder="选择要分析的周期" />
                    </SelectTrigger>
                    <SelectContent>
                      {cycles?.map((cycle: any) => (
                        <SelectItem key={cycle.id} value={cycle.id.toString()}>
                          {cycle.weekLabel} - {cycle.status === "completed" ? "已完成" : cycle.status === "processing" ? "匹配中" : "报名中"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {analysisLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : cycleAnalysis?.analysis ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-muted/50 text-center">
                        <p className="text-2xl font-bold">{cycleAnalysis?.analysis?.overall?.totalMatches ?? 0}</p>
                        <p className="text-xs text-muted-foreground">总匹配数</p>
                      </div>
                      <div className="p-4 rounded-xl bg-muted/50 text-center">
                        <p className="text-2xl font-bold">{cycleAnalysis?.analysis?.overall?.averageScore ?? 0}%</p>
                        <p className="text-xs text-muted-foreground">平均契合度</p>
                      </div>
                      <div className="p-4 rounded-xl bg-muted/50 text-center">
                        <p className="text-2xl font-bold">{cycleAnalysis?.analysis?.overall?.medianScore ?? 0}%</p>
                        <p className="text-xs text-muted-foreground">中位数</p>
                      </div>
                      <div className="p-4 rounded-xl bg-muted/50 text-center">
                        <p className="text-2xl font-bold">{cycleAnalysis?.analysis?.overall?.highQualityRate ?? 0}%</p>
                        <p className="text-xs text-muted-foreground">高质量率</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium mb-4">分数分布</h4>
                      <div className="space-y-3">
                        {(cycleAnalysis?.analysis?.distribution?.ranges || []).map((range: string, index: number) => {
                          const count = cycleAnalysis?.analysis?.distribution?.counts?.[index] || 0;
                          const total = cycleAnalysis?.analysis?.overall?.totalMatches || 0;
                          const percentage = total > 0 ? (count / total) * 100 : 0;
                          return (
                            <div key={range} className="flex items-center gap-4">
                              <span className="text-sm w-16">{range}</span>
                              <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${percentage}%` }}
                                  transition={{ duration: 0.5, delay: index * 0.1 }}
                                  className={`h-full rounded-full ${index >= 3 ? "bg-green-500" : index >= 2 ? "bg-blue-500" : "bg-amber-500"}`}
                                />
                              </div>
                              <span className="text-sm w-12 text-right">{count}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      {(cycleAnalysis?.analysis?.insights || []).map((insight: string, index: number) => (
                        <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                          <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                          <p className="text-sm">{insight}</p>
                        </div>
                      ))}
                    </div>

                    {cycleAnalysis?.report && (
                      <div className="pt-4 border-t">
                        <Button
                          variant="outline"
                          onClick={() => {
                            const blob = new Blob([cycleAnalysis.report], { type: "text/markdown" });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `匹配报告-${selectedCycleId}.md`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                        >
                          下载报告
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>选择一个已完成的周期查看质量分析</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 用户分析 */}
          <TabsContent value="user" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Search className="w-4 h-4 text-primary" />
                  用户匹配分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3 mb-6">
                  <Input
                    placeholder="输入用户ID"
                    value={previewUserId}
                    onChange={(e) => setPreviewUserId(e.target.value)}
                    className="w-48"
                  />
                  <Button
                    onClick={() => {
                      if (previewUserId) {
                        refetchUserPreview();
                        setUserPreviewOpen(true);
                      }
                    }}
                    disabled={!previewUserId || userPreviewLoading}
                  >
                    {userPreviewLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Search className="w-4 h-4 mr-2" />
                    )}
                    分析
                  </Button>
                </div>

                <div className="p-4 rounded-lg bg-muted/50 text-center">
                  <Users className="w-10 h-10 mx-auto mb-2 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">输入用户ID查看该用户与所有候选者的匹配分数分布</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* 用户匹配预览对话框 */}
      <Dialog open={userPreviewOpen} onOpenChange={setUserPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              用户匹配分析: {userPreview?.displayName}
            </DialogTitle>
          </DialogHeader>
          
          {userPreview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-muted/50 text-center">
                  <p className="text-2xl font-bold">{userPreview?.totalCandidates ?? 0}</p>
                  <p className="text-xs text-muted-foreground">候选人数</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 text-center">
                  <p className="text-2xl font-bold">{userPreview?.topMatches?.[0]?.score ?? 0}%</p>
                  <p className="text-xs text-muted-foreground">最高匹配分</p>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3">候选者分数分布</h4>
                <div className="space-y-2">
                  {Object.entries(userPreview?.scoreDistribution || {}).map(([range, count]: [string, any]) => (
                    <div key={range} className="flex items-center gap-3">
                      <span className="text-sm w-16">{range}</span>
                      <div className="flex-1 h-4 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${userPreview?.totalCandidates > 0 ? (count / userPreview.totalCandidates) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm w-8 text-right">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3">最佳匹配 TOP 5</h4>
                <div className="space-y-2">
                  {(userPreview?.topMatches || []).slice(0, 5).map((match: any, index: number) => (
                    <div
                      key={match?.userId || index}
                      className="flex items-center justify-between p-3 rounded-lg border border-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-6">#{index + 1}</span>
                        <div>
                          <p className="text-sm font-medium">{match?.displayName || "未知用户"}</p>
                          <p className="text-xs text-muted-foreground">
                            {match?.gender === "male" ? "男" : match?.gender === "female" ? "女" : "其他"}
                            {match?.mbti ? ` · ${match.mbti}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={getScoreColor(match?.score || 0)}>
                          {match?.score || 0}分
                        </Badge>
                        {match?.sharedInterests && match.sharedInterests.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">{match.sharedInterests.length} 个共同兴趣</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* 执行匹配确认对话框 */}
      <Dialog open={runMatchingConfirm} onOpenChange={setRunMatchingConfirm}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-amber-600 flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              确认执行匹配算法
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            <p className="text-sm text-muted-foreground mb-4">
              此操作将为当前周期的所有报名用户执行AI匹配算法，生成匹配结果。确定要继续吗？
            </p>
            <div className="flex gap-3 justify-end">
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
                  <Sparkles className="w-4 h-4 mr-2" />
                )}
                确认执行
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
