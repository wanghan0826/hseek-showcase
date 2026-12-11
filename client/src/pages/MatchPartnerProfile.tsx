import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { ArrowLeft, User, BookOpen, Sparkles, Palette, PenLine, MessageCircle, Lock, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/_core/hooks/useAuth";

const GRADE_MAP: Record<string, string> = {
  freshman: "大一",
  sophomore: "大二",
  junior: "大三",
  senior: "大四",
  graduate: "硕士",
  phd: "博士",
};

const GENDER_MAP: Record<string, string> = {
  male: "男",
  female: "女",

};

// 兴趣标签英文到中文映射（用于问卷系统的兴趣标签）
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

export default function MatchPartnerProfile() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const params = useParams<{ matchId: string }>();
  const matchId = parseInt(params.matchId ?? "0");

  const { data: allResults, isLoading } = trpc.match.getMyResults.useQuery(
    undefined, 
    { enabled: isAuthenticated }
  );

  // 找到对应的匹配
  const match = allResults?.find((r: any) => r.id === matchId);
  const matchData = match as any;
  
  // 检查是否双方都揭晓了
  const isRevealed = matchData?.myRevealed && matchData?.partnerRevealed;
  const partnerProfile = matchData?.partnerProfile;

  if (!isAuthenticated) {
    navigate("/login");
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
          <div className="container flex items-center h-14">
            <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="font-bold">返回</span>
            </button>
          </div>
        </nav>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">未找到匹配信息</p>
        </div>
      </div>
    );
  }

  // 如果双方还没都揭晓，显示锁定状态
  if (!isRevealed) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
          <div className="container flex items-center h-14">
            <button onClick={() => navigate(`/match/${matchId}`)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="font-bold">返回匹配结果</span>
            </button>
          </div>
        </nav>
        
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-md w-full text-center">
            <CardContent className="pt-12 pb-12">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6 border-2 border-dashed border-border">
                <Lock className="w-10 h-10 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold mb-2">资料暂未解锁</h2>
              <p className="text-muted-foreground mb-6">
                需要双方都确认揭晓身份后，才能查看对方的完整资料
              </p>
              <Button onClick={() => navigate(`/match/${matchId}`)} className="rounded-xl">
                返回匹配结果
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <button 
            onClick={() => navigate(`/match/${matchId}`)} 
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="font-bold">返回</span>
          </button>
          <h1 className="font-bold text-lg">匹配对象资料</h1>
          <div className="w-16" /> {/* Spacer for centering */}
        </div>
      </nav>

      <div className="container max-w-lg pt-6 pb-12 space-y-5">
        {/* Header with avatar */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-24 h-24 rounded-full bg-primary flex items-center justify-center text-3xl font-bold text-primary-foreground mx-auto mb-4 shadow-lg">
            {partnerProfile?.displayName?.[0]?.toUpperCase() ?? "?"}
          </div>
          <h2 className="text-2xl font-bold">{partnerProfile?.displayName}</h2>
          <div className="flex items-center justify-center gap-2 text-muted-foreground mt-1">
            {partnerProfile?.age && <span>{partnerProfile.age}岁</span>}
            {partnerProfile?.age && partnerProfile?.hometown && <span>·</span>}
            {partnerProfile?.hometown && <span>{partnerProfile.hometown}</span>}
          </div>
          <p className="text-muted-foreground text-sm">
            {GRADE_MAP[partnerProfile?.grade] ?? partnerProfile?.grade} · {partnerProfile?.major}
          </p>
          <div className="flex items-center justify-center gap-2 mt-2">
            {partnerProfile?.mbti && (
              <Badge variant="secondary">{partnerProfile.mbti}</Badge>
            )}
            {partnerProfile?.height && (
              <Badge variant="outline">{partnerProfile.height}cm</Badge>
            )}
            {partnerProfile?.weight && (
              <Badge variant="outline">{partnerProfile.weight}kg</Badge>
            )}
          </div>
        </motion.div>

        {/* Basic Info */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">基本信息</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-4 text-center">
                {partnerProfile?.age && (
                  <div className="bg-muted/30 rounded-lg p-2">
                    <p className="text-xs text-muted-foreground">年龄</p>
                    <p className="font-semibold">{partnerProfile.age}岁</p>
                  </div>
                )}
                {partnerProfile?.height && (
                  <div className="bg-muted/30 rounded-lg p-2">
                    <p className="text-xs text-muted-foreground">身高</p>
                    <p className="font-semibold">{partnerProfile.height}cm</p>
                  </div>
                )}
                {partnerProfile?.weight && (
                  <div className="bg-muted/30 rounded-lg p-2">
                    <p className="text-xs text-muted-foreground">体重</p>
                    <p className="font-semibold">{partnerProfile.weight}kg</p>
                  </div>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">性别</span>
                <span>{GENDER_MAP[partnerProfile?.gender] ?? partnerProfile?.gender ?? "未填写"}</span>
              </div>
              {partnerProfile?.hometown && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">家乡</span>
                  <span>{partnerProfile.hometown}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* 学业背景 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
        >
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">学业背景</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">年级</span>
                <span>{GRADE_MAP[partnerProfile?.grade] ?? partnerProfile?.grade ?? "未填写"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">专业</span>
                <span>{partnerProfile?.major ?? "未填写"}</span>
              </div>
              {partnerProfile?.mbti && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">MBTI</span>
                  <Badge variant="secondary">{partnerProfile.mbti}</Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* 见面意愿 */}
        {partnerProfile?.willingToMeet && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <CardTitle className="text-base">见面意愿</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm">
                  {partnerProfile.willingToMeet === "yes" 
                    ? "✅ 愿意认识后尽快见面" 
                    : "🤔 对见面持保留态度"}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* 匹配偏好 */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">匹配偏好</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">期望身高</span>
                <span>{partnerProfile?.preferHeightMin ?? 150}cm - {partnerProfile?.preferHeightMax ?? 210}cm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">期望年龄</span>
                <span>{partnerProfile?.preferAgeMin ?? 18}岁 - {partnerProfile?.preferAgeMax ?? 99}岁</span>
              </div>
              {partnerProfile?.preferDegree && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">期望学历</span>
                  <span>{partnerProfile.preferDegree === "graduate" ? "研究生（硕博）" : "本科生"}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">性别偏好</span>
                <span>
                  {partnerProfile?.preferGender === "any" ? "不限" : 
                   partnerProfile?.preferGender === "male" ? "男性" : 
                   partnerProfile?.preferGender === "female" ? "女性" : "未设置"}
                </span>
              </div>
              {partnerProfile?.preferHometown && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">家乡偏好</span>
                  <span>{partnerProfile.preferHometown === "yes" ? "倾向匹配家乡" : "无所谓"}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Contact Info - 只在揭晓后显示 */}
        {partnerProfile?.wechatId && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
          >
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-primary" />
                  <CardTitle className="text-base">联系方式</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                  <span className="text-muted-foreground">微信/手机号</span>
                  <span className="font-mono font-semibold">{partnerProfile.wechatId}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  匹配成功后即可联系对方，请礼貌交流~
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Personality Tags */}
        {(partnerProfile?.valueTags?.length > 0 || partnerProfile?.mbti) && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <CardTitle className="text-base">性格特质</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {partnerProfile?.valueTags && partnerProfile.valueTags.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">价值观</p>
                    <div className="flex flex-wrap gap-2">
                      {(partnerProfile.valueTags as string[]).map((tag: string) => (
                        <Badge key={tag} variant="secondary">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Interests */}
        {partnerProfile?.interestTags && partnerProfile.interestTags.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-primary" />
                  <CardTitle className="text-base">兴趣爱好</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {(partnerProfile.interestTags as string[]).map((tag: string) => (
                    <Badge key={tag} variant="outline">{INTEREST_LABEL_MAP[tag] || tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Bio */}
        {partnerProfile?.bio && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <PenLine className="w-5 h-5 text-primary" />
                  <CardTitle className="text-base">个人简介</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground italic leading-relaxed">
                  "{partnerProfile.bio}"
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
