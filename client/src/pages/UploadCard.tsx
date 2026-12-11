import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { Heart, Upload, Clock, CheckCircle2, XCircle, ImageIcon, Shield, ArrowLeft, Loader2, Camera } from "lucide-react";
import { motion } from "framer-motion";

function StepIndicator({ current }: { current: number }) {
  const steps = ["校园认证", "完善画像", "深度问卷"];
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
            i + 1 === current ? "bg-primary text-primary-foreground" :
            i + 1 < current ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
          }`}>
            {i + 1 < current ? "✓" : i + 1}
          </div>
          <span className={`text-xs hidden sm:block ${i + 1 === current ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</span>
          {i < steps.length - 1 && <div className="w-6 h-px bg-border" />}
        </div>
      ))}
    </div>
  );
}

export default function UploadCard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: existingCard, refetch } = trpc.campusCard.getMyCard.useQuery();

  const uploadMutation = trpc.campusCard.upload.useMutation({
    onSuccess: () => {
      toast.success("校园卡已提交，等待审核！");
      refetch();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { toast.error("您上传的图片过大，请压缩后重试"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleUpload = () => {
    if (!preview) return;
    const base64 = preview.split(",")[1] ?? "";
    uploadMutation.mutate({ imageBase64: base64, mimeType: "image/jpeg" });
  };

  if (existingCard && existingCard.status !== "rejected") {
    const isPending = existingCard.status === "pending";
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
          <div className="container flex items-center h-14">
            <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <span className="font-bold">Hseek</span>
            </Link>
          </div>
        </nav>
        <div className="flex-1 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
            <StepIndicator current={1} />
            <Card className="shadow-lg border-border/60">
              <CardContent className="pt-8 pb-6 text-center">
                {isPending ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-4">
                      <Clock className="w-8 h-8 text-amber-500" />
                    </div>
                    <h3 className="font-bold text-lg mb-2">审核中</h3>
                    <p className="text-sm text-muted-foreground">管理员正在审核你的校园卡，通常 24 小时内完成</p>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h3 className="font-bold text-lg mb-2">审核通过!</h3>
                    <p className="text-sm text-muted-foreground mb-4">请继续完善个人资料</p>
                    <Button onClick={() => navigate("/onboarding/profile")} className="rounded-xl">
                      继续 →
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14">
          <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <span className="font-bold">Hseek</span>
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <StepIndicator current={1} />
          <Card className="shadow-lg border-border/60">
            <CardHeader className="text-center pb-2">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Camera className="w-7 h-7 text-primary" />
              </div>
              <CardTitle className="text-xl">上传校园卡</CardTitle>
              <CardDescription>请拍摄或上传你的校园卡正面照片</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

              {preview ? (
                <div className="relative group">
                  <img src={preview} alt="预览" className="w-full rounded-xl object-cover max-h-52 border border-border" />
                  <button onClick={() => fileRef.current?.click()}
                    className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-sm font-medium">重新选择</span>
                  </button>
                </div>
              ) : (
                <button onClick={() => fileRef.current?.click()}
                  className="w-full h-44 rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-primary">
                  <ImageIcon className="w-10 h-10" />
                  <span className="text-sm font-medium">点击上传校园卡照片</span>
                  <span className="text-xs">JPG / PNG，最大 3MB</span>
                </button>
              )}

              <div className="p-3 rounded-xl bg-muted/50 space-y-1.5">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-medium">上传须知</span>
                </div>
                {["请上传清晰可见的校园卡正面照片", "确保姓名、学号清晰可辨", "照片仅用于身份验证，不会对外展示"].map((t) => (
                  <p key={t} className="text-xs text-muted-foreground">· {t}</p>
                ))}
              </div>

              <Button onClick={handleUpload} className="w-full rounded-xl h-11" disabled={!preview || uploadMutation.isPending}>
                {uploadMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> 上传中...</> : <><Upload className="w-4 h-4 mr-2" /> 提交审核</>}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
