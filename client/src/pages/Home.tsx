import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { Heart, Sparkles, Brain, Shield, ArrowRight, TrendingUp, Mail, BookOpen, Users, ChevronDown, Megaphone, Loader2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "wouter";
import { motion } from "framer-motion";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0, 0, 0.2, 1] as const },
  }),
};

function FeatureCard({ icon: Icon, title, desc, i }: { icon: React.ElementType; title: string; desc: string; i: number }) {
  return (
    <motion.div
      custom={i}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      className="bg-card rounded-2xl p-6 shadow-sm border border-border/60 hover:shadow-md hover:-translate-y-1 transition-all duration-300"
    >
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <h3 className="text-lg font-bold mb-2 text-foreground">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
    </motion.div>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { data: userStats } = trpc.stats.getUserCount.useQuery();
  const [contactOpen, setContactOpen] = useState(false);
  const isShowcase = import.meta.env.VITE_SHOWCASE_MODE === "true";
  const demoAdminLogin = trpc.auth.demoAdminLogin.useMutation({
    onSuccess: () => window.location.assign("/admin"),
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/40">
        <div className="container flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-foreground">哈机觅</span>
          </Link>
          <div className="flex items-center gap-3">
            {isShowcase && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-full px-4 border-primary/30 text-primary"
                onClick={() => demoAdminLogin.mutate()}
                disabled={demoAdminLogin.isPending}
                title="使用虚构测试数据进入管理后台"
              >
                {demoAdminLogin.isPending ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4 mr-1" />
                )}
                后台管理演示
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              className="rounded-full px-4 text-muted-foreground hover:text-foreground"
              onClick={() => setContactOpen(true)}
            >
              <Mail className="w-4 h-4 mr-1" />
              联系与反馈
            </Button>
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="sm" className="rounded-full px-5">
                  进入主页
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="rounded-full px-4 text-muted-foreground hover:text-foreground">
                    登录
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="rounded-full px-5">
                    注册
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-32">
        {/* Decorative blobs */}
        <div className="absolute top-10 left-10 w-72 h-72 bg-primary/8 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/30 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-secondary/40 rounded-full blur-3xl" />

        <div className="container relative text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-semibold px-4 py-1.5 rounded-full mb-6"
          >
            <Sparkles className="w-4 h-4" />
            深圳大学城 · 专属校园匹配
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-6xl font-extrabold leading-tight mb-6"
          >
            探索灵魂
            <br />
            <span className="text-primary">助遇知音</span>
          </motion.h1>

          {/* 停服公告抽屉 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="max-w-2xl mx-auto mb-4"
          >
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="announcement" className="border border-primary/20 rounded-2xl bg-gradient-to-r from-primary/5 to-accent/10 overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:no-underline [&[data-state=open]>svg]:rotate-180">
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Megaphone className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground">聚散终有时，相逢亦有期</p>
                      <p className="text-sm text-muted-foreground">点击查看停服公告</p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6">
                  <div className="text-left text-muted-foreground leading-relaxed space-y-4 text-sm max-h-[400px] overflow-y-auto pr-2">
                    <p>感谢大家这段时间对哈机觅的关注、陪伴与包容。</p>
                    
                    <div className="bg-background/50 rounded-lg p-4 border border-border/50">
                      <p className="font-semibold text-foreground mb-2">合规声明：</p>
                      <p>哈机觅平台始终在中国境内依法、合规、安全运营，平台上线前第一时间完成工信部ICP备案许可，备案号为：粤 ICP 备 2026030687 号。全部用户数据依法存储于中国境内阿里云服务器。需要声明的是，此次停止服务并非网络安全、数据合规或法律法规原因所致。为充分保障用户隐私与信息安全，平台停服后将按流程对相关数据进行删除处理。</p>
                    </div>
                    
                    <p>哈机觅最初想做的事情其实很简单：看到校园生活里真实存在的需求，然后用一个近期全国热门的产品模式，在深圳认真做一个真正能落地、能被使用、能解决问题的产品。</p>
                    
                    <p>但遗憾的是，事情的发展并没有停留在产品本身。哈机觅在当前环境下，已经很难仅凭一个微小的团队体量，继续承受这些来自产品开发、运营、资金之外的压力，并把项目正常推进下去。</p>
                    
                    <p>经过团队极其慎重的讨论与考量，为了妥善应对当前压力情况，保护团队成员，避免引发更大压力，哈机觅即日起将停止对全部用户的服务。</p>
                    
                    <p>这个结果并非我们所愿。哈机觅最终被无法被技术衡量的外部因素所限，我们对此感到遗憾和惋惜。</p>
                    
                    <p>虽然哈机觅停在了这里，但我们从未怀疑过"解决真实需求"这件事本身的价值。也希望这段短暂却真实的经历，能给更多仍在路上的创业者一点勇气与力量。</p>
                    
                    <p className="font-semibold text-primary">纵有万般不舍，终需挥手告别。</p>
                    <p>感谢每一位支持过哈机觅的人。</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </motion.div>

          {/* 哈机觅告别报告入口 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="max-w-2xl mx-auto mb-6"
          >
            <Link href="/memorial">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 border border-primary/20 p-6 cursor-pointer group hover:shadow-lg hover:border-primary/30 transition-all">
                {/* 装饰背景 */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/10 rounded-full blur-2xl group-hover:bg-accent/20 transition-colors" />
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <BookOpen className="w-6 h-6 text-primary" />
                    </div>
                    <div className="text-left">
                      <p className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                        哈机觅告别报告
                      </p>
                      <p className="text-sm text-muted-foreground">
                        查看我们的哈机觅记忆 →
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-6 h-6 text-primary group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="text-muted-foreground text-lg md:text-xl max-w-xl mx-auto mb-8 leading-relaxed"
          >
            哈机觅基于权威心理学模型与 Hseek AI，
            只需完成一份深度问卷，每周四晚九点，即可收到专属匹配结果与深度契合分析。
            仅限在校学生，缘分与机遇，精准觅见。
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col items-center gap-3"
          >
            <Link href={isAuthenticated ? "/dashboard" : "/register"}>
              <Button 
                size="lg" 
                className="rounded-full px-8 text-base gap-2 shadow-lg shadow-primary/20"
              >
                {isAuthenticated ? '进入主页' : '进入系统备份资料'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <p className="text-sm text-muted-foreground">
              深圳大学城专属校园匹配平台
            </p>
            {isShowcase && (
              <button
                type="button"
                onClick={() => demoAdminLogin.mutate()}
                disabled={demoAdminLogin.isPending}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline disabled:opacity-60"
              >
                <Shield className="w-4 h-4" />
                也可进入后台管理演示（全部为虚构数据）
              </button>
            )}
          </motion.div>

          {/* 平台注册人数统计 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-12 max-w-md mx-auto"
          >
            <Card className="shadow-sm border-border/60 bg-gradient-to-r from-primary/5 to-primary/10">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground mb-0.5">平台注册用户</p>
                    <p className="text-2xl font-bold text-primary">
                      {userStats?.count ?? "--"}
                      <span className="text-sm font-normal text-muted-foreground ml-1">人</span>
                    </p>
                  </div>
                  <div className="text-right hidden sm:block">
                    <p className="text-xs text-muted-foreground">加入哈机觅</p>
                    <p className="text-xs text-primary/80">寻找志同道合的 TA</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-border/40 bg-muted/30">
        <div className="container">
          <div className="grid grid-cols-3 gap-8 max-w-lg mx-auto text-center">
            {[
              { label: "每周", sub: "精准匹配一次" },
              { label: "AI", sub: "深度性格分析" },
              { label: "100%", sub: "校园实名认证" },
            ].map((s, i) => (
              <motion.div
                key={i}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
              >
                <div className="text-2xl md:text-3xl font-extrabold text-primary">{s.label}</div>
                <div className="text-sm text-muted-foreground mt-1">{s.sub}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 md:py-28">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">为什么选择哈机觅?</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              不是又一个交友软件，而是专为深圳大学城打造的深度算法匹配体验
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard i={0} icon={Brain} title="AI 深度问卷" desc="通过精心设计的问卷，AI 分析您的性格特征，生成独一无二的性格画像。" />
            <FeatureCard i={1} icon={Heart} title="每周匹配结果释放" desc="每周四 21:00 揭晓匹配结果，一周只有一次，让每次相遇都弥足珍贵。" />
            <FeatureCard i={2} icon={Sparkles} title="添加心仪对象" desc="暗恋某个人？秘密添加心仪对象，双向匹配时直接配对，命中注定。" />
            <FeatureCard i={3} icon={Users} title="为朋友牵线" desc="觉得两个朋友很配？推荐他们互相认识，做一回月老。" />
            <FeatureCard i={4} icon={Shield} title="校园实名认证" desc="学校邮箱验证 + 校园卡审核，确保每一位用户都是真实的校友。" />
            <FeatureCard i={5} icon={Heart} title="隐私保护" desc="匹配前数据脱敏，仅展示共同兴趣和匹配理由，双方确认后才揭晓身份。" />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-muted/30 border-y border-border/40">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">怎么玩?</h2>
            <p className="text-muted-foreground">四步开启您的匹配之旅</p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {[
              { step: "1", title: "注册验证", desc: "使用校园邮箱或上传学生证完成身份认证" },
              { step: "2", title: "完善画像", desc: "填写个人信息和兴趣标签，完成 AI 问卷" },
              { step: "3", title: "参与匹配", desc: "报名开放期间参与，每周释放一次" },
              { step: "4", title: "相遇对方", desc: "查看匹配结果，双方确认后开始交流" },
            ].map((item, i) => (
              <motion.div
                key={i}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground text-xl font-bold flex items-center justify-center mx-auto mb-4 shadow-md shadow-primary/20">
                  {item.step}
                </div>
                <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-28">
        <div className="container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">
              准备好遇见 Ta 了吗?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              加入哈机觅，让 AI 帮您找到最合拍的那个人
            </p>
            <Link href={isAuthenticated ? "/dashboard" : "/register"}>
              <Button size="lg" className="rounded-full px-10 text-base gap-2 shadow-lg shadow-primary/20">
                立即开始
                <Heart className="w-4 h-4 fill-current" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* FAQ 常见问题 */}
      <section className="py-20 md:py-28 bg-muted/30 border-y border-border/40">
        <div className="container max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4">常见问题</h2>
            <p className="text-muted-foreground">关于哈机觅，您想知道的都在这里</p>
          </motion.div>

          <Accordion type="single" collapsible className="space-y-4">
            {/* FAQ 1 */}
            <AccordionItem value="item-1" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
               哈机觅的核心价值观是什么？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
               保持真诚，相互尊重，机缘就此寻觅。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 2 */}
            <AccordionItem value="item-2" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                哈机觅面向校内恋爱匹配还是交友匹配？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                哈机觅是面向深圳大学城学生打造的恋爱匹配平台，问卷体系与智能算法均围绕恋爱契合度深度构建，初衷是帮您遇见真正契合、适合相伴的人。不过，缘分本就妙不可言，若在此间邂逅知己挚友，我们同样倍感荣幸。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 3 */}
            <AccordionItem value="item-3" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                若注册男女比例不平衡，哈机觅会怎么处理？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                哈机觅始终以灵魂契合为核心准则，坚持宁缺毋滥的交友理念。因此，即便存在性别比例差异，我们也会优先保障匹配的精准度与契合度，而非单纯追求匹配数量。这也意味着，部分同学可能会在当期轮空。为降低轮空概率，建议您在填写问卷的第一部分「强筛选条件」模块时，适当放宽身高、地域等与灵魂契合关联度较低的硬性标准，别让"外在条件"阻碍心灵"真正契合"的机缘。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 4 */}
            <AccordionItem value="item-4" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                哈机觅的使用流程是什么？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                请使用深圳大学城五校专属邮箱注册，花费五分钟填写一份关于个人观念与兴趣偏好的问卷，提交并确认参与后，即可静待匹配。
                每周四晚九点，登录平台后便可在个人主页查看专属匹配结果，其中包含对方的基础非敏感信息、综合匹配分数，以及我们为您分析的契合原因。若双方均认可此次匹配，即可互相查看微信号，后续的交流与相识，交由你们自由开启。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 5 */}
            <AccordionItem value="item-5" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                哈机觅除精准匹配功能外，还有哪些特点？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
              采用校园邮箱身份核验机制，在不收集真实姓名等敏感信息的前提下确认学生身份真实性;
              问卷内容由用户自主掌控并进行加密与脱敏处理，后台不可查看，注重隐私保护;
              不设置广场、动态、帖子等公开内容模块;
              不设置好友系统、私聊或群聊功能，我们只提供联系方式互换的相识机会，并鼓励让缘分回归校园中的见面相处
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 6 */}
            <AccordionItem value="item-6" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                配对算法如何工作？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                相较于其他高校同类平台，Hseek AI 依托权威心理学模型并经过实验验证，深度结合深圳大学城学子的真实需求与特点进行优化，能更精准地构建人格特质模型，不仅为您匹配观念相近、兴趣相投的伙伴，同时兼顾性格与特质上的互补，让相遇更合拍、更长久。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 7 */}
            <AccordionItem value="item-7" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                哈机觅如何处理我的数据？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                您的所有个人数据均经过严格脱敏、保密及去标识化处理，即便平台管理员也无法查阅，更无法追溯至真实身份。问卷回答仅用于匹配计算，并以随机 ID 形式加密存储于数据库中。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 8 */}
            <AccordionItem value="item-8" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                非大学城学生可以使用吗？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                目前仅支持大学城五校学生邮箱注册，面向在校本科生、硕士生和博士生。如果您对平台感兴趣，并希望在您的学校推广，欢迎联系我们。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 9 */}
            <AccordionItem value="item-9" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                平台有什么确保用户安全的措施吗？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                平台高度重视用户安全与使用体验，匹配结果公布后，若相处过程中发现匹配对象存在填写虚假信息、交友态度不真诚等行为，可在匹配页面提交资料进行举报，一经核实，对方涉事校园邮箱账号将被永久封禁。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 10 */}
            <AccordionItem value="item-10" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                哈机觅需要付费吗？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                完全免费。
              </AccordionContent>
            </AccordionItem>

            {/* FAQ 11 */}
            <AccordionItem value="item-11" className="bg-card rounded-2xl border border-border/60 px-6">
              <AccordionTrigger className="text-left text-lg font-semibold hover:no-underline py-5">
                问卷填写提交后，可以修改问卷，或取消参加匹配吗？
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-5">
                当距离当期匹配结果公布大于 1 小时时，您可随时修改问卷信息或取消参与；若剩余时间不足 1 小时，系统将不再支持修改与撤销操作，因此，请您认真对待每一次机缘。
              </AccordionContent>
            </AccordionItem>

          </Accordion>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/40">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Heart className="w-4 h-4 text-primary fill-primary" />
            <span>哈机觅 · 校园匹配平台</span>
          </div>
          <span className="text-xs text-muted-foreground">本地项目展示版</span>
          <p className="text-xs text-muted-foreground">
            Made with love for Shenzhen University Town
          </p>
        </div>
      </footer>

      {/* 联系与反馈弹窗 */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              联系与反馈
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              如有任何问题、建议或反馈，欢迎通过以下邮箱联系我们：
            </p>
            <div className="flex items-center gap-3 p-4 bg-muted rounded-xl">
              <Mail className="w-5 h-5 text-primary" />
              <span className="text-foreground font-medium">
                {import.meta.env.VITE_SUPPORT_EMAIL || "contact@example.com"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              我们会在 24 小时内回复您的邮件
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* 右下角联系与反馈按钮 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1, duration: 0.5 }}
        className="fixed bottom-6 left-6 z-50"
      >
        <Button
          variant="outline"
          size="sm"
          className="rounded-full px-4 bg-card/90 backdrop-blur shadow-lg border-border/60 hover:bg-card"
          onClick={() => setContactOpen(true)}
        >
          <Mail className="w-4 h-4 mr-2 text-primary" />
          联系与反馈
        </Button>
      </motion.div>
    </div>
  );
}
