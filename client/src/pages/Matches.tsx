import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useLocation, Link } from "wouter";
import { Heart, ArrowLeft, Loader2, ChevronRight, Eye, XCircle, Calendar } from "lucide-react";
import { motion } from "framer-motion";

export default function Matches() {
  const { isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  
  // 使用新的查询获取完整匹配历史（包括报名但未匹配的）
  const { data: matchHistory, isLoading } = trpc.match.getMyMatchHistory.useQuery(undefined, { enabled: isAuthenticated });

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) { navigate("/login"); return null; }

  // 只显示已完成的周期（过滤掉正在进行或处理中的）
  const completedHistory = matchHistory?.filter(h => h.status === 'completed') || [];

  // 分离匹配成功和未匹配的（从已完成的周期中）
  // 展开每个周期的多个匹配记录
  const successfulMatches = completedHistory
    .filter(h => h.hasMatch)
    .flatMap((h) => {
      // 如果有多个匹配，展开为多条记录
      const matches = (h.matches || [h.match]).filter(Boolean);
      return matches.map((match: any) => ({
        ...h,
        match,
        // 生成唯一的 key
        uniqueKey: `${h.cycleId}-${match.id}`,
      }));
    });
  const unmatchedCycles = completedHistory.filter(h => !h.hasMatch);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14 gap-3">
          <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-lg">我的匹配</h1>
          </div>
        </div>
      </nav>

      <div className="container max-w-2xl py-8">
        {/* 统计卡片 */}
        {completedHistory.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">累计参与</p>
                    <p className="text-2xl font-bold">{completedHistory.length} <span className="text-sm font-normal text-muted-foreground">期</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">匹配成功</p>
                    <p className="text-2xl font-bold text-primary">{successfulMatches.length} <span className="text-sm font-normal text-muted-foreground">期</span></p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {(completedHistory.length === 0) ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Heart className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-2">还没有参与过匹配</h2>
            <p className="text-sm text-muted-foreground mb-6">报名参与本周匹配，等待揭晓结果</p>
            <Button onClick={() => navigate("/dashboard")}>
              返回首页
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 匹配成功的记录 */}
            {successfulMatches.map((item: any, index: number) => (
              <motion.div
                key={item.uniqueKey}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card 
                  className="cursor-pointer hover:shadow-md transition-shadow border-primary/20"
                  onClick={() => navigate(`/match/${item.match.id}`)}
                >
                  <CardContent className="pt-5 pb-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                          <Heart className="w-6 h-6 text-primary fill-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">
                              {item.match.matchType === "shoot_your_shot" ? "Shoot Your Shot 匹配" : "匹配成功"}
                            </h3>
                            {item.match.matchType === "shoot_your_shot" && (
                              <Badge variant="default" className="text-xs">双向心仪</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {item.match.compatibilityScore ? `${item.match.compatibilityScore}% 契合度` : ""}
                            {item.match.sharedInterests?.length > 0 && ` · ${item.match.sharedInterests.length}个共同兴趣`}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {item.weekLabel} · {new Date(item.dropAt).toLocaleDateString("zh-CN")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.match.myRevealed && item.match.partnerRevealed ? (
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            已揭晓
                          </Badge>
                        ) : item.match.myRevealed ? (
                          <Badge variant="outline">等待对方</Badge>
                        ) : (
                          <Badge variant="secondary">
                            <Eye className="w-3 h-3 mr-1" />
                            待揭晓
                          </Badge>
                        )}
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}

            {/* 未匹配的记录 */}
            {unmatchedCycles.map((item: any, index: number) => (
              <motion.div
                key={item.cycleId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (successfulMatches.length + index) * 0.1 }}
              >
                <Card className="border-amber-200 bg-gradient-to-br from-amber-50/30 to-white">
                  <CardContent className="pt-5 pb-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                          <XCircle className="w-6 h-6 text-amber-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-amber-900">本轮未匹配成功</h3>
                          <p className="text-sm text-amber-700/70">
                            本期未能找到契合的匹配对象
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {item.weekLabel} · {new Date(item.dropAt).toLocaleDateString("zh-CN")}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-amber-600 border-amber-300">
                        未匹配
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
