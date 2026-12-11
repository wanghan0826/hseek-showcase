import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation, Link } from "wouter";
import { Heart, Sparkles, ChevronRight, ChevronLeft, Loader2, Edit3, ArrowLeft, BarChart3 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// 18个量表问题定义
const LIKERT_QUESTIONS = [
  // 价值观维度 (权重 0.35)
  { id: "q1", dimension: "values", weight: 0.08, text: "我希望进入一段长期稳定、认真投入的关系。" },
  { id: "q2", dimension: "values", weight: 0.05, text: "事业成功对我来说非常重要。" },
  { id: "q3", dimension: "values", weight: 0.06, text: "我未来希望拥有孩子。" },
  { id: "q4", dimension: "values", weight: 0.05, text: "在关系中，保有独立性对我很重要。" },
  { id: "q5", dimension: "values", weight: 0.06, text: "比起闲聊，我更喜欢深入交流。" },
  
  // 生活方式维度 (权重 0.25)
  { id: "q6", dimension: "lifestyle", weight: 0.04, text: "我会规律运动。" },
  { id: "q7", dimension: "lifestyle", weight: 0.05, text: "我喜欢频繁旅行或外出探索。" },
  { id: "q8", dimension: "lifestyle", weight: 0.05, text: "比起参加派对，我更喜欢安静的夜晚。" },
  { id: "q9", dimension: "lifestyle", weight: 0.03, text: "我大多数时候都比较晚睡。" },
  
  // 人格特征维度 (权重 0.25)
  { id: "q10", dimension: "personality", weight: 0.06, text: "我认为自己是偏外向的人。" },
  { id: "q11", dimension: "personality", weight: 0.05, text: "我喜欢认识新朋友。" },
  { id: "q12", dimension: "personality", weight: 0.04, text: "我比较愿意冒险和尝试不确定的事。" },
  { id: "q13", dimension: "personality", weight: 0.05, text: "在压力下我通常能保持冷静。" },
  { id: "q14", dimension: "personality", weight: 0.04, text: "我喜欢承担带头或组织者角色。" },
  { id: "q15", dimension: "personality", weight: 0.04, text: "我喜欢思考和解决复杂问题。" },
];

// 兴趣多选题
const INTEREST_QUESTIONS = [
  { 
    id: "q16", 
    dimension: "interests", 
    weight: 0.05, 
    text: "请选择你感兴趣的内容（第一组）：",
    options: [
      { key: "music", label: "音乐/演出" },
      { key: "movies", label: "电影/剧集" },
      { key: "reading", label: "阅读" },
    ]
  },
  { 
    id: "q17", 
    dimension: "interests", 
    weight: 0.05, 
    text: "请选择你感兴趣的内容（第二组）：",
    options: [
      { key: "sports", label: "运动/健身" },
      { key: "gaming", label: "游戏" },
      { key: "tech", label: "科技" },
    ]
  },
  { 
    id: "q18", 
    dimension: "interests", 
    weight: 0.05, 
    text: "请选择你感兴趣的内容（第三组）：",
    options: [
      { key: "art", label: "艺术/创作" },
      { key: "startup", label: "创业" },
      { key: "travel", label: "旅行/志愿活动" },
    ]
  },
];

const ALL_QUESTIONS = [...LIKERT_QUESTIONS, ...INTEREST_QUESTIONS];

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

// 计算相似度（前端预览用）
function calculateSimilarity(userA: any, userB: any): number {
  if (!userA || !userB) return 0;
  
  // 计算各维度相似度
  const valuesSim = 1 - meanAbsDiff(userA.values, userB.values);
  const lifestyleSim = 1 - meanAbsDiff(userA.lifestyle, userB.lifestyle);
  const personalitySim = 1 - meanAbsDiff(userA.personality, userB.personality);
  const interestsSim = jaccardSimilarity(userA.interests, userB.interests);
  
  // 加权计算总分
  return Math.round(
    (0.35 * valuesSim + 
     0.25 * lifestyleSim + 
     0.25 * personalitySim + 
     0.15 * interestsSim) * 100
  );
}

function meanAbsDiff(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 1;
  const sum = a.reduce((acc, val, i) => acc + Math.abs(val - b[i]), 0);
  return sum / a.length / 6; // 归一化到 [0,1]
}

function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 1;
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

export default function Questionnaire() {
  const [, navigate] = useLocation();
  const [currentQ, setCurrentQ] = useState(0);
  
  // Likert 答案 (1-7)
  const [likertAnswers, setLikertAnswers] = useState<Record<string, number>>({});
  // 兴趣多选答案
  const [interestAnswers, setInterestAnswers] = useState<Record<string, string[]>>({});
  
  const [submitted, setSubmitted] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [resultData, setResultData] = useState<any>(null);

  // 获取已有问卷数据
  const { data: existingQuestionnaire, isLoading: isLoadingQuestionnaire } = trpc.questionnaire.get.useQuery();

  // 加载已有答案
  useEffect(() => {
    if (existingQuestionnaire?.scales) {
      const scales = existingQuestionnaire.scales as Record<string, number>;
      setLikertAnswers(scales);
    }
    if (existingQuestionnaire?.interests) {
      const interests = existingQuestionnaire.interests as Record<string, string[]>;
      setInterestAnswers(interests);
    }
    if (existingQuestionnaire) {
      setIsEditMode(true);
    }
  }, [existingQuestionnaire]);

  const submitMutation = trpc.questionnaire.submitScales.useMutation({
    onSuccess: (data) => { 
      setSubmitted(true);
      setResultData(data);
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  // 计算进度
  const likertProgress = Object.keys(likertAnswers).length / LIKERT_QUESTIONS.length;
  const interestProgress = INTEREST_QUESTIONS.filter(q => (interestAnswers[q.id]?.length || 0) > 0).length / INTEREST_QUESTIONS.length;
  const totalProgress = (likertProgress * 15 + interestProgress * 3) / 18;
  
  const allAnswered = Object.keys(likertAnswers).length === 15 && 
                      INTEREST_QUESTIONS.every(q => (interestAnswers[q.id]?.length || 0) > 0);

  const handleLikertSelect = (qId: string, value: number) => {
    setLikertAnswers(prev => ({ ...prev, [qId]: value }));
  };

  const handleInterestToggle = (qId: string, optionKey: string) => {
    setInterestAnswers(prev => {
      const current = prev[qId] || [];
      const updated = current.includes(optionKey)
        ? current.filter(k => k !== optionKey)
        : [...current, optionKey];
      return { ...prev, [qId]: updated };
    });
  };

  const handleSubmit = () => {
    if (!allAnswered) { 
      toast.error("请完整回答所有问题"); 
      return; 
    }
    
    submitMutation.mutate({ 
      scales: likertAnswers,
      interests: interestAnswers
    });
  };

  const handleNext = () => {
    if (currentQ < ALL_QUESTIONS.length - 1) {
      setCurrentQ(currentQ + 1);
    }
  };

  const handlePrev = () => {
    if (currentQ > 0) {
      setCurrentQ(currentQ - 1);
    }
  };

  if (isLoadingQuestionnaire) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
          <div className="container flex items-center h-14 gap-3">
            <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Link href="/" className="flex items-center gap-2">
              <span className="font-bold">Hseek</span>
            </Link>
          </div>
        </nav>
        <div className="flex-1 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md">
            <Card className="shadow-lg border-border/60 text-center">
              <CardContent className="pt-8 pb-6">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-xl font-bold mb-2">
                  {isEditMode ? "问卷已更新！" : "问卷完成！"}
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  你的性格画像已生成，系统将基于这些数据为你匹配更合适的对象
                </p>
                

                
                <Button onClick={() => navigate("/dashboard")} className="w-full rounded-xl h-11">
                  进入 Hseek 主页
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  const currentQuestion = ALL_QUESTIONS[currentQ];
  const isLikert = currentQ < 15;
  const currentLikertAnswer = likertAnswers[currentQuestion.id];
  const currentInterestAnswers = interestAnswers[currentQuestion.id] || [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-bold">Hseek</span>
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <StepIndicator current={3} />

          {/* 编辑模式提示 */}
          {isEditMode && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2"
            >
              <Edit3 className="w-4 h-4 text-amber-600" />
              <span className="text-sm text-amber-700">你正在修改已提交的问卷</span>
            </motion.div>
          )}

          {/* Progress */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>问题 {currentQ + 1} / {ALL_QUESTIONS.length}</span>
              <span>{Math.round(totalProgress * 100)}% 完成</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${totalProgress * 100}%` }} />
            </div>
          </div>

          {/* 维度标签 */}
          <div className="mb-3 flex items-center gap-2">
            {currentQuestion.dimension === 'values' && <Badge variant="default">价值观</Badge>}
            {currentQuestion.dimension === 'lifestyle' && <Badge variant="secondary">生活方式</Badge>}
            {currentQuestion.dimension === 'personality' && <Badge variant="outline">人格特征</Badge>}
            {currentQuestion.dimension === 'interests' && <Badge className="bg-purple-100 text-purple-700">兴趣</Badge>}
            <span className="text-xs text-muted-foreground">第 {currentQ + 1} 题</span>
          </div>

          <Card className="shadow-lg border-border/60">
            <CardContent className="pt-6">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={currentQ} 
                  initial={{ opacity: 0, x: 20 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  exit={{ opacity: 0, x: -20 }} 
                  transition={{ duration: 0.2 }}
                >
                  <h3 className="text-lg font-semibold mb-6 leading-relaxed">{currentQuestion.text}</h3>
                  
                  {isLikert ? (
                    // Likert 量表 (1-7)
                    <div className="space-y-4">
                      <div className="flex justify-between text-xs text-muted-foreground px-2">
                        <span>非常不同意</span>
                        <span>非常同意</span>
                      </div>
                      <div className="flex justify-center gap-2">
                        {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                          <button
                            key={value}
                            onClick={() => handleLikertSelect(currentQuestion.id, value)}
                            className={`w-10 h-10 rounded-xl font-semibold transition-all ${
                              currentLikertAnswer === value
                                ? "bg-primary text-primary-foreground shadow-md scale-110"
                                : "bg-muted text-muted-foreground hover:bg-muted/80"
                            }`}
                          >
                            {value}
                          </button>
                        ))}
                      </div>
                      <div className="text-center text-sm text-muted-foreground">
                        {currentLikertAnswer ? (
                          <span className="text-primary font-medium">
                            你的选择：{currentLikertAnswer} 分
                          </span>
                        ) : (
                          <span>请选择一个分数</span>
                        )}
                      </div>
                    </div>
                  ) : (
                    // 兴趣多选
                    <div className="space-y-3">
                      {(currentQuestion as any).options.map((option: any) => {
                        const isSelected = currentInterestAnswers.includes(option.key);
                        return (
                          <button
                            key={option.key}
                            onClick={() => handleInterestToggle(currentQuestion.id, option.key)}
                            className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                              isSelected
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                isSelected ? "border-primary bg-primary" : "border-muted-foreground"
                              }`}>
                                {isSelected && <span className="text-primary-foreground text-xs">✓</span>}
                              </div>
                              <span className={isSelected ? "font-medium" : ""}>{option.label}</span>
                            </div>
                          </button>
                        );
                      })}
                      <p className="text-xs text-muted-foreground text-center">
                        已选择 {currentInterestAnswers.length} 项（可多选）
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="flex gap-3 mt-8">
                {currentQ > 0 && (
                  <Button variant="outline" onClick={handlePrev} className="rounded-xl">
                    <ChevronLeft className="w-4 h-4 mr-1" /> 上一题
                  </Button>
                )}
                <div className="flex-1" />
                {currentQ < ALL_QUESTIONS.length - 1 ? (
                  <Button 
                    onClick={handleNext} 
                    disabled={isLikert ? !currentLikertAnswer : currentInterestAnswers.length === 0}
                    className="rounded-xl"
                  >
                    下一题 <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit} 
                    disabled={!allAnswered || submitMutation.isPending} 
                    className="rounded-xl px-6"
                  >
                    {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                    {isEditMode ? "更新问卷" : "提交问卷"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="text-center mt-4">
            <button onClick={() => navigate("/dashboard")} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {isEditMode ? "取消修改，返回主页" : "随后再填匹配问卷，进入主页"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
