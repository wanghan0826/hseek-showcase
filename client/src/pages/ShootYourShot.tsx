import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, Link } from "wouter";
import { Heart, Target, ArrowLeft, Search, X, Lock, Sparkles, Loader2, Mail } from "lucide-react";
// import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/_core/hooks/useAuth";

const GRADE_MAP: Record<string, string> = {
  freshman: "大一",
  sophomore: "大二",
  junior: "大三",
  senior: "大四",
  graduate: "硕士",
  phd: "博士",
};

type SearchResult = {
  id: number | null;
  displayName: string;
  grade: string;
  major: string;
  source: string;
  wechatId?: string | null;
  email?: string | null;
  isRegistered: boolean;
};

export default function ShootYourShot() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [searchIdentifier, setSearchIdentifier] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [searched, setSearched] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);

  const { data: myShots, refetch } = trpc.shootYourShot.getMyShoots.useQuery(undefined, { enabled: isAuthenticated });

  const searchMutation = trpc.shootYourShot.searchByWechatOrEmail.useMutation({
    onSuccess: (data) => { setSearchResult(data as SearchResult); setSearched(true); },
    onError: (err: { message: string }) => { setSearchResult(null); setSearched(true); toast.error(err.message); },
  });

  const shootMutation = trpc.shootYourShot.shoot.useMutation({
    onSuccess: (data) => { 
      toast.success(data.message || "已秘密表达心意！"); 
      setSearchIdentifier(""); 
      setSearchResult(null); 
      setSearched(false); 
      refetch(); 
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const removeMutation = trpc.shootYourShot.remove.useMutation({
    onSuccess: () => { toast.success("已撤回"); refetch(); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (!isAuthenticated) { navigate("/login"); return null; }

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14 gap-3">
          <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <Target className="w-4 h-4 text-primary" />
            </div>
            <h1 className="font-bold text-lg">添加心仪对象</h1>
          </div>
        </div>
      </nav>

      <div className="container max-w-lg py-6 space-y-5">
        {/* Explainer */}
        <div>
          <Card className="border-primary/10 bg-primary/5">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-1">秘密心仪机制</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    通过校园邮箱搜索你心仪的人，秘密添加为心仪对象。若对方也将你添加为心仪对象，<span className="text-primary font-medium">在每周匹配结果施放时，系统将直接为你们配对</span>。在双向匹配前，对方不会知道你的心意。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div>
          <Card>
            <CardHeader className="pb-0">
              <CardTitle className="text-base">确认心仪对象</CardTitle>
              <p className="text-xs text-muted-foreground leading-relaxed mt-1 mb-2">
                哈机觅为保障已注册用户隐私，实现用户之间相互无法查询对方注册状态，设置了如下机制：无论该账号是否注册，你都可对该账号发出表白，但对未注册账号的表白不会生效。
              </p>
              </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input value={searchIdentifier} onChange={(e) => { setSearchIdentifier(e.target.value); setSearched(false); setSearchResult(null); }}
                    placeholder="微信号或邮箱" className="pl-9 rounded-xl h-11"
                    onKeyDown={(e) => e.key === "Enter" && searchIdentifier.trim() && searchMutation.mutate({ identifier: searchIdentifier })} />
                </div>
                <Button onClick={() => searchMutation.mutate({ identifier: searchIdentifier })} disabled={!searchIdentifier.trim() || searchMutation.isPending} className="h-11 rounded-xl">
                  {searchMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "完成"}
                </Button>
              </div>

              <div>
                {searched && (
                  <div>
                    {searchResult && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50 border border-border">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                              {searchIdentifier.trim()[0]?.toUpperCase()}
                            </div>
                            <div>
                              {/* 故意只显示输入的标识符，不使用 searchResult.displayName，以隐藏用户是否注册的信息 */}
                              <p className="text-sm font-semibold">{searchIdentifier.trim()}</p>
                            </div>
                          </div>
                        </div>
                        
                        {/* 邮件通知选项 */}
                        <div className="flex items-center space-x-2 p-3 rounded-lg bg-muted/30">
                          <Checkbox 
                            id="sendEmail" 
                            checked={sendEmail} 
                            onCheckedChange={(checked) => setSendEmail(checked as boolean)}
                          />
                          <Label htmlFor="sendEmail" className="text-sm flex items-center gap-1.5 cursor-pointer">
                            <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                            同时发送通知邮件给对方
                          </Label>
                        </div>
                        
                        <Button 
                          size="sm" 
                          onClick={() => shootMutation.mutate({ 
                            targetUserId: searchResult.id ?? undefined,
                            targetIdentifier: searchIdentifier.trim(),
                            sendEmail
                          })} 
                          disabled={shootMutation.isPending} 
                          className="rounded-lg text-xs w-full"
                        >
                          <Heart className="w-3.5 h-3.5 mr-1" /> 表白!
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* My Shots */}
        <div>
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            我的心仪列表 <span className="text-xs font-normal text-muted-foreground">({myShots?.length ?? 0} 人)</span>
          </h2>

          {!myShots?.length ? (
            <Card className="border-dashed">
              <CardContent className="pt-8 pb-8 text-center">
                <Sparkles className="w-8 h-8 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">还没有心仪对象</p>
                <p className="text-xs text-muted-foreground/60 mt-1">搜索校园邮箱，勇敢表达心意吧！</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {myShots.map((shot: any) => (
                <Card key={shot.id}>
                  <CardContent className="pt-3 pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                          {shot.targetIdentifier?.[0]?.toUpperCase() ?? "?"}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{shot.targetIdentifier}</p>
                          <p className="text-xs text-muted-foreground">
                            {shot.status === "matched" && <span className="text-primary font-medium">双向匹配！</span>}
                          </p>
                        </div>
                      </div>
                      <button onClick={() => removeMutation.mutate({ shootId: shot.id })}
                        className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
