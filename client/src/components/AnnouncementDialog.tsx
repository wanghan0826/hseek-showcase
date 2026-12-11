import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Check } from "lucide-react";

type Announcement = {
  id: number;
  title: string;
  content: string;
  type: "info" | "warning" | "success";
  createdAt: string | Date;
};

interface AnnouncementDialogProps {
  announcement: Announcement;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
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

export default function AnnouncementDialog({
  announcement,
  currentIndex,
  totalCount,
  onClose,
}: AnnouncementDialogProps) {
  const typeInfo = getTypeInfo(announcement.type);
  const typeColor = getTypeColor(announcement.type);

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-xl">{typeInfo.icon}</span>
            {announcement.title}
            <Badge className={typeColor}>{typeInfo.text}</Badge>
          </DialogTitle>
        </DialogHeader>
        
        <div
          className="prose prose-sm max-w-none py-4"
          dangerouslySetInnerHTML={{ __html: announcement.content }}
        />

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button onClick={onClose} className="gap-2">
            <Check className="w-4 h-4" />
            我知道了
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
