import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { AdminShowcaseBanner } from "@/components/AdminShowcaseBanner";
import {
  ArrowLeft,
  Shield,
  Loader2,
  Plus,
  Edit2,
  Trash2,
  Bell,
  Calendar,
  X,
  Check,
  Zap,
  Eye,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// 格式化日期显示（北京时间）
function formatDate(dateStr: string | Date | null | undefined) {
  if (!dateStr) return "未设置";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "未设置";
  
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

// 格式化完整日期（用于 datetime-local 输入框）
function formatDateTimeLocal(dateStr: string | Date | null | undefined) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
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

// 获取通知类型文字
function getTypeText(type: string) {
  switch (type) {
    case "info":
      return "普通";
    case "warning":
      return "警告";
    case "success":
      return "成功";
    default:
      return type;
  }
}

type Announcement = {
  id: number;
  title: string;
  content: string;
  type: "info" | "warning" | "success";
  isActive: boolean;
  expireAt: Date | null;
  createdBy: number;
  createdAt: Date;
};

export default function AdminAnnouncements() {
  const { user, isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  const {
    data: announcements,
    isLoading,
    refetch,
  } = trpc.announcement.list.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  const createMutation = trpc.announcement.create.useMutation({
    onSuccess: () => {
      toast.success("通知已发送");
      setIsCreateDialogOpen(false);
      setNewAnnouncement({ title: "", content: "", type: "info", expireAt: "" });
      refetch();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const updateMutation = trpc.announcement.update.useMutation({
    onSuccess: () => {
      toast.success("通知已更新");
      setEditingAnnouncement(null);
      refetch();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const deactivateMutation = trpc.announcement.deactivate.useMutation({
    onSuccess: () => {
      toast.success("通知已停用");
      refetch();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  const deleteMutation = trpc.announcement.delete.useMutation({
    onSuccess: () => {
      toast.success("通知已删除");
      refetch();
    },
    onError: (err: { message: string }) => toast.error(err.message),
  });

  // 创建通知对话框状态
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({
    title: "",
    content: "",
    type: "info" as "info" | "warning" | "success",
    expireAt: "",
  });

  // 编辑状态
  const [editingAnnouncement, setEditingAnnouncement] = useState<{
    id: number;
    title: string;
    content: string;
    type: "info" | "warning" | "success";
    expireAt: string;
  } | null>(null);

  // 删除确认
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // 预览状态
  const [previewAnnouncement, setPreviewAnnouncement] = useState<Announcement | null>(null);

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "admin") {
    navigate("/dashboard");
    return null;
  }

  const handleCreate = () => {
    if (!newAnnouncement.title.trim() || !newAnnouncement.content.trim()) {
      toast.error("请填写标题和内容");
      return;
    }

    createMutation.mutate({
      title: newAnnouncement.title,
      content: newAnnouncement.content,
      type: newAnnouncement.type,
      expireAt: newAnnouncement.expireAt ? new Date(newAnnouncement.expireAt) : null,
    });
  };

  const handleUpdate = () => {
    if (!editingAnnouncement) return;
    if (!editingAnnouncement.title.trim() || !editingAnnouncement.content.trim()) {
      toast.error("请填写标题和内容");
      return;
    }

    updateMutation.mutate({
      id: editingAnnouncement.id,
      title: editingAnnouncement.title,
      content: editingAnnouncement.content,
      type: editingAnnouncement.type,
      expireAt: editingAnnouncement.expireAt ? new Date(editingAnnouncement.expireAt) : null,
    });
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id });
    setDeleteConfirmId(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/admin")}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              <h1 className="font-bold text-lg">通知管理</h1>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setIsCreateDialogOpen(true)}
            className="text-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> 发送通知
          </Button>
        </div>
      </nav>

      <div className="container max-w-4xl py-8">
        <AdminShowcaseBanner />
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-1">通知公告</h2>
          <p className="text-sm text-muted-foreground">
            创建和管理平台公告，通知将在用户 Dashboard 弹窗显示
          </p>
        </div>

        {/* 通知列表 */}
        <div className="space-y-4">
          <AnimatePresence>
            {announcements?.map((announcement) => (
              <motion.div
                key={announcement.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card className={announcement.isActive ? "" : "opacity-60"}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <CardTitle className="text-base">
                            {announcement.title}
                          </CardTitle>
                          <Badge className={getTypeColor(announcement.type)}>
                            {getTypeText(announcement.type)}
                          </Badge>
                          {!announcement.isActive && (
                            <Badge variant="outline" className="text-muted-foreground">
                              已停用
                            </Badge>
                          )}
                          {announcement.expireAt && new Date(announcement.expireAt) < new Date() && (
                            <Badge variant="outline" className="text-muted-foreground">
                              已过期
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          创建于 {formatDate(announcement.createdAt)}
                          {announcement.expireAt && (
                            <> · 过期时间: {formatDate(announcement.expireAt)}</>
                          )}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewAnnouncement(announcement)}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" /> 预览
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setEditingAnnouncement({
                            id: announcement.id,
                            title: announcement.title,
                            content: announcement.content,
                            type: announcement.type,
                            expireAt: formatDateTimeLocal(announcement.expireAt),
                          })
                        }
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" /> 编辑
                      </Button>
                      {announcement.isActive ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deactivateMutation.mutate({ id: announcement.id })}
                        >
                          <X className="w-3.5 h-3.5 mr-1" /> 停用
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteConfirmId(announcement.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" /> 删除
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>

          {announcements?.length === 0 && (
            <div className="text-center py-12">
              <Bell className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground mb-4">暂无通知</p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" /> 发送第一条通知
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 创建通知对话框 */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>发送新通知</DialogTitle>
            <DialogDescription>
              通知将在用户进入 Dashboard 时弹出显示
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">标题</Label>
              <Input
                id="title"
                placeholder="通知标题"
                value={newAnnouncement.title}
                onChange={(e) =>
                  setNewAnnouncement({ ...newAnnouncement, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">类型</Label>
              <Select
                value={newAnnouncement.type}
                onValueChange={(value: "info" | "warning" | "success") =>
                  setNewAnnouncement({ ...newAnnouncement, type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">普通通知</SelectItem>
                  <SelectItem value="warning">警告通知</SelectItem>
                  <SelectItem value="success">成功通知</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">内容</Label>
              <Textarea
                id="content"
                placeholder="通知内容（支持 HTML 格式）"
                value={newAnnouncement.content}
                onChange={(e) =>
                  setNewAnnouncement({ ...newAnnouncement, content: e.target.value })
                }
                rows={6}
              />
              <p className="text-xs text-muted-foreground">
                支持简单的 HTML 标签，如 &lt;b&gt;, &lt;i&gt;, &lt;a&gt;, &lt;img&gt; 等
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expireAt">过期时间（可选）</Label>
              <Input
                id="expireAt"
                type="datetime-local"
                value={newAnnouncement.expireAt}
                onChange={(e) =>
                  setNewAnnouncement({ ...newAnnouncement, expireAt: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground">
                不设置则永不过期
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateDialogOpen(false)}
            >
              取消
            </Button>
            <Button
              onClick={handleCreate}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              发送通知
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑通知对话框 */}
      <Dialog open={!!editingAnnouncement} onOpenChange={() => setEditingAnnouncement(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑通知</DialogTitle>
          </DialogHeader>
          {editingAnnouncement && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>标题</Label>
                <Input
                  value={editingAnnouncement.title}
                  onChange={(e) =>
                    setEditingAnnouncement({ ...editingAnnouncement, title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>类型</Label>
                <Select
                  value={editingAnnouncement.type}
                  onValueChange={(value: "info" | "warning" | "success") =>
                    setEditingAnnouncement({ ...editingAnnouncement, type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">普通通知</SelectItem>
                    <SelectItem value="warning">警告通知</SelectItem>
                    <SelectItem value="success">成功通知</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>内容</Label>
                <Textarea
                  value={editingAnnouncement.content}
                  onChange={(e) =>
                    setEditingAnnouncement({ ...editingAnnouncement, content: e.target.value })
                  }
                  rows={6}
                />
              </div>
              <div className="space-y-2">
                <Label>过期时间</Label>
                <Input
                  type="datetime-local"
                  value={editingAnnouncement.expireAt}
                  onChange={(e) =>
                    setEditingAnnouncement({ ...editingAnnouncement, expireAt: e.target.value })
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingAnnouncement(null)}>
              取消
            </Button>
            <Button onClick={handleUpdate} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Check className="w-4 h-4 mr-2" />
              )}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 预览对话框 */}
      <Dialog open={!!previewAnnouncement} onOpenChange={() => setPreviewAnnouncement(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {previewAnnouncement && (
                <Badge className={getTypeColor(previewAnnouncement.type)}>
                  {getTypeText(previewAnnouncement.type)}
                </Badge>
              )}
              {previewAnnouncement?.title}
            </DialogTitle>
          </DialogHeader>
          {previewAnnouncement && (
            <div
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: previewAnnouncement.content }}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewAnnouncement(null)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={deleteConfirmId !== null} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              此操作无法撤销，确定要删除这条通知吗？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
            >
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
