import { FlaskConical, ShieldCheck } from "lucide-react";

export function AdminShowcaseBanner() {
  if (import.meta.env.VITE_SHOWCASE_MODE !== "true") return null;

  return (
    <div className="mb-6 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-fuchsia-50 px-4 py-3 text-violet-950">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-white/80 p-2 shadow-sm">
          <FlaskConical className="h-4 w-4 text-violet-600" />
        </div>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            简历演示后台
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-violet-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              安全演示模式
            </span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-violet-700">
            页面中的账号、审核、举报、匹配和公告均为虚构测试数据；所有管理操作只返回演示结果，不写入数据库，也不会发送邮件或通知。
          </p>
        </div>
      </div>
    </div>
  );
}
