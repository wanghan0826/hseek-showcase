import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, Link } from "wouter";
import { Heart, ChevronRight, ChevronLeft, User, Sparkles, BookOpen, Palette, PenLine, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const MBTI_LIST = ["INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP","ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP","unknown"];
const MBTI_LABELS: Record<string, string> = {
  INTJ: "INTJ", INTP: "INTP", ENTJ: "ENTJ", ENTP: "ENTP",
  INFJ: "INFJ", INFP: "INFP", ENFJ: "ENFJ", ENFP: "ENFP",
  ISTJ: "ISTJ", ISFJ: "ISFJ", ESTJ: "ESTJ", ESFJ: "ESFJ",
  ISTP: "ISTP", ISFP: "ISFP", ESTP: "ESTP", ESFP: "ESFP",
  unknown: "我不清楚"
};
const VALUE_TAGS = ["家庭", "事业", "自由", "创造力", "冒险", "稳定", "学习", "艺术", "运动", "美食", "旅行", "音乐", "科技", "自然", "社交", "独处"];
const INTEREST_TAGS = ["编程", "摄影", "绘画", "音乐", "电影", "读书", "健身", "跑步", "游泳", "爬山", "烹饪", "游戏", "动漫", "咖啡", "茶道", "舞蹈", "写作", "设计", "数学", "物理"];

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

function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
        selected ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80"
      }`}>
      {label}
    </button>
  );
}

export default function ProfileSetup() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    displayName: "", gender: "", grade: "",
    major: "", mbti: "", valueTags: [] as string[], interestTags: [] as string[], bio: "", preferGender: "any",
  });

  const updateMutation = trpc.profile.update.useMutation({
    onSuccess: () => { toast.success("个人资料已保存！"); navigate("/onboarding/questionnaire"); },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const toggleTag = (field: "valueTags" | "interestTags", tag: string, max: number) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(tag) ? prev[field].filter((t) => t !== tag) : prev[field].length < max ? [...prev[field], tag] : prev[field],
    }));
  };

  const handleSubmit = () => {
    if (!form.displayName || !form.gender || !form.grade) { toast.error("请填写必填项"); return; }
    updateMutation.mutate({
      ...form, gender: form.gender as any,
      grade: form.grade as any, mbti: form.mbti as any, preferGender: form.preferGender as any, isProfileComplete: true,
    });
  };

  const stepMeta = [
    { title: "基本信息", subtitle: "让大家认识你", icon: User },
    { title: "学业背景", subtitle: "你在哪里学习", icon: BookOpen },
    { title: "性格标签", subtitle: "你是什么样的人", icon: Sparkles },
    { title: "兴趣爱好", subtitle: "你喜欢做什么", icon: Palette },
    { title: "关于我", subtitle: "用你自己的话介绍自己", icon: PenLine },
  ];

  const canProceed = [form.displayName.trim() && form.gender, form.grade, form.mbti, form.interestTags.length > 0, true][step];
  const Icon = stepMeta[step]?.icon || User;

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
        <div className="w-full max-w-lg">
          <StepIndicator current={2} />

          {/* Progress bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>步骤 {step + 1} / {stepMeta.length}</span>
              <span>{stepMeta[step]?.title}</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${((step + 1) / stepMeta.length) * 100}%` }} />
            </div>
          </div>

          <Card className="shadow-lg border-border/60">
            <CardHeader className="text-center pb-2">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <Icon className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-xl">{stepMeta[step]?.title}</CardTitle>
              <CardDescription>{stepMeta[step]?.subtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>

                  {step === 0 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>昵称 *</Label>
                        <Input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="你希望别人怎么称呼你" className="rounded-xl h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label>性别 *</Label>
                        <div className="flex gap-2 flex-wrap">
                          {[["male","男"],["female","女"]].map(([v,l]) => (
                            <Chip key={v} label={l} selected={form.gender===v} onClick={() => setForm({...form,gender:v})} />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>希望匹配</Label>
                        <div className="flex gap-2 flex-wrap">
                          {[["any","不限"],["male","男生"],["female","女生"]].map(([v,l]) => (
                            <Chip key={v} label={l} selected={form.preferGender===v} onClick={() => setForm({...form,preferGender:v})} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>年级 *</Label>
                        <div className="flex gap-2 flex-wrap">
                          {[["freshman","大一"],["sophomore","大二"],["junior","大三"],["senior","大四"],["graduate","研究生"],["phd","博士"]].map(([v,l]) => (
                            <Chip key={v} label={l} selected={form.grade===v} onClick={() => setForm({...form,grade:v})} />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>专业</Label>
                        <Input value={form.major} onChange={(e) => setForm({...form,major:e.target.value})} placeholder="例如：计算机科学与技术" className="rounded-xl h-11" />
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>MBTI *</Label>
                        <div className="grid grid-cols-4 gap-2">
                          {MBTI_LIST.map((m) => <Chip key={m} label={MBTI_LABELS[m]} selected={form.mbti===m} onClick={() => setForm({...form,mbti:m})} />)}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>核心价值观（最多 5 个）</Label>
                        <div className="flex gap-2 flex-wrap">
                          {VALUE_TAGS.map((t) => <Chip key={t} label={t} selected={form.valueTags.includes(t)} onClick={() => toggleTag("valueTags",t,5)} />)}
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-3">
                      <Label>兴趣爱好 *（至少 1 个，最多 10 个）</Label>
                      <div className="flex gap-2 flex-wrap">
                        {INTEREST_TAGS.map((t) => <Chip key={t} label={t} selected={form.interestTags.includes(t)} onClick={() => toggleTag("interestTags",t,10)} />)}
                      </div>
                      <p className="text-xs text-muted-foreground">已选 {form.interestTags.length} / 10</p>
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-3">
                      <Label>个人简介（可选）</Label>
                      <textarea value={form.bio} onChange={(e) => setForm({...form,bio:e.target.value})}
                        placeholder="用几句话介绍一下自己，让匹配对象更了解你..." rows={5} maxLength={300}
                        className="w-full rounded-xl p-3 text-sm border border-border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
                      <p className="text-xs text-muted-foreground text-right">{form.bio.length} / 300</p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="flex gap-3 mt-6">
                {step > 0 && (
                  <Button variant="outline" onClick={() => setStep(step-1)} className="flex-1 h-11 rounded-xl">
                    <ChevronLeft className="w-4 h-4 mr-1" /> 上一步
                  </Button>
                )}
                {step < stepMeta.length - 1 ? (
                  <Button onClick={() => setStep(step+1)} disabled={!canProceed} className="flex-1 h-11 rounded-xl">
                    下一步 <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button onClick={handleSubmit} disabled={updateMutation.isPending} className="flex-1 h-11 rounded-xl">
                    {updateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                    完成设置
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
