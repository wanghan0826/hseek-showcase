import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Loader2, CheckCircle2, Mail, MapPin } from "lucide-react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { motion } from "framer-motion";

type City = 'shenzhen' | 'harbin';
const IS_SHOWCASE = import.meta.env.VITE_SHOWCASE_MODE === "true";
const DEMO_EMAIL = "demo@example.com";

const CITY_CONFIG: Record<City, { name: string; icon: string; fullName: string }> = {
  shenzhen: { name: '深圳', icon: '🏙️', fullName: '深圳市高校' },
  harbin: { name: '哈尔滨', icon: '❄️', fullName: '哈尔滨市高校' },
};

export default function Login() {
  const search = useSearch();
  const [email, setEmail] = useState(IS_SHOWCASE ? DEMO_EMAIL : "");
  const [sent, setSent] = useState(false);
  
  // 固定为深圳
  const cityConfig = CITY_CONFIG['shenzhen'];

  const sendMagicLink = trpc.auth.sendMagicLink.useMutation({
    onSuccess: () => {
      setSent(true);
      toast.success("验证链接已发送！");
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const demoLogin = trpc.auth.demoLogin.useMutation({
    onSuccess: () => {
      toast.success("已进入测试账号，未发送真实邮件");
      window.location.href = "/dashboard";
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (IS_SHOWCASE) {
      demoLogin.mutate();
      return;
    }
    // 固定传入 shenzhen
    sendMagicLink.mutate({ email, origin: window.location.origin, location: 'shenzhen' });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14">
          <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="font-bold">Hseek</span>
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Card className="shadow-lg border-border/60">
            <CardHeader className="text-center pb-2">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Mail className="w-7 h-7 text-primary" />
              </div>
              {/* ✅ 城市标识 */}
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-semibold px-3 py-1.5 rounded-full mb-3">
                <MapPin className="w-4 h-4" />
                {cityConfig.icon} {cityConfig.fullName}
              </div>
              <CardTitle className="text-xl">欢迎回来</CardTitle>
              <CardDescription>{IS_SHOWCASE ? "简历项目交互演示" : "深圳市高校用户登录"}</CardDescription>
            </CardHeader>
            <CardContent>
              {sent ? (
                <div className="text-center py-6">
                  <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
                  <h3 className="font-bold text-lg mb-2">链接已发送!</h3>
                  <p className="text-muted-foreground text-sm">
                    请查看 <span className="font-semibold text-foreground">{email}</span> 的收件箱
                  </p>
                  <Button variant="ghost" className="mt-4 text-primary" onClick={() => setSent(false)}>
                    重新发送
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {IS_SHOWCASE && (
                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
                      <p className="font-semibold text-primary mb-1">测试账号 · 已自动填充</p>
                      <p className="text-muted-foreground">点击下方按钮会直接进入演示，不会发送邮件，也不会访问真实用户数据。</p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="email">邮箱地址</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={IS_SHOWCASE ? DEMO_EMAIL : email}
                      onChange={(e) => setEmail(e.target.value)}
                      readOnly={IS_SHOWCASE}
                      className="rounded-xl h-11"
                    />
                  </div>
                  <Button type="submit" className="w-full rounded-xl h-11" disabled={sendMagicLink.isPending || demoLogin.isPending || (!IS_SHOWCASE && !email)}>
                    {(sendMagicLink.isPending || demoLogin.isPending) && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    {IS_SHOWCASE ? "发送登录链接（演示直达）" : "发送登录链接"}
                  </Button>
                  {!IS_SHOWCASE && <p className="text-center text-sm text-muted-foreground">
                    还没有账号？
                    <Link href="/register/shenzhen" className="text-primary font-semibold ml-1 hover:underline">
                      注册
                    </Link>
                  </p>}
                  <p className="text-center text-xs text-muted-foreground">
                    哈尔滨高校用户？
                    <Link href="/login/harbin" className="text-primary hover:underline ml-1">
                      前往哈尔滨入口
                    </Link>
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
