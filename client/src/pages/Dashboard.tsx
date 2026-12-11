import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, Link } from "wouter";
import { Heart, Sparkles, Target, Users, Clock, ChevronRight, LogOut, Shield, Loader2, Settings, User, TrendingUp, FileText, Brain, ArrowRight, Bell } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import AnnouncementDialog from "@/components/AnnouncementDialog";

type Announcement = {
  id: number;
  title: string;
  content: string;
  type: "info" | "warning" | "success";
  createdAt: Date | string;
};

function NavBar({ unreadCount, onBellClick }: { unreadCount: number; onBellClick: () => void }) {
  const { user, logout, loading } = useAuth();
  const [, navigate] = useLocation();
  
  const handleAdminClick = () => {
    console.log('[NavBar] Admin button clicked');
    navigate('/admin');
  };
  
  const handleLogout = async () => {
    console.log('[NavBar] Logout button clicked');
    try {
      await logout();
      console.log('[NavBar] Logout success, redirecting...');
      window.location.href = '/login';
    } catch (err) {
      console.error('[NavBar] Logout failed:', err);
    }
  };
  
  return (
    <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container flex items-center justify-between h-14">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-bold text-lg">哈机觅</span>
        </Link>
        <div className="flex items-center gap-1">
          {/* 通知铃铛 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onBellClick}
            className="text-xs relative"
            type="button"
          >
            <Bell className="w-3.5 h-3.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>
          {user?.role === "admin" && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleAdminClick} 
              className="text-xs text-primary"
              disabled={loading}
              type="button"
            >
              <Shield className="w-3.5 h-3.5 mr-1" /> 管理
            </Button>
          )}
          <div className="flex items-center gap-2 pl-2 ml-1 border-l border-border">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
              {user?.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout} 
              className="p-1 text-muted-foreground"
              disabled={loading}
              type="button"
            >
              <LogOut className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function CountdownTimer({ dropAt }: { dropAt: Date }) {
  const diff = dropAt.getTime() - Date.now();
  if (diff <= 0) return <span className="text-primary font-semibold">匹配结果已发布！</span>;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return (
    <div className="flex items-center gap-4 justify-center">
      {[{ v: days, l: "天" }, { v: hours, l: "时" }, { v: mins, l: "分" }].map(({ v, l }) => (
        <div key={l} className="text-center">
          <div className="text-3xl font-bold text-primary">{String(v).padStart(2, "0")}</div>
          <div className="text-xs text-muted-foreground">{l}</div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const isShowcase = import.meta.env.VITE_SHOWCASE_MODE === "true";
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const { data: cycle } = trpc.match.getCurrentCycle.useQuery();
  const { data: latestCycle } = trpc.match.getLatestCycle.useQuery();
  const { data: myOptIn, refetch: refetchOptIn } = trpc.match.getMyOptIn.useQuery();
  const { data: myResults } = trpc.match.getMyResults.useQuery();
  const { data: matchHistory } = trpc.match.getMyMatchHistory.useQuery();
  const { data: profile } = trpc.profile.get.useQuery();
  const { data: questionnaire } = trpc.questionnaire.get.useQuery();
  const { data: userStats } = trpc.stats.getUserCount.useQuery();
  
  // 通知相关
  const { data: unreadAnnouncements, refetch: refetchUnread } = trpc.announcement.getUnread.useQuery(
    undefined,
    { enabled: !!user?.id }
  );
  const markReadMutation = trpc.announcement.markRead.useMutation({
    onSuccess: () => {
      refetchUnread();
    },
  });

  const optInMutation = trpc.match.optIn.useMutation({
    onSuccess: () => { toast.success("已成功报名本周匹配！"); refetchOptIn(); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const cancelOptInMutation = trpc.match.cancelOptIn.useMutation({
    onSuccess: () => { 
      toast.success("已取消报名"); 
      // 立即更新本地缓存，让 UI 立刻响应
      utils.match.getMyOptIn.setData(undefined, null);
      // 然后后台刷新确保数据同步
      refetchOptIn();
      utils.match.getMyMatchHistory.invalidate();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  // 通知弹窗状态
  const [currentAnnouncementIndex, setCurrentAnnouncement] = useState<number>(0);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  
  // 页面加载时自动弹出未读通知
  useEffect(() => {
    console.log("[Dashboard] unreadAnnouncements:", unreadAnnouncements, "isAuthenticated:", isAuthenticated, "user:", user?.id);
    if (unreadAnnouncements && unreadAnnouncements.length > 0 && !showAnnouncement) {
      console.log("[Dashboard] Showing announcement popup");
      setShowAnnouncement(true);
      setCurrentAnnouncement(0);
    }
  }, [unreadAnnouncements, isAuthenticated, user?.id]);
  
  // 当 unreadAnnouncements 变化时，检查索引是否越界
  useEffect(() => {
    if (unreadAnnouncements && unreadAnnouncements.length > 0) {
      // 如果当前索引超出范围，重置为 0
      if (currentAnnouncementIndex >= unreadAnnouncements.length) {
        setCurrentAnnouncement(0);
      }
    } else if (unreadAnnouncements?.length === 0 && showAnnouncement) {
      // 如果没有未读通知了，关闭弹窗
      setShowAnnouncement(false);
      setCurrentAnnouncement(0);
    }
  }, [unreadAnnouncements, currentAnnouncementIndex, showAnnouncement]);
  
  // 关闭当前通知，显示下一条
  const handleCloseAnnouncement = async () => {
    const current = unreadAnnouncements?.[currentAnnouncementIndex];
    
    // 先计算是否应该显示下一条（在mutation之前，避免竞态条件）
    const hasNext = unreadAnnouncements && currentAnnouncementIndex < unreadAnnouncements.length - 1;
    const nextIndex = hasNext ? currentAnnouncementIndex + 1 : 0;
    
    if (current) {
      await markReadMutation.mutateAsync({ announcementId: current.id });
    }
    
    // 使用之前计算好的结果，而不是依赖可能被更新的unreadAnnouncements
    if (hasNext) {
      setCurrentAnnouncement(nextIndex);
    } else {
      setShowAnnouncement(false);
      setCurrentAnnouncement(0);
    }
  };
  
  // 点击铃铛跳转到历史通知页面
  const handleBellClick = () => {
    navigate("/notifications");
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }
  if (!isAuthenticated) { navigate("/login"); return null; }
  if (user?.accountStatus === "pending_card") { navigate("/onboarding/card"); return null; }
  // pending_profile 用户允许进入 Dashboard，但会显示提示完善资料

  const activeCycle = cycle ?? latestCycle;
  const isOptInOpen = cycle?.status === "open";
  const hasOptedIn = !!myOptIn;
  
  // 从 matchHistory 获取最新的参与记录，判断是否显示匹配结果或未匹配提示
  const latestHistory = matchHistory?.[0];
  
  // 只有最新周期已完成时才显示匹配结果或未匹配提示
  const isLatestCycleCompleted = latestHistory?.status === 'completed';
  
  // 最新周期有匹配结果时显示"新的匹配结果"
  const hasLatestMatch = isLatestCycleCompleted && latestHistory?.hasMatch;
  
  // 最新周期已完成但没有匹配时显示"未匹配成功"
  const isLatestUnmatched = isLatestCycleCompleted && !latestHistory?.hasMatch;
  
  // 获取最新周期的匹配结果详情（如果有）
  const latestResult = hasLatestMatch ? myResults?.[0] : null;
  
  const hasQuestionnaire = !!questionnaire;

  return (
    <div className="min-h-screen bg-background">
      <NavBar unreadCount={unreadAnnouncements?.length ?? 0} onBellClick={handleBellClick} />
      
      {/* 通知弹窗 */}
      {showAnnouncement && unreadAnnouncements && unreadAnnouncements.length > 0 && currentAnnouncementIndex < unreadAnnouncements.length && (
        <AnnouncementDialog
          announcement={unreadAnnouncements[currentAnnouncementIndex]}
          currentIndex={currentAnnouncementIndex}
          totalCount={unreadAnnouncements.length}
          onClose={handleCloseAnnouncement}
        />
      )}
      <div className="container max-w-2xl py-8">
        {isShowcase && (
          <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
            <p className="text-sm font-semibold text-primary">简历演示账号</p>
            <p className="text-xs text-muted-foreground mt-1">当前页面使用完全虚构的测试资料与匹配记录，不连接历史生产数据库。</p>
          </div>
        )}
        {/* 完善资料提示 */}
        {user?.accountStatus === "pending_profile" && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                <User className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="font-medium text-amber-900">个人资料尚未完善</p>
                <p className="text-sm text-amber-700">完善资料后才能参与匹配哦</p>
              </div>
            </div>
            <Button onClick={() => navigate("/profile")} className="bg-amber-600 hover:bg-amber-700 text-white">
              去完善
            </Button>
          </motion.div>
        )}
        
        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-1">
                你好，{profile?.displayName ?? user?.name ?? "同学"} 👋
              </h1>
              <p className="text-sm text-muted-foreground">
                {isOptInOpen ? "本周匹配报名进行中，快来参加吧！" : "等待下一次 The Weekly Drop"}
              </p>
            </div>
            <Button onClick={() => navigate("/profile")} variant="outline" className="rounded-full px-4">
              <User className="w-4 h-4 mr-2" />
              编辑资料
            </Button>
          </div>
        </motion.div>

        {/* Stats Dashboard - 平台注册人数 */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="shadow-sm border-border/60 mb-6 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-0.5">平台注册用户</p>
                  <p className="text-2xl font-bold text-primary">
                    {userStats?.count ?? "--"}
                    <span className="text-sm font-normal text-muted-foreground ml-1">人</span>
                  </p>
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-xs text-muted-foreground">加入 Hseek</p>
                  <p className="text-xs text-primary/80">寻找志同道合的 TA</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Weekly Drop Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="shadow-lg border-border/60 mb-6 overflow-hidden">
            <CardContent className="pt-6 relative">
              <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-primary/5 -translate-y-1/2 translate-x-1/2 pointer-events-none" />
              <div className="relative">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h2 className="font-bold text-lg">本周匹配结果释放</h2>
                    <p className="text-xs text-muted-foreground">{activeCycle ? `第 ${activeCycle.weekLabel} 期` : "暂无活跃周期"}</p>
                  </div>
                  {activeCycle && (
                    <Badge variant={activeCycle.status === "open" ? "default" : "secondary"} className="ml-auto">
                      {activeCycle.status === "open" ? "报名中" : 
                       activeCycle.status === "processing" || activeCycle.status === "ready" ? "匹配中" : 
                       "已完成"}
                    </Badge>
                  )}
                </div>

                {activeCycle && activeCycle.dropAt && (
                  <div className="mb-5">
                    <p className="text-xs text-muted-foreground text-center mb-3">距离 本周匹配结果释放 还有</p>
                    <CountdownTimer dropAt={new Date(activeCycle.dropAt)} />
                  </div>
                )}

                {isOptInOpen ? (
                  hasOptedIn ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 border border-green-200">
                        <Heart className="w-5 h-5 text-green-600 fill-green-600" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-green-700">已报名本周匹配 ✓</p>
                          <p className="text-xs text-green-600/70">等待揭晓结果</p>
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        onClick={() => cancelOptInMutation.mutate()} 
                        disabled={cancelOptInMutation.isPending}
                        className="w-full h-10 rounded-xl text-sm text-muted-foreground hover:text-destructive hover:border-destructive"
                      >
                        {cancelOptInMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                        取消报名
                      </Button>
                    </div>
                  ) : (
                    <Button onClick={() => optInMutation.mutate()} disabled={optInMutation.isPending} className="w-full h-12 rounded-xl text-base font-semibold">
                      {optInMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                      参与本周匹配
                    </Button>
                  )
                ) : (
                  <div className="p-4 rounded-xl bg-muted/50 text-center">
                    <Clock className="w-5 h-5 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {activeCycle?.status === "completed" ? "本周匹配已完成，等待下一期" : "报名时间：每周五至周四晚八点"}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Latest Match Results - 最新周期的所有匹配结果 */}
        {hasLatestMatch && (
          <div className="space-y-3 mb-6">
            {(latestHistory?.matches || [latestHistory?.match])
              .filter(Boolean)
              .map((match: any, index: number) => (
                <motion.div 
                  key={match.id}
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ delay: 0.2 + index * 0.1 }}
                >
                  <Card 
                    className="shadow-md border-primary/20 cursor-pointer hover:shadow-lg transition-shadow" 
                    onClick={() => navigate(`/match/${match.id}`)}
                  >
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Heart className="w-5 h-5 text-primary fill-primary" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">
                              {index === 0 ? "你有新的匹配结果！" : "额外匹配结果"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {match.matchType === "shoot_your_shot" ? "Shoot Your Shot 匹配" : "算法匹配"}
                              {match.compatibilityScore ? ` · ${match.compatibilityScore}% 契合度` : ""}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
          </div>
        )}

        {/* 未匹配提示 - 只有最新周期已完成但没有匹配时显示 */}
        {isLatestUnmatched && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="shadow-md border-amber-200 bg-gradient-to-br from-amber-50/50 to-white mb-6">
              <CardContent className="pt-5 pb-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-2xl">💫</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-amber-900 mb-2">本轮未匹配成功</h3>
                    <p className="text-sm text-amber-700/80 mb-3 leading-relaxed">
                      很遗憾，本周的算法未能为你找到契合的匹配对象。这可能是因为你的偏好设置较为严格，或者本周报名的用户中没有与你高度契合的人选。
                    </p>
                    <div className="bg-white/60 rounded-lg p-3 mb-3">
                      <p className="text-xs text-amber-800/70">
                        <span className="font-medium">💡 小建议：</span> 可以尝试放宽年龄或身高偏好范围，或者完善个人资料，让更多人了解真实的你。
                      </p>
                    </div>
                    <p className="text-xs text-amber-600/60">
                      别担心，下周还有新的机会！继续参与，美好的相遇可能就在下一次 💫
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* AI 性格问卷模块 - 独立展示 */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card 
            className={`mb-6 overflow-hidden cursor-pointer transition-all hover:shadow-lg ${
              hasQuestionnaire 
                ? "border-purple-200 bg-gradient-to-br from-purple-50/50 to-white" 
                : "border-amber-200 bg-gradient-to-br from-amber-50/50 to-white"
            }`}
            onClick={() => navigate("/onboarding/questionnaire")}
          >
            <CardContent className="pt-5 pb-5">
              <div className="flex items-start gap-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                  hasQuestionnaire ? "bg-purple-100" : "bg-amber-100"
                }`}>
                  <Brain className={`w-7 h-7 ${hasQuestionnaire ? "text-purple-600" : "text-amber-600"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`font-bold text-base ${hasQuestionnaire ? "text-purple-900" : "text-amber-900"}`}>
                      {hasQuestionnaire ? "AI 性格分析" : "完成 AI 性格问卷"}
                    </h3>
                    {!hasQuestionnaire && (
                      <Badge className="bg-amber-500 text-white text-[10px] px-1.5 py-0">推荐</Badge>
                    )}
                  </div>
                  <p className={`text-sm mb-3 ${hasQuestionnaire ? "text-purple-700" : "text-amber-700"}`}>
                    {hasQuestionnaire 
                      ? "你已填写问卷，可重新填写以更新结果"
                      : "回答 18 道趣味问题，让我们知道你的专属性格分析"
                    }
                  </p>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${hasQuestionnaire ? "text-purple-600" : "text-amber-600"}`}>
                      {hasQuestionnaire ? "查看或修改填写记录" : "立即开始"}
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 ${hasQuestionnaire ? "text-purple-500" : "text-amber-500"}`} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">更多功能</h3>
          <div className="grid grid-cols-2 gap-4">
            <Card className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5" onClick={() => navigate("/profile")}>
              <CardContent className="pt-5 pb-5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center mb-3">
                  <User className="w-5 h-5 text-blue-500" />
                </div>
                <h3 className="text-sm font-semibold mb-1">编辑资料</h3>
                <p className="text-xs text-muted-foreground">个人信息和匹配偏好请在此修改</p>
              </CardContent>
                  </Card>
                  <Card className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5" onClick={() => navigate("/shoot")}>
                    <CardContent className="pt-5 pb-5">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                        <Target className="w-5 h-5 text-primary" />
                      </div>
                      <h3 className="text-sm font-semibold mb-1">添加心仪对象</h3>
                      <p className="text-xs text-muted-foreground">秘密表达心意</p>
                    </CardContent>
                  </Card>
                  <Card className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5" onClick={() => navigate("/cupid")}>
                    <CardContent className="pt-5 pb-5">
                      <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center mb-3">
                        <Users className="w-5 h-5 text-pink-500" />
                      </div>
                      <h3 className="text-sm font-semibold mb-1">为朋友牵线</h3>
                      <p className="text-xs text-muted-foreground">作一次月老</p>
                    </CardContent>
                  </Card>
            <Card className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5" onClick={() => navigate("/matches")}>
              <CardContent className="pt-5 pb-5">
                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center mb-3">
                  <Heart className="w-5 h-5 text-purple-500" />
                </div>
                <h3 className="text-sm font-semibold mb-1">我的匹配</h3>
                <p className="text-xs text-muted-foreground">查看匹配结果</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
