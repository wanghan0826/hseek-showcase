import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, useParams } from "wouter";
import { Heart, ArrowLeft, Lock, Unlock, Flag, Sparkles, Star, Loader2, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/_core/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

const GRADE_MAP: Record<string, string> = {
  freshman: "大一",
  sophomore: "大二",
  junior: "大三",
  senior: "大四",
  graduate: "硕士",
  phd: "博士",
};

// 兴趣标签英文到中文映射
const INTEREST_LABEL_MAP: Record<string, string> = {
  music: "音乐/演出",
  movies: "电影/剧集",
  reading: "阅读",
  sports: "运动/健身",
  gaming: "游戏",
  tech: "科技",
  art: "艺术/创作",
  startup: "创业",
  travel: "旅行/志愿活动",
};

/**
 * 将匹配理由中的英文兴趣标签转换为中文
 */
function translateMatchReason(reason: string): string {
  if (!reason) return reason;
  let translated = reason;
  // 替换顿号分隔的英文标签（如 "music、movies"）
  Object.entries(INTEREST_LABEL_MAP).forEach(([en, zh]) => {
    translated = translated.replace(new RegExp(en, 'g'), zh);
  });
  return translated;
}

const REPORT_REASONS = [
  { value: "harassment", label: "骚扰/不当行为" },
  { value: "fake_profile", label: "虚假资料" },
  { value: "inappropriate_content", label: "不当内容" },
  { value: "spam", label: "垃圾信息" },
  { value: "other", label: "其他" },
];

export default function MatchResult() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const matchId = parseInt(params.id ?? "0");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");

  const { data: allResults, refetch } = trpc.match.getMyResults.useQuery(undefined, { enabled: isAuthenticated });
  const match = allResults?.find((r: any) => r.id === matchId);

  const revealMutation = trpc.match.reveal.useMutation({
    onSuccess: () => { toast.success("已确认揭晓！"); refetch(); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const reportMutation = trpc.report.submit.useMutation({
    onSuccess: () => { 
      toast.success("举报已提交，我们将尽快处理"); 
      setReportOpen(false); 
      setReportReason(""); 
      setReportDescription("");
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (!isAuthenticated) { navigate("/login"); return null; }

  if (!match) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  const matchData = match as any;
  
  // 调试：打印 reveal 状态
  console.log('[MatchResult] reveal status:', {
    myRevealed: matchData?.myRevealed,
    partnerRevealed: matchData?.partnerRevealed,
    userARevealed: matchData?.userARevealed,
    userBRevealed: matchData?.userBRevealed,
    userAId: matchData?.userAId,
    userBId: matchData?.userBId,
    currentUser: matchData?.currentUser,
  });
  
  // 直接使用布尔值判断（处理数据库返回 0/1 的情况）
  const myRevealed = Boolean(matchData.myRevealed);
  const partnerRevealed = Boolean(matchData.partnerRevealed);
  const isRevealed = myRevealed && partnerRevealed;
  const commonInterests = (matchData.commonInterests as string[]) ?? [];
  const compatibilityScore = matchData.compatibilityScore ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-lg">你的匹配结果</h1>
          </div>
          <button onClick={() => setReportOpen(true)} className="p-2 rounded-lg text-muted-foreground hover:text-destructive transition-colors">
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </nav>

      <div className="container max-w-lg pt-20 pb-6 space-y-5">
        {/* Match type badge */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <Badge variant={match.matchType === "shoot_your_shot" ? "default" : "secondary"} className="text-sm px-4 py-1">
            {matchData.matchType === "shoot_your_shot" ? (
              <><Heart className="w-3.5 h-3.5 mr-1 fill-current" /> 双向暗恋选择匹配</>
            ) : (
              <><Sparkles className="w-3.5 h-3.5 mr-1" /> 算法精准匹配</>
            )}
          </Badge>
        </motion.div>

        {/* Compatibility Score */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="shadow-lg border-primary/20 text-center overflow-hidden">
            <CardContent className="pt-8 pb-6 relative">
              <div className="absolute inset-0 bg-primary/3 pointer-events-none" />
              <div className="relative">
                <p className="text-xs text-muted-foreground mb-2">AI 匹配契合度</p>
                <div className="text-6xl font-bold text-primary mb-2">{compatibilityScore}%</div>
                <div className="flex justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className={`w-4 h-4 ${i <= Math.round(compatibilityScore / 20) ? "text-primary fill-primary" : "text-muted-foreground/20"}`} />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Match Reason */}
        {matchData.matchReason && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-primary">AI 匹配理由</span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {translateMatchReason(matchData.matchReason)}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Common Interests */}
        {commonInterests.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card>
              <CardContent className="pt-4">
                <p className="text-sm font-medium mb-3">共同兴趣</p>
                <div className="flex flex-wrap gap-2">
                  {commonInterests.map((tag) => (
                    <Badge key={tag} variant="secondary" className="rounded-full">
                      {INTEREST_LABEL_MAP[tag] || tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Reveal / Locked */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className={isRevealed ? "border-primary/30 shadow-lg" : ""}>
            <CardContent className="pt-6 pb-6">
              {/* 对方基本信息 - 始终显示 */}
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                  <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-xl font-bold text-primary-foreground">
                    {matchData.partnerProfile?.displayName?.[0]?.toUpperCase() ?? "?"}
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-semibold">{matchData.partnerProfile?.displayName ?? "匿名用户"}</p>
                    <p className="text-sm text-muted-foreground">
                      {(matchData.partnerProfile as any)?.school ? `${(matchData.partnerProfile as any).school} · ` : ""}
                      {matchData.partnerProfile?.age ? `${matchData.partnerProfile.age}岁 · ` : ""}
                      {GRADE_MAP[matchData.partnerProfile?.grade] ?? matchData.partnerProfile?.grade ?? ""} · {matchData.partnerProfile?.major ?? ""}
                    </p>
                    {matchData.partnerProfile?.mbti && (
                      <Badge variant="secondary" className="mt-1">{matchData.partnerProfile.mbti}</Badge>
                    )}
                  </div>
                </div>
                
                {/* 详细信息网格 */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {(matchData.partnerProfile as any)?.school && (
                    <div className="bg-muted/30 p-3 rounded-lg">
                      <p className="text-muted-foreground text-xs">学校</p>
                      <p className="font-medium">{(matchData.partnerProfile as any).school}</p>
                    </div>
                  )}
                  {matchData.partnerProfile?.height && (
                    <div className="bg-muted/30 p-3 rounded-lg">
                      <p className="text-muted-foreground text-xs">身高</p>
                      <p className="font-medium">{matchData.partnerProfile.height} cm</p>
                    </div>
                  )}
                  {matchData.partnerProfile?.weight && (
                    <div className="bg-muted/30 p-3 rounded-lg">
                      <p className="text-muted-foreground text-xs">体重</p>
                      <p className="font-medium">{matchData.partnerProfile.weight} kg</p>
                    </div>
                  )}
                  {matchData.partnerProfile?.hometown && (
                    <div className="bg-muted/30 p-3 rounded-lg">
                      <p className="text-muted-foreground text-xs">家乡</p>
                      <p className="font-medium">{matchData.partnerProfile.hometown}</p>
                    </div>
                  )}
                  {matchData.partnerProfile?.grade && (
                    <div className="bg-muted/30 p-3 rounded-lg">
                      <p className="text-muted-foreground text-xs">年级</p>
                      <p className="font-medium">{GRADE_MAP[matchData.partnerProfile.grade] ?? matchData.partnerProfile.grade}</p>
                    </div>
                  )}
                </div>
                
                {matchData.partnerProfile?.bio && (
                  <p className="text-sm text-muted-foreground italic bg-muted/30 p-3 rounded-lg">
                    "{matchData.partnerProfile.bio}"
                  </p>
                )}
                
                {/* 揭晓状态提示 */}
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    {isRevealed ? (
                      <>
                        <Unlock className="w-4 h-4 text-green-500" />
                        <span className="text-sm text-green-600">已揭晓身份</span>
                      </>
                    ) : myRevealed ? (
                      <>
                        <Loader2 className="w-4 h-4 text-primary animate-spin" />
                        <span className="text-sm text-muted-foreground">已确认，等待对方</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 text-primary" />
                        <span className="text-sm text-muted-foreground">待确认揭晓</span>
                      </>
                    )}
                  </div>
                  
                  {/* 揭晓状态 Badge */}
                  {isRevealed ? (
                    <Badge variant="outline" className="text-green-600 border-green-600">已揭晓</Badge>
                  ) : myRevealed ? (
                    <Badge variant="outline">等待对方</Badge>
                  ) : (
                    <Badge variant="secondary"><Eye className="w-3 h-3 mr-1" />待揭晓</Badge>
                  )}
                </div>
                
                {/* 按钮区域 */}
                {!isRevealed && !matchData.myRevealed && (
                  <Button 
                    onClick={() => revealMutation.mutate({ matchId })} 
                    disabled={revealMutation.isPending} 
                    className="w-full h-11 rounded-xl"
                  >
                    {revealMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "确认揭晓身份"}
                  </Button>
                )}
                
                {isRevealed && (
                  <Button 
                    onClick={() => navigate(`/match/${matchId}/profile`)}
                    className="w-full rounded-xl"
                    variant="outline"
                  >
                    查看完整资料 →
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>举报用户</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">如果你遭受骚扰或不当行为，请告诉我们。我们将认真处理每一份举报。</p>
            <div className="space-y-2">
              <Label>举报原因 *</Label>
              <select 
                value={reportReason} 
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl h-10 px-3 text-sm border border-border bg-background"
              >
                <option value="">请选择举报原因</option>
                {REPORT_REASONS.map((reason) => (
                  <option key={reason.value} value={reason.value}>
                    {reason.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>详细描述（可选）</Label>
              <textarea 
                value={reportDescription} 
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="请补充描述具体情况..." 
                rows={3}
                maxLength={500}
                className="w-full rounded-xl p-3 text-sm border border-border bg-background resize-none" 
              />
              <p className="text-xs text-muted-foreground text-right">{reportDescription.length}/500</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => { setReportOpen(false); setReportReason(""); setReportDescription(""); }}>取消</Button>
            <Button 
              variant="destructive" 
              onClick={() => reportMutation.mutate({ 
                reportedUserId: matchData.partnerProfile?.userId ?? matchData.partnerId ?? 0, 
                reason: reportReason as any,
                description: reportDescription || undefined,
              })}
              disabled={!reportReason || reportMutation.isPending}
            >
              {reportMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              提交举报
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
