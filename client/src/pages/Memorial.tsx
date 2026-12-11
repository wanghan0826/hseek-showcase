import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { 
  Heart, 
  Calendar, 
  Users,
  Play,
  Pause,
  Sparkles,
  ArrowLeft,
  Clock,
  Mail,
  BookOpen,
  Share2,
  Zap,
  GraduationCap,
  Star,
  TrendingUp,
  Eye,
  ThumbsUp,
  Send,
  Music
} from "lucide-react";

// 静态数字组件
function StaticNumber({ value, suffix = "" }: { value: number | string; suffix?: string }) {
  return <span className="tabular-nums">{value}{suffix}</span>;
}

// 旋转唱片音乐播放器组件
function VinylRecordPlayer() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasError, setHasError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // 组件挂载后自动播放
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(() => setHasError(true));
      }
      setIsPlaying(!isPlaying);
    }
  };

  if (hasError) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 1, duration: 0.6 }}
      className="fixed bottom-6 right-6 z-50 flex items-end gap-3"
    >
      {/* 文案提示 - 一直显示 */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5 }}
        className="mb-4 bg-card/90 backdrop-blur px-4 py-3 rounded-xl border border-border/60 shadow-lg max-w-[200px]"
      >
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="text-primary font-medium">哈机觅告别曲</span><br/>
          《一场机缘寻觅》<br/>
          <span className="text-[10px] opacity-70">——哈机觅团队敬上</span>
        </p>
      </motion.div>

      <div className="relative">
        <audio
          ref={audioRef}
          src="/memorial-song.mp3"
          loop
          onError={() => setHasError(true)}
        />
        
        {/* 唱片容器 */}
        <button
          onClick={togglePlay}
          className="relative w-16 h-16 group"
          title={isPlaying ? "暂停音乐" : "播放音乐"}
        >
          {/* 旋转的唱片 */}
          <motion.div
            animate={{ rotate: isPlaying ? 360 : 0 }}
            transition={{ 
              duration: 3, 
              repeat: isPlaying ? Infinity : 0, 
              ease: "linear" 
            }}
            className="w-full h-full rounded-full bg-gradient-to-br from-slate-800 via-slate-900 to-black shadow-xl border-4 border-slate-700"
          >
            {/* 唱片纹路 */}
            <div className="absolute inset-2 rounded-full border border-slate-600/30" />
            <div className="absolute inset-4 rounded-full border border-slate-600/20" />
            <div className="absolute inset-6 rounded-full border border-slate-600/10" />
            
            {/* 中心标签 */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-black" />
              </div>
            </div>
            
            {/* 高光效果 */}
            <div className="absolute top-2 left-2 w-4 h-4 rounded-full bg-white/10 blur-sm" />
          </motion.div>
          
          {/* 播放/暂停图标覆盖 */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-8 h-8 rounded-full bg-primary/90 flex items-center justify-center shadow-lg">
              {isPlaying ? (
                <Pause className="w-4 h-4 text-white" />
              ) : (
                <Play className="w-4 h-4 text-white ml-0.5" />
              )}
            </div>
          </div>
        </button>
        
        {/* 音符装饰 */}
        {isPlaying && (
          <>
            <motion.div
              animate={{ y: -20, opacity: [0, 1, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: 0 }}
              className="absolute -top-1 -left-2 text-primary/60 text-xs"
            >
              ♪
            </motion.div>
            <motion.div
              animate={{ y: -25, opacity: [0, 1, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
              className="absolute -top-2 right-0 text-primary/40 text-xs"
            >
              ♫
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  );
}

// 数据卡片组件
function StatCard({ 
  icon: Icon, 
  value, 
  label, 
  subLabel,
  delay = 0 
}: { 
  icon: React.ElementType; 
  value: string | number; 
  label: string;
  subLabel?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.6 }}
    >
      <Card className="bg-card/80 backdrop-blur border-border/60 h-full hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <CardContent className="p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Icon className="w-7 h-7 text-primary" />
          </div>
          <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">
            <StaticNumber value={value} />
          </div>
          <p className="text-muted-foreground font-medium">{label}</p>
          {subLabel && <p className="text-xs text-muted-foreground/70 mt-1">{subLabel}</p>}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// 社交媒体数据卡片
function SocialStatCard({ 
  icon: Icon, 
  value, 
  label,
  delay = 0 
}: { 
  icon: React.ElementType; 
  value: string; 
  label: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.5 }}
      className="flex items-center gap-3 bg-card/60 backdrop-blur rounded-xl p-4 border border-border/60"
    >
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <p className="text-xl font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </motion.div>
  );
}

export default function Memorial() {
  // 联系弹窗状态
  const [contactOpen, setContactOpen] = useState(false);
  
  // 数据配置
  const launchDate = new Date("2026-03-23");
  const endDate = new Date("2026-04-15");
  const totalDays = Math.floor((endDate.getTime() - launchDate.getTime()) / (1000 * 60 * 60 * 24));

  // 核心数据
  const stats = {
    participants: 3111,
    matches: 700,
    cycles: 3,
    shots: 191,
    cupids: 106,
  };

  // 社交媒体数据
  const socialStats = [
    { icon: Mail, value: "100+", label: "后台私信和邮件" },
    { icon: Eye, value: "50000+", label: "小红书总浏览量" },
    { icon: Users, value: "420", label: "收获粉丝" },
    { icon: ThumbsUp, value: "1000+", label: "获赞和收藏" },
    { icon: Share2, value: "3000+", label: "帖子总转发量" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* 悬浮音乐播放器 */}
      <VinylRecordPlayer />

      {/* 导航栏 */}
      <nav className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/40">
        <div className="container flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">返回首页</span>
          </Link>
          <span className="text-muted-foreground text-sm">哈机觅告别报告</span>
        </div>
      </nav>

      {/* Hero 区域 */}
      <section className="relative overflow-hidden pt-20 pb-16 md:pt-28 md:pb-24">
        {/* 装饰性背景 - 使用哈工大蓝色调 */}
        <div className="absolute top-10 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-secondary/50 rounded-full blur-3xl" />

        <div className="container relative text-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-4 py-2 rounded-full mb-6">
              <BookOpen className="w-4 h-4" />
              哈机觅告别报告
            </div>
            
            <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
              2026关键词：哈机觅
            </h1>
            <p className="text-muted-foreground text-lg mb-6">hseek.cn</p>
            
            {/* 联系与反馈按钮 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              <Button
                variant="outline"
                size="sm"
                className="rounded-full px-5 bg-card/80 backdrop-blur border-border/60 hover:bg-card"
                onClick={() => setContactOpen(true)}
              >
                <Mail className="w-4 h-4 mr-2 text-primary" />
                联系与反馈
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 年度记忆介绍 */}
      <section className="py-12 md:py-16">
        <div className="container px-4 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span className="text-amber-600 font-medium">你的哈机觅记忆</span>
            </div>
            <p className="text-muted-foreground text-lg leading-relaxed">
              这是我们一起走过的时光，也是属于深圳大学城的青春匹配故事。
            </p>
          </motion.div>
        </div>
      </section>

      {/* 起点 */}
      <section className="py-12 md:py-16 bg-secondary/30">
        <div className="container px-4 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <div className="inline-flex items-center gap-2 text-primary mb-6">
              <Calendar className="w-6 h-6" />
              <span className="text-lg font-medium">我们的起点</span>
            </div>
            
            <div className="bg-card rounded-2xl p-8 md:p-12 border border-border/60 shadow-sm">
              <p className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                2026年3月23日
              </p>
              <p className="text-muted-foreground text-lg mb-6">
                哈机觅在深圳大学城正式上线
              </p>
              <p className="text-muted-foreground">
                从清北哈深到深大、南科大，我们陪你走过 <span className="text-primary font-bold text-xl">{totalDays}</span> 天
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 匹配数据总览 - 重点 */}
      <section className="py-16 md:py-24">
        <div className="container px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 text-primary mb-4">
              <Heart className="w-6 h-6 fill-primary" />
              <span className="text-xl font-bold">匹配数据总览</span>
            </div>
            <p className="text-muted-foreground">重点数据一览</p>
          </motion.div>

          {/* 核心数据 - 大卡片 */}
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-12">
            <StatCard 
              icon={Users} 
              value={stats.participants.toLocaleString()} 
              label="人次参与匹配"
              subLabel="累计报名人数"
              delay={0}
            />
            <StatCard 
              icon={Heart} 
              value={stats.matches} 
              label="对缘分成功牵线"
              subLabel="命中注定的相遇"
              delay={0.1}
            />
            <StatCard 
              icon={Zap} 
              value={stats.cycles} 
              label="轮灵魂匹配"
              subLabel="累计完成周期"
              delay={0.2}
            />
          </div>

          {/* 次要数据 - 小卡片 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="bg-card/80 backdrop-blur rounded-xl p-5 text-center border border-border/60"
            >
              <Send className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.shots}</p>
              <p className="text-sm text-muted-foreground">条心动信号</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
              className="bg-card/80 backdrop-blur rounded-xl p-5 text-center border border-border/60"
            >
              <Star className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.cupids}</p>
              <p className="text-sm text-muted-foreground">位牵线用户</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 社交媒体数据 */}
      <section className="py-12 md:py-16 bg-secondary/30">
        <div className="container px-4 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-8"
          >
            <div className="inline-flex items-center gap-2 text-primary mb-4">
              <TrendingUp className="w-6 h-6" />
              <span className="text-lg font-bold">社交媒体数据</span>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {socialStats.map((stat, index) => (
              <SocialStatCard 
                key={index}
                icon={stat.icon}
                value={stat.value}
                label={stat.label}
                delay={index * 0.1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 心动瞬间 */}
      <section className="py-16 md:py-24">
        <div className="container px-4 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 text-primary mb-4">
              <Heart className="w-6 h-6 fill-primary" />
              <span className="text-xl font-bold">那些心动瞬间</span>
            </div>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <Card className="bg-card border-border/60 h-full">
                <CardContent className="p-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Clock className="w-6 h-6 text-primary" />
                    </div>
                    <span className="text-primary font-medium">最早匹配</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground mb-2">3月26日 21:00</p>
                  <p className="text-muted-foreground">第一对缘分开启</p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <Card className="bg-card border-border/60 h-full">
                <CardContent className="p-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                      <Zap className="w-6 h-6 text-accent" />
                    </div>
                    <span className="text-accent font-medium">最热门在线时段</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground mb-2">匹配日次日凌晨1点</p>
                  <p className="text-muted-foreground">大学城的心动时刻</p>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 我们的故事 */}
      <section className="py-16 md:py-24 bg-secondary/30">
        <div className="container px-4 max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 text-primary mb-6">
              <GraduationCap className="w-7 h-7" />
              <span className="text-2xl font-bold">我们的故事</span>
            </div>
            
            <div className="space-y-4 text-lg text-muted-foreground leading-relaxed">
              <p>
                <span className="font-semibold text-foreground">哈机觅</span>，始于深圳大学城，忠于灵魂同频
              </p>
              <p>
                我们见证过图书馆的偶遇、操场的晚风、食堂的分享
              </p>
              <p>
                也听过无数句<span className="text-primary font-medium">"原来你也在这里"</span>
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 告别不是结束 */}
      <section className="py-16 md:py-24">
        <div className="container px-4 max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 text-primary mb-6">
              <Sparkles className="w-7 h-7" />
              <span className="text-2xl font-bold">告别不是结束</span>
            </div>
            
            <div className="space-y-4 text-lg text-muted-foreground leading-relaxed mb-8">
              <p>
                匹配系统已关闭，但<span className="text-primary font-medium">缘分不会落幕</span>
              </p>
              <p>
                那些因哈机觅相遇的故事，仍在继续
              </p>
              <p className="text-foreground font-medium">
                感谢每一位同学的信任与陪伴
              </p>
            </div>

            {/* 音乐提示 */}
            <div className="mt-8 inline-flex items-center gap-2 text-sm text-muted-foreground bg-secondary/50 px-4 py-2 rounded-full">
              <Music className="w-4 h-4" />
              <span>右下角按钮可播放告别曲</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 最后 */}
      <section className="py-20 md:py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-secondary/50 via-background to-secondary/30" />
        <div className="absolute top-10 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />

        <div className="container relative px-4 text-center max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 mb-8">
              <span className="text-4xl">👋</span>
            </div>
            
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
              最后
            </h2>
            
            <div className="space-y-4 text-lg text-muted-foreground leading-relaxed mb-10">
              <p>
                <span className="font-bold text-primary">哈机觅（hseek.cn）</span>，正式告别
              </p>
              <div className="space-y-1 text-base italic">
                <p>风吹过褪色的墙边，</p>
                <p>吹乱沉默的视线，</p>
                <p>像在这城市之中，</p>
                <p>寻找命运的残篇。</p>
                <p>而我把所有未竟的话，</p>
                <p>写成一场机缘寻觅。</p>
              </div>
              <p className="text-xl font-bold text-foreground mt-6">
                完。
              </p>
            </div>

            <Link href="/">
              <Button 
                size="lg" 
                className="rounded-full px-8 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
              >
                返回首页
                <ArrowLeft className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-card/80 border-t border-border/60">
        <div className="container text-center">
          <p className="text-muted-foreground text-sm">
            哈机觅 · 深圳大学城校园匹配平台
          </p>
          <p className="text-muted-foreground/70 text-xs mt-2">
            始于2026年3月 · 终于2026年4月 · 感谢相遇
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
    </div>
  );
}
