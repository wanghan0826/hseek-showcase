import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, Link, useRoute } from "wouter";
import { Heart, ChevronRight, ChevronLeft, User, Sparkles, BookOpen, Palette, PenLine, Loader2, Save, ArrowLeft, School } from "lucide-react";
import { getSchoolFromEmail } from "@shared/const";
// import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

const MBTI_LIST = ["INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP","ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP","unknown"];
const MBTI_LABELS: Record<string, string> = {
  INTJ: "INTJ", INTP: "INTP", ENTJ: "ENTJ", ENTP: "ENTP",
  INFJ: "INFJ", INFP: "INFP", ENFJ: "ENFJ", ENFP: "ENFP",
  ISTJ: "ISTJ", ISFJ: "ISFJ", ESTJ: "ESTJ", ESFJ: "ESFJ",
  ISTP: "ISTP", ISFP: "ISFP", ESTP: "ESTP", ESFP: "ESFP",
  unknown: "我不清楚"
};

// 外部邮箱注册用户可选的学校列表
const SCHOOL_OPTIONS = [
  "哈尔滨工业大学",
  "清华大学",
  "北京大学",
  "南方科技大学",
  "深圳大学"
];
const VALUE_TAGS = ["家庭", "事业", "自由", "创造力", "冒险", "稳定", "学习", "艺术", "运动", "美食", "旅行", "音乐", "科技", "自然", "社交", "独处"];
const INTEREST_TAGS = ["编程", "摄影", "绘画", "音乐", "电影", "读书", "健身", "跑步", "游泳", "爬山", "烹饪", "游戏", "动漫", "咖啡", "茶道", "舞蹈", "写作", "设计", "数学", "物理"];

// 中国34个省级行政区
const CHINA_PROVINCES = [
  "北京", "天津", "上海", "重庆",
  "河北", "山西", "辽宁", "吉林", "黑龙江",
  "江苏", "浙江", "安徽", "福建", "江西", "山东",
  "河南", "湖北", "湖南", "广东", "海南",
  "四川", "贵州", "云南", "陕西", "甘肃", "青海", "台湾",
  "内蒙古", "广西", "西藏", "宁夏", "新疆",
  "香港", "澳门"
];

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

// 步骤指示器组件（onboarding 模式使用）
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

