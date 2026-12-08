import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatDate, formatTime } from "@/lib/format";
import Pagination, { getPage } from "@/components/Pagination";

export const metadata: Metadata = { title: "Admin log" };

const PAGE_SIZE = 25;

export default async function AdminLogPage({ searchParams }: PageProps<"/admin/log">) {
  const { page, skip, take } = getPage((await searchParams).page, PAGE_SIZE);

  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { actor: { select: { name: true } } },
    }),
    prisma.auditLog.count(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Log</h2>
        <p className="mt-1 text-muted">Everything admins have changed, newest first.</p>
      </div>

      {entries.length === 0 ? (
        <p className="text-muted">Nothing has been logged yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-border text-sm text-muted">
              <tr>
                <th className="py-2 pr-4 font-semibold">When</th>
                <th className="py-2 pr-4 font-semibold">Admin</th>
                <th className="py-2 pr-4 font-semibold">Action</th>
                <th className="py-2 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap py-2 pr-4 text-muted">
                    {formatDate(e.createdAt)} {formatTime(e.createdAt)}
                  </td>
                  <td className="py-2 pr-4">{e.actor?.name ?? "Deleted user"}</td>
                  <td className="py-2 pr-4 font-semibold">{e.action}</td>
                  <td className="py-2">{e.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pageCount={Math.ceil(total / PAGE_SIZE)} href={(p) => `/admin/log?page=${p}`} />
    </div>
  );
}
