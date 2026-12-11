import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Heart, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function AuthVerify() {
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  const verifyMutation = trpc.auth.verifyMagicLink.useMutation({
    onSuccess: (data) => {
      setStatus("success");
      setTimeout(() => {
        const user = data.user;
        if (user.accountStatus === "pending_card") navigate("/onboarding/card");
        else if (user.accountStatus === "pending_profile") navigate("/onboarding/profile");
        else navigate("/dashboard");
      }, 1500);
    },
    onError: (err) => {
      setStatus("error");
      setErrorMsg(err.message);
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (!token) {
      setStatus("error");
      setErrorMsg("无效的登录链接，缺少验证令牌");
      return;
    }
    verifyMutation.mutate({ token });
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm">
        <Card className="shadow-lg border-border/60">
          <CardContent className="pt-8 pb-6 text-center">
            {status === "loading" && (
              <>
                <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
                <h2 className="font-bold text-lg mb-2">正在验证...</h2>
                <p className="text-sm text-muted-foreground">请稍候，正在确认你的身份</p>
              </>
            )}
            {status === "success" && (
              <>
                <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
                <h2 className="font-bold text-lg mb-2">验证成功!</h2>
                <p className="text-sm text-muted-foreground">正在跳转...</p>
              </>
            )}
            {status === "error" && (
              <>
                <XCircle className="w-14 h-14 text-destructive mx-auto mb-4" />
                <h2 className="font-bold text-lg mb-2">验证失败，可能在其他设备登录过，请重新请求登陆邮件</h2>
                <p className="text-sm text-muted-foreground mb-4">{errorMsg}</p>
                <Link href="/login">
                  <Button variant="outline" className="rounded-xl">重新登录</Button>
                </Link>
              </>
            )}
          </CardContent>
        </Card>
        <div className="flex items-center justify-center gap-2 mt-6 text-muted-foreground text-sm">
          <span>Hseek</span>
        </div>
      </motion.div>
    </div>
  );
}