export default function Profile() {
  const [, navigate] = useLocation();
  const [isOnboarding] = useRoute("/onboarding/profile");
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormInitialized, setIsFormInitialized] = useState(false);
  const [form, setForm] = useState({
    displayName: "", gender: "", school: "哈尔滨工业大学", grade: "",
    major: "", mbti: "", valueTags: [] as string[], interestTags: [] as string[], bio: "", wechatId: "", preferGender: "any",
    // 个人基本信息
    height: undefined as number | undefined,
    weight: undefined as number | undefined,
    age: undefined as number | undefined,
    hometown: "",
    // 匹配偏好设置
    preferSchool: "any" as "same_school" | "other_school" | "any",
    preferHeightMin: 150,
    preferHeightMax: 210,
    preferWeightMin: 0,
    preferWeightMax: 200,
    preferAgeMin: 18,
    preferAgeMax: 99,
    preferDegree: "" as "graduate" | "undergraduate" | "any" | "",
    preferHometown: "" as "yes" | "no_preference" | "",
    // 其他
    willingToMeet: "" as "yes" | "not_sure" | "",
  });

  // 获取现有资料（禁用窗口聚焦时重新获取，避免切屏时重置表单）
  const { data: profile, isLoading: profileLoading } = trpc.profile.get.useQuery(undefined, {
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000, // 5分钟内认为数据新鲜
  });
  
  // 获取用户当前状态
  const { data: userData, refetch: refetchUser } = trpc.auth.me.useQuery(undefined, {
    refetchOnWindowFocus: false,
  });
  
  // 获取问卷状态
  const { data: questionnaire } = trpc.questionnaire.get.useQuery(undefined, {
    refetchOnWindowFocus: false,
  });

  // 判断是否为校园邮箱用户（必须在 useEffect 之前定义）
  const campusEmail = user?.email || "";
  const detectedSchool = campusEmail ? getSchoolFromEmail(campusEmail) : null;

  // 从 localStorage 加载草稿
  useEffect(() => {
    const savedDraft = localStorage.getItem(`profile_draft_${user?.id}`);
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setForm(prev => ({ ...prev, ...parsed }));
        setIsFormInitialized(true);
        toast.success("已恢复之前的填写进度");
      } catch (e) {
        console.error("Failed to parse profile draft:", e);
      }
    }
  }, [user?.id]);

  // 保存草稿到 localStorage
  useEffect(() => {
    if (isFormInitialized && user?.id) {
      localStorage.setItem(`profile_draft_${user.id}`, JSON.stringify(form));
    }
  }, [form, isFormInitialized, user?.id]);

  useEffect(() => {
    if (profileLoading) return;
    
    // 只在表单未初始化时设置数据，避免切屏后覆盖用户输入
    if (!isFormInitialized) {
      if (profile) {
        // 如果是校园邮箱用户且没有学校信息，自动填充学校
        // 外部邮箱用户默认使用哈尔滨工业大学
        const userSchool = detectedSchool || (profile as any).school || "哈尔滨工业大学";
        
        setForm({
          displayName: profile.displayName || "",
          gender: profile.gender || "",
          school: userSchool,
          grade: profile.grade || "",
          major: profile.major || "",
          mbti: profile.mbti || "",
          valueTags: (profile.valueTags as string[]) || [],
          interestTags: (profile.interestTags as string[]) || [],
          bio: profile.bio || "",
          wechatId: (profile as any).wechatId || "",
          preferGender: profile.preferGender || "any",
          // 新增字段
          height: (profile as any).height || undefined,
          weight: (profile as any).weight || undefined,
          age: (profile as any).age || undefined,
          willingToMeet: (profile as any).willingToMeet || "",
          // 家乡和匹配偏好
          hometown: (profile as any).hometown || "",
          preferSchool: (profile as any).preferSchool || "any",
          preferHeightMin: (profile as any).preferHeightMin || 150,
          preferHeightMax: (profile as any).preferHeightMax || 210,
          preferWeightMin: (profile as any).preferWeightMin || 0,
          preferWeightMax: (profile as any).preferWeightMax || 200,
          preferAgeMin: (profile as any).preferAgeMin || 18,
          preferAgeMax: (profile as any).preferAgeMax || 99,
          preferDegree: (profile as any).preferDegree || "",
          preferHometown: (profile as any).preferHometown || "",
        });
      } else if (detectedSchool) {
        // 新用户且是校园邮箱，预填充学校
        setForm(prev => ({ ...prev, school: detectedSchool }));
      } else {
        // 新用户且是外部邮箱，默认选择哈尔滨工业大学
        setForm(prev => ({ ...prev, school: "哈尔滨工业大学" }));
      }
      // 标记表单已初始化
      setIsFormInitialized(true);
    }
    // 无论 profile 是否存在，加载完成后都要设置 isLoading 为 false
    setIsLoading(false);
  }, [profile, profileLoading, detectedSchool, isFormInitialized]);

  const updateMutation = trpc.profile.update.useMutation({
    onSuccess: async () => {
      // 清除草稿
      if (user?.id) {
        localStorage.removeItem(`profile_draft_${user.id}`);
      }
      
      // 根据模式显示不同的提示和跳转
      if (isOnboarding) {
        toast.success("个人资料已保存！");
        // onboarding 模式：跳转到问卷页面
        navigate("/onboarding/questionnaire");
      } else {
        toast.success("资料保存成功，请点击左上角退出");
        // 刷新用户状态
        await refetchUser();
        // 如果之前是 pending_profile 状态，现在可以跳转到 dashboard
        if (userData?.accountStatus === "pending_profile") {
          navigate("/dashboard");
        }
      }
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const toggleTag = (field: "valueTags" | "interestTags", tag: string, max: number) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(tag) ? prev[field].filter((t) => t !== tag) : prev[field].length < max ? [...prev[field], tag] : prev[field],
    }));
  };

  // 判断是否为校园邮箱用户
  const isCampusUser = detectedSchool !== null;

  const handleSubmit = () => {
    // 校验所有必填字段
    const missingFields: string[] = [];
    
    // 第一页：基本信息
    if (!form.displayName.trim()) missingFields.push("姓名");
    if (!form.gender) missingFields.push("性别");
    if (!form.school) missingFields.push("学校");
    if (!form.height) missingFields.push("身高");
    if (!form.weight) missingFields.push("体重");
    if (!form.age) missingFields.push("年龄");
    if (!form.hometown.trim()) missingFields.push("家乡");
    if (!form.wechatId.trim()) missingFields.push("微信号");
    
    // 第二页：匹配偏好
    if (!form.preferGender) missingFields.push("性别匹配偏好");
    if (!form.preferSchool) missingFields.push("学校匹配偏好");
    if (!form.preferDegree) missingFields.push("期望对方学历");
    if (!form.preferHometown) missingFields.push("是否希望对方是同乡");
    
    // 第三页：学业背景
    if (!form.grade) missingFields.push("年级");
    if (!form.major.trim()) missingFields.push("专业");
    
    // 第四页：性格标签
    if (!form.mbti) missingFields.push("MBTI");
    if (form.valueTags.length === 0) missingFields.push("价值观标签");
    
    // 第五页：兴趣爱好
    if (form.interestTags.length === 0) missingFields.push("兴趣标签");
    
    // 第六页：个人介绍
    if (!form.bio.trim()) missingFields.push("个人简介");
    
    if (missingFields.length > 0) {
      toast.error(`请检查是否填写完整个人信息：${missingFields.join("、")}`);
      return;
    }
    
    updateMutation.mutate({
      ...form, 
      gender: form.gender as any, 
      grade: form.grade as any, 
      mbti: form.mbti as any, 
      preferGender: form.preferGender as any, 
      isProfileComplete: true,
      // 匹配偏好
      preferSchool: form.preferSchool,
      preferWeightMin: form.preferWeightMin,
      preferWeightMax: form.preferWeightMax,
      // 空字符串转为 undefined
      willingToMeet: form.willingToMeet || undefined,
      preferDegree: form.preferDegree || undefined,
      preferHometown: form.preferHometown || undefined,
    });
  };

  const stepMeta = [
    { title: "基本信息", subtitle: "让大家认识你", icon: User },
    { title: "匹配偏好", subtitle: "你希望匹配什么样的人", icon: Heart },
    { title: "学业背景", subtitle: "你在哪里学习", icon: BookOpen },
    { title: "性格标签", subtitle: "你是什么样的人", icon: Sparkles },
    { title: "兴趣爱好", subtitle: "你喜欢做什么", icon: Palette },
    { title: "关于我", subtitle: "用你自己的话介绍自己", icon: PenLine },
  ];

  const canProceed = [
    form.displayName.trim() && form.gender && form.height && form.weight && form.age && form.hometown && form.wechatId, 
    form.preferGender && form.preferSchool && form.preferDegree && form.preferHometown, 
    form.grade && form.major, 
    form.mbti && form.valueTags.length > 0, 
    form.interestTags.length > 0, 
    true
  ][step];
  const Icon = stepMeta[step]?.icon || User;

  if (profileLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14">
          {isOnboarding ? (
            // onboarding 模式：简单 Logo
            <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <span className="font-bold">Hseek</span>
            </Link>
          ) : (
            // 正常模式：返回按钮
            <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="font-bold">Hseek</span>
            </button>
          )}
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          {/* onboarding 模式显示步骤指示器 */}
          {isOnboarding && <StepIndicator current={2} />}
          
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
              <div key={step}>

                  {step === 0 && (
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                      <div className="space-y-2">
                        <Label>*昵称</Label>
                        <Input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="你希望别人怎么称呼你" className="rounded-xl h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label>*性别</Label>
                        <div className="flex gap-2 flex-wrap">
                          {[["male","男"],["female","女"]].map(([v,l]) => (
                            <Chip key={v} label={l} selected={form.gender===v} onClick={() => setForm({...form,gender:v})} />
                          ))}
                        </div>
                      </div>

                      {/* 学校 */}
                      <div className="space-y-2">
                        <Label>*学校</Label>
                        {isCampusUser ? (
                          <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/50 border border-border">
                            <School className="w-4 h-4 text-primary" />
                            <span className="font-medium">{detectedSchool}</span>
                            <span className="text-xs text-muted-foreground">（根据校园邮箱自动设置）</span>
                          </div>
                        ) : (
                          <Select value={form.school} onValueChange={(value) => setForm({ ...form, school: value })}>
                            <SelectTrigger className="rounded-xl h-11">
                              <SelectValue placeholder="请选择学校" />
                            </SelectTrigger>
                            <SelectContent>
                              {SCHOOL_OPTIONS.map((school) => (
                                <SelectItem key={school} value={school}>{school}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                      
                      {/* 身高 */}
                      <div className="space-y-2">
                        <Label>*身高(cm)</Label>
                        <Input 
                          type="number" 
                          value={form.height ?? ""} 
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === "") {
                              setForm({ ...form, height: undefined });
                            } else {
                              const height = parseInt(value);
                              if (!isNaN(height) && height >= 0) {
                                setForm({ ...form, height });
                              }
                            }
                          }} 
                          placeholder="例如: 170"
                          min={100}
                          max={250}
                          className="rounded-xl h-11"
                        />
                      </div>

                      {/* 体重 */}
                      <div className="space-y-2">
                        <Label>*体重(kg)</Label>
                        <Input 
                          type="number" 
                          value={form.weight ?? ""} 
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === "") {
                              setForm({ ...form, weight: undefined });
                            } else {
                              const weight = parseInt(value);
                              if (!isNaN(weight) && weight >= 0) {
                                setForm({ ...form, weight });
                              }
                            }
                          }} 
                          placeholder="例如: 60"
                          min={0}
                          max={200}
                          className="rounded-xl h-11"
                        />
                      </div>

                      {/* 年龄 */}
                      <div className="space-y-2">
                        <Label>*年龄(岁)</Label>
                        <Input 
                          type="number" 
                          value={form.age ?? ""} 
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === "") {
                              setForm({ ...form, age: undefined });
                            } else {
                              const age = parseInt(value);
                              if (!isNaN(age) && age >= 0) {
                                setForm({ ...form, age });
                              }
                            }
                          }} 
                          placeholder="例如: 22"
                          min={0}
                          max={99}
                          className="rounded-xl h-11"
                        />
                      </div>

                      {/* 家乡 */}
                      <div className="space-y-2">
                        <Label>*我的家乡</Label>
                        <Select value={form.hometown} onValueChange={(v) => setForm({ ...form, hometown: v })}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="请选择省份/地区" />
                          </SelectTrigger>
                          <SelectContent>
                            {CHINA_PROVINCES.map((province) => (
                              <SelectItem key={province} value={province}>{province}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* 微信号 */}
                      <div className="space-y-2">
                        <Label>*微信号</Label>
                        <Input 
                          value={form.wechatId} 
                          onChange={(e) => setForm({ ...form, wechatId: e.target.value })} 
                          placeholder="匹配成功后用于联系对方" 
                          className="rounded-xl h-11" 
                        />
                        <p className="text-xs text-muted-foreground">此信息仅在匹配成功后展示给配对对象</p>
                      </div>
                    </div>
                  )}

                  {/* 匹配偏好设置页面 */}
                  {step === 1 && (
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                      <div className="space-y-2">
                        <Label>*性别匹配偏好</Label>
                        <div className="flex gap-2 flex-wrap">
                          {[["any","不限"],["male","男性"],["female","女性"]].map(([v,l]) => (
                            <Chip key={v} label={l} selected={form.preferGender===v} onClick={() => setForm({...form,preferGender:v})} />
                          ))}
                        </div>
                      </div>

                      {/* 学校匹配偏好 */}
                      <div className="space-y-2">
                        <Label>*学校匹配偏好</Label>
                        <Select value={form.preferSchool} onValueChange={(v) => setForm({ ...form, preferSchool: v as any })}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="请选择" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="same_school">仅匹配本校</SelectItem>
                            <SelectItem value="other_school">仅匹配外校</SelectItem>
                            <SelectItem value="any">都可以</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* 身高范围 */}
                      <div className="space-y-3">
                        <Label>*希望匹配的身高范围 {form.preferHeightMin}-{form.preferHeightMax} cm</Label>
                        <Slider
                          value={[form.preferHeightMin, form.preferHeightMax]}
                          onValueChange={([min, max]) => setForm({ ...form, preferHeightMin: min, preferHeightMax: max })}
                          min={140}
                          max={220}
                          step={1}
                        />
                      </div>

                      {/* 体重范围 */}
                      <div className="space-y-3">
                        <Label>*希望匹配的体重范围 {form.preferWeightMin}-{form.preferWeightMax} kg</Label>
                        <Slider
                          value={[form.preferWeightMin, form.preferWeightMax]}
                          onValueChange={([min, max]) => setForm({ ...form, preferWeightMin: min, preferWeightMax: max })}
                          min={0}
                          max={200}
                          step={1}
                        />
                      </div>

                      {/* 年龄范围 */}
                      <div className="space-y-3">
                        <Label>*希望匹配的年龄范围 {form.preferAgeMin}-{form.preferAgeMax} 岁</Label>
                        <Slider
                          value={[form.preferAgeMin, form.preferAgeMax]}
                          onValueChange={([min, max]) => setForm({ ...form, preferAgeMin: min, preferAgeMax: max })}
                          min={15}
                          max={35}
                          step={1}
                        />
                      </div>

                      {/* 学历 */}
                      <div className="space-y-2">
                        <Label>*希望匹配的学历</Label>
                        <Select value={form.preferDegree} onValueChange={(v) => setForm({ ...form, preferDegree: v as any })}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="请选择" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="graduate">研究生（硕博）</SelectItem>
                            <SelectItem value="undergraduate">本科生</SelectItem>
                            <SelectItem value="any">都可以</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* 家乡偏好 */}
                      <div className="space-y-2">
                        <Label>*是否倾向于匹配家乡的人</Label>
                        <Select value={form.preferHometown} onValueChange={(v) => setForm({ ...form, preferHometown: v as any })}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="请选择" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="yes">是</SelectItem>
                            <SelectItem value="no_preference">无所谓</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>*年级</Label>
                        <div className="flex gap-2 flex-wrap">
                          {[["freshman","大一"],["sophomore","大二"],["junior","大三"],["senior","大四"],["graduate","硕士"],["phd","博士"]].map(([v,l]) => (
                            <Chip key={v} label={l} selected={form.grade===v} onClick={() => setForm({...form,grade:v})} />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>*专业</Label>
                        <Input value={form.major} onChange={(e) => setForm({ ...form, major: e.target.value })} placeholder="你的专业方向" className="rounded-xl h-11" />
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>MBTI 性格类型</Label>
                        <div className="flex gap-2 flex-wrap">
                          {MBTI_LIST.map((t) => (
                            <Chip key={t} label={MBTI_LABELS[t]} selected={form.mbti===t} onClick={() => setForm({...form,mbti:t})} />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>价值观标签（最多选5个）</Label>
                        <div className="flex gap-2 flex-wrap">
                          {VALUE_TAGS.map((t) => (
                            <Chip key={t} label={t} selected={form.valueTags.includes(t)} onClick={() => toggleTag("valueTags", t, 5)} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>兴趣爱好（最多选10个）</Label>
                        <div className="flex gap-2 flex-wrap">
                          {INTEREST_TAGS.map((t) => (
                            <Chip key={t} label={t} selected={form.interestTags.includes(t)} onClick={() => toggleTag("interestTags", t, 10)} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 5 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>个人简介</Label>
                        <textarea
                          value={form.bio}
                          onChange={(e) => setForm({ ...form, bio: e.target.value })}
                          placeholder="简单介绍一下自己..."
                          rows={4}
                          className="w-full rounded-xl p-3 text-sm border border-border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                        <p className="text-xs text-muted-foreground text-right">{form.bio.length}/500</p>
                      </div>
                    </div>
                  )}

                </div>

              <div className="flex items-center justify-between mt-6">
                <Button variant="ghost" onClick={() => step > 0 ? setStep(step - 1) : navigate("/dashboard")} className="rounded-xl">
                  {step === 0 ? "返回" : "上一步"}
                </Button>
                <div className="flex gap-2">
                  {step < stepMeta.length - 1 ? (
                    <Button onClick={() => setStep(step + 1)} disabled={!canProceed} className="rounded-xl">
                      下一步 <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  ) : (
                    <Button onClick={handleSubmit} disabled={!canProceed || updateMutation.isPending} className="rounded-xl">
                      {updateMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                      <Save className="w-4 h-4 mr-2" /> 保存资料
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
