import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, Mail, CreditCard, ArrowLeft, Loader2, CheckCircle2, Upload, MapPin } from "lucide-react";
import { CAMPUS_EMAIL_DOMAINS, getSchoolFromEmail } from "@shared/const";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import TermsModal from "@/components/TermsModal";

type City = 'shenzhen' | 'harbin';

const CITY_CONFIG: Record<City, { name: string; icon: string; fullName: string }> = {
  shenzhen: { name: '深圳', icon: '🏙️', fullName: '深圳市高校' },
  harbin: { name: '哈尔滨', icon: '❄️', fullName: '哈尔滨市高校' },
};

type RegPath = "choose" | "campus_email" | "other_email" | "terms";

export default function Register() {
  const search = useSearch();
  const [path, setPath] = useState<RegPath>("choose");
  const [emailPrefix, setEmailPrefix] = useState("");
  // 深圳默认使用清华邮箱
  const [emailDomain, setEmailDomain] = useState<string>("@mails.tsinghua.edu.cn");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submittedOther, setSubmittedOther] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [pendingPath, setPendingPath] = useState<RegPath | null>(null);
  
  // 固定为深圳
  const city = 'shenzhen' as const;
  const cityConfig = CITY_CONFIG[city];

  const sendMagicLink = trpc.auth.sendMagicLink.useMutation({
    onSuccess: () => {
      setSent(true);
      toast.success("验证链接已发送！请查看邮箱");
    },
    onError: (err) => toast.error(err.message),
  });

  const registerWithCard = trpc.auth.registerWithCard.useMutation({
    onSuccess: () => {
      setSubmittedOther(true);
      toast.success("提交成功！等待管理员审核");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCampusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailPrefix.trim()) {
      toast.error("请填写邮箱前缀");
      return;
    }
    const fullEmail = emailPrefix.trim() + emailDomain;
    setEmail(fullEmail);
    // 固定传入 shenzhen
    sendMagicLink.mutate({ 
      email: fullEmail, 
      origin: window.location.origin,
      location: 'shenzhen'
    });
  };

  const ALLOWED_IMAGE_TYPES = ['image/heic', 'image/heif', 'image/jpeg', 'image/png'];
  const ALLOWED_IMAGE_EXTENSIONS = ['.heic', '.heif', '.jpg', '.jpeg', '.png'];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    
    // 校验文件格式
    const fileName = f.name.toLowerCase();
    const hasValidExtension = ALLOWED_IMAGE_EXTENSIONS.some(ext => fileName.endsWith(ext));
    const hasValidMimeType = ALLOWED_IMAGE_TYPES.includes(f.type) || f.type === '';
    
    if (!hasValidExtension || !hasValidMimeType) {
      toast.error("仅支持 HEIC、JPG、JPEG、PNG 格式的图片");
      return;
    }
    
    if (f.size > 3 * 1024 * 1024) {
      toast.error("您上传的图片过大，请压缩后重试");
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const handleOtherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !file) {
      toast.error("请填写邮箱并上传学生证照片");
      return;
    }
    // Convert file to base64
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      // 固定传入 shenzhen
      registerWithCard.mutate({
        email,
        cardImageBase64: base64,
        cardImageMimeType: file.type,
        origin: window.location.origin,
        location: 'shenzhen',
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-center h-14">
          <span className="font-bold">Hseek</span>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4">
        <AnimatePresence mode="wait">
          {/* Step 1: Choose path */}
          {path === "choose" && (
            <motion.div
              key="choose"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-md space-y-4"
            >
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-primary" />
                </div>
                {/* ✅ 城市标识 */}
                <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-semibold px-3 py-1.5 rounded-full mb-3">
                  <MapPin className="w-4 h-4" />
                  {cityConfig.icon} {cityConfig.fullName}
                </div>
                <h1 className="text-2xl font-extrabold">加入 Hseek</h1>
                <p className="text-muted-foreground mt-2">选择你的注册方式</p>
              </div>

              <Card className="cursor-pointer hover:shadow-md hover:border-primary/40 transition-all" onClick={() => { setPendingPath("campus_email"); setShowTerms(true); }}>
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Mail className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold">校园邮箱验证</h3>
                    <p className="text-sm text-muted-foreground">支持清华、北大、南科大、深大等深圳高校邮箱，快速验证</p>
                  </div>
                  <div className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-semibold">推荐</div>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md hover:border-primary/40 transition-all" onClick={() => { setPendingPath("other_email"); setShowTerms(true); }}>
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center shrink-0">
                    <CreditCard className="w-6 h-6 text-accent-foreground" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold">其他邮箱 + 学生证</h3>
                    <p className="text-sm text-muted-foreground">上传学生证照片，等待人工审核</p>
                  </div>
                </CardContent>
              </Card>

              <p className="text-center text-sm text-muted-foreground pt-4">
                已有账号？
                <Link href="/login/shenzhen" className="text-primary font-semibold ml-1 hover:underline">
                  登录
                </Link>
              </p>
              <p className="text-center text-xs text-muted-foreground pt-2">
                哈尔滨高校用户？
                <Link href="/register/harbin" className="text-primary hover:underline ml-1">
                  前往哈尔滨入口
                </Link>
              </p>
            </motion.div>
          )}

          {/* Path A: Campus email */}
          {path === "campus_email" && (
            <motion.div
              key="campus"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-md"
            >
              <Card className="shadow-lg border-border/60">
                <CardHeader className="text-center pb-2">
                  <button onClick={() => setPath("choose")} className="absolute left-6 top-6 text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <Mail className="w-7 h-7 text-primary" />
                  </div>
                  <CardTitle className="text-xl">校园邮箱注册</CardTitle>
                  <CardDescription>选择你的学校，填写校园邮箱前缀</CardDescription>
                </CardHeader>
                <CardContent>
                  {sent ? (
                    <div className="text-center py-6">
                      <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
                      <h3 className="font-bold text-lg mb-2">验证链接已发送!</h3>
                      <p className="text-muted-foreground text-sm">
                        请查看 <span className="font-semibold text-foreground">{email}</span> 的收件箱，
                        点击链接完成验证。
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleCampusSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="campus-email">校园邮箱</Label>
                        <div className="flex gap-2">
                          <Input
                            id="campus-email"
                            type="text"
                            placeholder="邮箱前缀"
                            value={emailPrefix}
                            onChange={(e) => setEmailPrefix(e.target.value)}
                            className="rounded-xl h-11 flex-1"
                          />
                          <Select value={emailDomain} onValueChange={setEmailDomain}>
                            <SelectTrigger className="w-[200px] rounded-xl h-11">
                              <SelectValue placeholder="选择学校" />
                            </SelectTrigger>
                            <SelectContent>
                              {CAMPUS_EMAIL_DOMAINS.map((domain) => {
                                const school = getSchoolFromEmail("test" + domain);
                                // 为深圳大学不同后缀添加年级说明
                                let label = `${domain} (${school})`;
                                if (domain === "@mails.szu.edu.cn") {
                                  label = `${domain} (${school} - 2024级及以后)`;
                                } else if (domain === "@email.szu.edu.cn") {
                                  label = `${domain} (${school} - 2023级及以前)`;
                                }
                                return (
                                  <SelectItem key={domain} value={domain}>
                                    {label}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </div>
                        <p className="text-xs text-muted-foreground">完整邮箱：{emailPrefix.trim() || "yourname"}{emailDomain}</p>
                      </div>
                      <Button
                        type="submit"
                        className="w-full rounded-xl h-11"
                        disabled={sendMagicLink.isPending || !emailPrefix.trim()}
                      >
                        {sendMagicLink.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                        发送验证链接
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Path B: Other email + student card */}
          {path === "other_email" && (
            <motion.div
              key="other"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-md"
            >
              <Card className="shadow-lg border-border/60">
                <CardHeader className="text-center pb-2">
                  <button onClick={() => setPath("choose")} className="absolute left-6 top-6 text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-3">
                    <CreditCard className="w-7 h-7 text-accent-foreground" />
                  </div>
                  <CardTitle className="text-xl">学生证注册</CardTitle>
                  <CardDescription>填写邮箱并上传学生证照片，审核通过后即可登录</CardDescription>
                </CardHeader>
                <CardContent>
                  {submittedOther ? (
                    <div className="text-center py-6">
                      <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
                      <h3 className="font-bold text-lg mb-2">提交成功!</h3>
                      <p className="text-muted-foreground text-sm">
                        管理员审核通过后，我们会向 <span className="font-semibold text-foreground">{email}</span> 发送登录链接。
                        通常需要 1-2 个工作日。
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleOtherSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="other-email">邮箱地址</Label>
                        <Input
                          id="other-email"
                          type="email"
                          placeholder="your@email.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="rounded-xl h-11"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="whitespace-pre-line">
                        {`学生证 / 校园卡照片
                        （请将照片与真实姓名打码，保留学号与学校信息）`}
                        </Label>
                        <div
                          className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/40 transition-colors"
                          onClick={() => document.getElementById("card-upload")?.click()}
                        >
                          {preview ? (
                            <img src={preview} alt="preview" className="max-h-40 mx-auto rounded-lg" />
                          ) : (
                            <>
                              <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                              <p className="text-sm text-muted-foreground">点击上传照片</p>
                              <p className="text-xs text-muted-foreground mt-1">支持 HEIC / JPG / JPEG / PNG，最大 3MB</p>
                              <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
                                <p className="text-xs text-amber-700 leading-relaxed">
                                  💡 建议优先采用校园邮箱注册。<br/>
                                  上传图片所需时间视文件大小可能花费数秒至数分钟，请保持在该界面耐心等待。
                                </p>
                              </div>
                            </>
                          )}
                          <input
                            id="card-upload"
                            type="file"
                            accept=".heic,.heif,.jpg,.jpeg,.png"
                            className="hidden"
                            onChange={handleFileChange}
                          />
                        </div>
                      </div>
                      <Button
                        type="submit"
                        className="w-full rounded-xl h-11"
                        disabled={registerWithCard.isPending || !email || !file}
                      >
                        {registerWithCard.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                        提交审核
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 使用条款弹窗 */}
        <TermsModal
          isOpen={showTerms}
          onAccept={() => {
            setShowTerms(false);
            if (pendingPath) {
              setPath(pendingPath);
              setPendingPath(null);
            }
          }}
          onDecline={() => {
            setShowTerms(false);
            setPendingPath(null);
            toast.error("您需要同意使用条款才能继续注册");
          }}
        />
      </div>
    </div>
  );
}
