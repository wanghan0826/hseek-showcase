import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { ArrowLeft, Bell, Loader2, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// 格式化日期显示（北京时间 UTC+8）
function formatDate(dateStr: string | Date | null | undefined) {
  if (!dateStr) return "";
  
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "";
  
  // 减去8小时转换为北京时间
  const beijingDate = new Date(date.getTime() - 8 * 60 * 60 * 1000);
  
  return beijingDate.toLocaleString("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 获取通知类型颜色
function getTypeColor(type: string) {
  switch (type) {
    case "info":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "warning":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "success":
      return "bg-green-100 text-green-700 border-green-200";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

// 获取通知类型文字和图标
function getTypeInfo(type: string) {
  switch (type) {
    case "info":
      return { text: "通知", icon: "📢" };
    case "warning":
      return { text: "警告", icon: "⚠️" };
    case "success":
      return { text: "公告", icon: "🎉" };
    default:
      return { text: type, icon: "📢" };
  }
}

type Announcement = {
  id: number;
  title: string;
  content: string;
  type: "info" | "warning" | "success";
  createdAt: string | Date;
  readAt: string | Date | null;
};

export default function Notifications() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  const { data: notifications, isLoading } = trpc.announcement.getHistory.useQuery(
    undefined,
    {
      enabled: isAuthenticated,
    }
  );

  const [previewAnnouncement, setPreviewAnnouncement] = useState<Announcement | null>(null);

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    navigate("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              <h1 className="font-bold text-lg">通知中心</h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="container max-w-2xl py-6">
        <div className="space-y-3">
          <AnimatePresence>
            {notifications?.map((notification) => {
              const typeInfo = getTypeInfo(notification.type);
              const isUnread = !notification.readAt;

              return (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Card
                    className={`cursor-pointer hover:shadow-md transition-shadow ${
                      isUnread ? "border-primary/30 bg-primary/5" : ""
                    }`}
                    onClick={() => setPreviewAnnouncement(notification)}
                  >
                    <CardContent className="py-4">
                      <div className="flex items-start gap-3">
                        <div className="text-xl">{typeInfo.icon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium truncate">
                              {notification.title}
                            </span>
                            {isUnread && (
                              <Badge className="bg-primary/90 text-white text-[10px] px-1.5">
                                新
                              </Badge>
                            )}
                            <Badge className={getTypeColor(notification.type)}>
                              {typeInfo.text}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {notification.content.replace(/<[^>]*>/g, "")}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDate(notification.createdAt)}
                            {notification.readAt && (
                              <span className="ml-2">
                                · 已读于 {formatDate(notification.readAt)}
                              </span>
                            )}
                          </p>
                        </div>
                        <Eye className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {notifications?.length === 0 && (
            <div className="text-center py-16">
              <Bell className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">暂无通知</p>
            </div>
          )}
        </div>
      </div>

      {/* 预览对话框 */}
      <Dialog open={!!previewAnnouncement} onOpenChange={() => setPreviewAnnouncement(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewAnnouncement && (
                <>
                  <span>{getTypeInfo(previewAnnouncement.type).icon}</span>
                  {previewAnnouncement.title}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          {previewAnnouncement && (
            <>
              <div
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: previewAnnouncement.content }}
              />
              <p className="text-xs text-muted-foreground pt-4 border-t">
                发布于 {formatDate(previewAnnouncement.createdAt)}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
