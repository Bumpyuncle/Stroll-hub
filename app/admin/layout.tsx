import { requireAdmin } from "@/lib/dal";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-4">
        <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
