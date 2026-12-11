import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, Link } from "wouter";
import { Heart, Users, ArrowLeft, Search, Sparkles, Loader2, X, MessageCircle, Mail } from "lucide-react";
// import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/_core/hooks/useAuth";

type FoundUser = { 
  id: number | null; 
  displayName: string; 
  grade: string; 
  major: string;
  source: string;
  wechatId?: string | null;
  email?: string | null;
  isRegistered: boolean;
};

export default function PlayCupid() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [identifierA, setIdentifierA] = useState("");
  const [identifierB, setIdentifierB] = useState("");
  const [userA, setUserA] = useState<FoundUser | null>(null);
  const [userB, setUserB] = useState<FoundUser | null>(null);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(true);
  const [sendEmail, setSendEmail] = useState(false);

  const { data: myCupids, refetch: refetchCupids } = trpc.playCupid.getMyCupids.useQuery(undefined, { enabled: isAuthenticated });

  const searchMutation = trpc.playCupid.searchUsers.useMutation({
    onSuccess: (data) => {
      setUserA(data.userA);
      setUserB(data.userB);
      setShowForm(false);
    },
    onError: (err: { message: string }) => {
      toast.error(err.message);
      setUserA(null);
      setUserB(null);
    },
  });

  const recommendMutation = trpc.playCupid.recommend.useMutation({
    onSuccess: (data) => { 
      toast.success(data.message || "推荐成功！"); 
      setIdentifierA(""); 
      setIdentifierB(""); 
      setUserA(null); 
      setUserB(null); 
      setMessage("");
      setShowForm(true);
      refetchCupids();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const removeMutation = trpc.playCupid.remove.useMutation({
    onSuccess: () => {
      toast.success("已撤回推荐");
      refetchCupids();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (!isAuthenticated) { navigate("/login"); return null; }

  const handleSearch = () => {
    if (!identifierA.trim() || !identifierB.trim()) {
      toast.error("请输入两位朋友的微信号或邮箱");
      return;
    }
    searchMutation.mutate({ identifierA, identifierB });
  };

  const handleReset = () => {
    setUserA(null);
    setUserB(null);
    setShowForm(true);
  };

  const getSourceLabel = (source: string) => {
    return source === "wechatId" ? "微信号" : "邮箱";
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14 gap-3">
          <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-pink-50 flex items-center justify-center">
              <Users className="w-4 h-4 text-pink-500" />
            </div>
            <h1 className="font-bold text-lg">为朋友牵线</h1>
          </div>
        </div>
      </nav>

      <div className="container max-w-lg py-6 space-y-5">
        {/* Explainer */}
        <div>
          <Card className="border-pink-100 bg-pink-50/50">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-pink-100 flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4 text-pink-500" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-1">成为朋友的红娘</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    你觉得两位朋友很合适？推荐他们互相认识！系统会将你的推荐纳入匹配参考，增加他们配对的权重（+20分）。如果两人都报名了本周匹配，匹配成功率将大大提升。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Form */}
        <div>
          {showForm ? (
            <div key="form">
              <Card>
                <CardHeader className="pb-0">
                  <CardTitle className="text-base">推荐两位朋友</CardTitle>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                    哈机觅为保障已注册用户隐私，实现用户之间相互无法查询对方注册状态，设置了如下机制：无论该账号是否注册，你都可对该账号进行牵线，但对未注册账号的牵线不会生效。
                  </p>
                  </CardHeader>
                <CardContent className="pt-0 space-y-4">
                  <div>
                    <Label className="mb-2 block">朋友 A 的微信号或邮箱</Label>
                    <Input 
                      value={identifierA} 
                      onChange={(e) => setIdentifierA(e.target.value)}
                      placeholder="微信号或邮箱" 
                      className="rounded-xl h-11"
                      onKeyDown={(e) => e.key === "Enter" && identifierB && handleSearch()}
                    />
                  </div>

                  <div className="flex items-center justify-center">
                    <div className="flex items-center gap-2">
                      <div className="h-px w-12 bg-border" />
                      <Heart className="w-4 h-4 text-pink-400" />
                      <div className="h-px w-12 bg-border" />
                    </div>
                  </div>

                  <div>
                    <Label className="mb-2 block">朋友 B 的微信号或邮箱</Label>
                    <Input 
                      value={identifierB} 
                      onChange={(e) => setIdentifierB(e.target.value)}
                      placeholder="微信号或邮箱" 
                      className="rounded-xl h-11"
                      onKeyDown={(e) => e.key === "Enter" && identifierA && handleSearch()}
                    />
                  </div>

                  <Button 
                    onClick={handleSearch}
                    disabled={!identifierA.trim() || !identifierB.trim() || searchMutation.isPending} 
                    className="w-full h-11 rounded-xl"
                  >
                    {searchMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    完成
                  </Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div key="confirm">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">确认推荐</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* User A */}
                  {userA && (
                    <div className="p-3 rounded-xl bg-muted/50 border border-border">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                          {identifierA.trim()[0]?.toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{identifierA.trim()}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-center">
                    <Heart className="w-5 h-5 text-pink-400" />
                  </div>

                  {/* User B */}
                  {userB && (
                    <div className="p-3 rounded-xl bg-muted/50 border border-border">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-pink-100 flex items-center justify-center text-sm font-bold text-pink-600">
                          {identifierB.trim()[0]?.toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{identifierB.trim()}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Message */}
                  <div>
                    <Label className="mb-2 block flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" />
                      留言（可选）
                    </Label>
                    <textarea 
                      value={message} 
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="说说为什么觉得他们很合适..." 
                      rows={3} 
                      maxLength={200}
                      className="w-full rounded-xl p-3 text-sm border border-border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" 
                    />
                  </div>

                  {/* 邮件通知选项 */}
                  <div className="flex items-center space-x-2 p-3 rounded-lg bg-muted/30">
                    <Checkbox 
                      id="sendEmailCupid" 
                      checked={sendEmail} 
                      onCheckedChange={(checked) => setSendEmail(checked as boolean)}
                    />
                    <Label htmlFor="sendEmailCupid" className="text-sm flex items-center gap-1.5 cursor-pointer">
                      <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                      同时发送通知邮件给两位朋友
                    </Label>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline"
                      onClick={handleReset}
                      className="flex-1 h-11 rounded-xl"
                    >
                      重新填写
                    </Button>
                    <Button 
                      onClick={() => userA && userB && recommendMutation.mutate({ 
                        userAId: userA.id ?? undefined, 
                        userBId: userB.id ?? undefined,
                        userAIdentifier: identifierA.trim(),
                        userBIdentifier: identifierB.trim(),
                        message: message || undefined,
                        sendEmail
                      })}
                      disabled={!userA || !userB || recommendMutation.isPending} 
                      className="flex-1 h-11 rounded-xl"
                    >
                      {recommendMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Heart className="w-4 h-4 mr-2" />}
                      确认牵线
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* History */}
        {myCupids && myCupids.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold mb-3">我的牵线记录</h2>
            <div className="space-y-2">
              {myCupids.map((c: any) => (
                <Card key={c.id}>
                  <CardContent className="pt-3 pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Sparkles className="w-4 h-4 text-pink-400 shrink-0" />
                        <span className="text-sm truncate">
                          {c.userAIdentifier} 
                          <span className="text-muted-foreground mx-1">↔</span> 
                          {c.userBIdentifier}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                          c.status === "accepted" ? "bg-green-50 text-green-600" : 
                          "bg-muted text-muted-foreground"
                        }`}>
                          {c.status === "accepted" ? "已接受" : "等待中"}
                        </span>
                        {c.cupidUserId === (myCupids as any)[0]?.cupidUserId && (
                          <button 
                            onClick={() => removeMutation.mutate({ cupidId: c.id })}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="撤回推荐"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    {c.message && (
                      <p className="text-xs text-muted-foreground mt-2 pl-6 border-l-2 border-pink-200">
                        "{c.message}"
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
