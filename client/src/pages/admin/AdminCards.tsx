import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ArrowLeft, CheckCircle, XCircle, Eye, Clock, Shield, Loader2, Ban, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AdminShowcaseBanner } from "@/components/AdminShowcaseBanner";

export default function AdminCards() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCard, setSelectedCard] = useState<any>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [activeTab, setActiveTab] = useState<"pending" | "rejected">("pending");

  const { data: pendingCards, refetch: refetchPending } = trpc.admin.getPendingCards.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin" && activeTab === "pending",
  });

  const { data: rejectedCards, refetch: refetchRejected } = trpc.admin.getRejectedCards.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin" && activeTab === "rejected",
  });

  const cards = activeTab === "pending" ? pendingCards : rejectedCards;
  const refetch = activeTab === "pending" ? refetchPending : refetchRejected;

  const reviewMutation = trpc.admin.reviewCard.useMutation({
    onSuccess: (_, vars) => {
      toast.success(vars.status === "approved" ? "已通过审核" : "已拒绝");
      setSelectedCard(null); setReviewNote("");
      // 刷新当前列表和另一个列表（因为审核状态变化会影响两个列表）
      refetch();
      if (activeTab === "pending") {
        refetchRejected();
      } else {
        refetchPending();
      }
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }
  if (!isAuthenticated || user?.role !== "admin") { navigate("/dashboard"); return null; }

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center h-14 gap-3">
          <button onClick={() => navigate("/admin")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <div>
              <h1 className="font-bold text-lg leading-tight">校园卡审核</h1>
              <p className="text-xs text-muted-foreground">
                {activeTab === "pending" 
                  ? `${pendingCards?.length ?? 0} 份待审核` 
                  : `${rejectedCards?.length ?? 0} 份已拒绝`}
              </p>
            </div>
          </div>
        </div>
      </nav>

      <div className="container max-w-2xl py-6">
        <AdminShowcaseBanner />
        {/* 标签页切换 */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === "pending" ? "default" : "outline"}
            onClick={() => setActiveTab("pending")}
            className="flex-1 rounded-xl"
          >
            <Clock className="w-4 h-4 mr-2" />
            待审核 ({pendingCards?.length ?? 0})
          </Button>
          <Button
            variant={activeTab === "rejected" ? "default" : "outline"}
            onClick={() => setActiveTab("rejected")}
            className="flex-1 rounded-xl"
          >
            <Ban className="w-4 h-4 mr-2" />
            已拒绝 ({rejectedCards?.length ?? 0})
          </Button>
        </div>

        {!cards?.length ? (
          <Card className="border-dashed">
            <CardContent className="pt-12 pb-12 text-center">
              {activeTab === "pending" ? (
                <>
                  <CheckCircle className="w-10 h-10 mx-auto mb-3 text-green-500" />
                  <p className="text-sm text-muted-foreground">暂无待审核的校园卡</p>
                </>
              ) : (
                <>
                  <Ban className="w-10 h-10 mx-auto mb-3 text-gray-400" />
                  <p className="text-sm text-muted-foreground">暂无已拒绝的记录</p>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {cards.map((card: any, i: number) => (
              <motion.div key={card.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card>
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                          {card.user?.name?.[0] || card.user?.email?.[0] || "?"}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{card.user?.email || `用户 #${card.userId}`}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">{card.submittedAt ? new Date(card.submittedAt).toLocaleString("zh-CN") : "未知时间"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setSelectedCard(card)} className="h-8 rounded-lg text-xs">
                          <Eye className="w-3.5 h-3.5 mr-1" /> 查看
                        </Button>
                        {activeTab === "pending" ? (
                          <>
                            <Button size="sm" variant="outline" onClick={() => reviewMutation.mutate({ cardId: card.id, status: "approved", origin: window.location.origin })}
                              disabled={reviewMutation.isPending} className="h-8 rounded-lg text-xs text-green-600 border-green-200 hover:bg-green-50">
                              <CheckCircle className="w-3.5 h-3.5 mr-1" /> 通过
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setSelectedCard({ ...card, action: "reject" })}
                              disabled={reviewMutation.isPending} className="h-8 rounded-lg text-xs text-red-500 border-red-200 hover:bg-red-50">
                              <XCircle className="w-3.5 h-3.5 mr-1" /> 拒绝
                            </Button>
                          </>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => reviewMutation.mutate({ cardId: card.id, status: "approved", origin: window.location.origin })}
                            disabled={reviewMutation.isPending} className="h-8 rounded-lg text-xs text-blue-600 border-blue-200 hover:bg-blue-50">
                            <RotateCcw className="w-3.5 h-3.5 mr-1" /> 重新通过
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selectedCard} onOpenChange={() => { setSelectedCard(null); setReviewNote(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedCard?.action === "reject" ? "拒绝审核" : 
               selectedCard?.status === "rejected" ? "重新审核（已拒绝）" : "校园卡详情"}
            </DialogTitle>
          </DialogHeader>
          {selectedCard && (
            <div className="space-y-4 py-2">
              {selectedCard.freshImageUrl && (
                <img src={selectedCard.freshImageUrl} alt="校园卡" className="w-full rounded-xl object-cover max-h-64" />
              )}
              <div className="p-3 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">用户邮箱: {selectedCard.user?.email || `ID: ${selectedCard.userId}`}</p>
                <p className="text-xs text-muted-foreground mt-1">提交时间: {selectedCard.submittedAt ? new Date(selectedCard.submittedAt).toLocaleString("zh-CN") : "未知时间"}</p>
              </div>
              {selectedCard.action === "reject" && (
                <div className="space-y-2">
                  <Label>拒绝原因（可选）</Label>
                  <textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="请说明拒绝原因..." rows={3}
                    className="w-full rounded-xl p-3 text-sm border border-border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => { setSelectedCard(null); setReviewNote(""); }}>取消</Button>
            {selectedCard?.action === "reject" ? (
              <Button variant="destructive" onClick={() => reviewMutation.mutate({ cardId: selectedCard.id, status: "rejected", reviewNote: reviewNote || undefined, origin: window.location.origin })}
                disabled={reviewMutation.isPending}>
                {reviewMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} 确认拒绝
              </Button>
            ) : selectedCard?.status === "rejected" ? (
              <Button onClick={() => reviewMutation.mutate({ cardId: selectedCard?.id, status: "approved", origin: window.location.origin })}
                disabled={reviewMutation.isPending} className="bg-blue-600 hover:bg-blue-700">
                {reviewMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} 重新通过审核
              </Button>
            ) : (
              <Button onClick={() => reviewMutation.mutate({ cardId: selectedCard?.id, status: "approved", origin: window.location.origin })}
                disabled={reviewMutation.isPending}>
                {reviewMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null} 通过审核
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
