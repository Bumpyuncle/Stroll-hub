import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/dal";
import { setMembership, setRole } from "@/app/actions/admin";
import { formatFullDate } from "@/lib/format";
import Pagination, { getPage } from "@/components/Pagination";
import type { Prisma } from "@/lib/generated/prisma/client";

export const metadata: Metadata = { title: "Members" };

const PAGE_SIZE = 20;

export default async function AdminMembersPage({ searchParams }: PageProps<"/admin/members">) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = params.status === "PAID" || params.status === "UNPAID" ? params.status : undefined;

  const where: Prisma.UserWhereInput = {
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
      : {}),
    ...(status ? { membershipStatus: status } : {}),
  };

  const { page, skip, take } = getPage(params.page, PAGE_SIZE);

  const [members, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { name: "asc" },
      skip,
      take,
      include: { _count: { select: { bookings: true, registrations: true } } },
    }),
    prisma.user.count({ where }),
  ]);

  const pageHref = (p: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (status) qs.set("status", status);
    qs.set("page", String(p));
    return `/admin/members?${qs}`;
  };

  return (
    <div className="space-y-6">
      <form className="flex flex-wrap items-end gap-3" action="/admin/members">
        <div className="min-w-60 flex-1">
          <label htmlFor="q" className="label">
            Search
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Name or email" className="input" />
        </div>
        <div>
          <label htmlFor="status" className="label">
            Membership
          </label>
          <select id="status" name="status" defaultValue={status ?? ""} className="input">
            <option value="">All</option>
            <option value="PAID">Paid</option>
            <option value="UNPAID">Not paid</option>
          </select>
        </div>
        <button type="submit" className="btn-secondary">
          Filter
        </button>
      </form>

      <p className="text-sm text-muted">
        {total} {total === 1 ? "member" : "members"}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[15px]">
          <thead className="border-b border-border text-sm text-muted">
            <tr>
              <th className="py-2 pr-4 font-semibold">Name</th>
              <th className="py-2 pr-4 font-semibold">Membership</th>
              <th className="py-2 pr-4 font-semibold">Role</th>
              <th className="py-2 pr-4 font-semibold">Activity</th>
              <th className="py-2 font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {members.map((m) => {
              const isPaid = m.membershipStatus === "PAID";
              const isSelf = m.id === admin.id;
              return (
                <tr key={m.id} className="align-top">
                  <td className="py-3 pr-4">
                    <p className="font-semibold">{m.name}</p>
                    <p className="text-sm text-muted">{m.email}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <p className={isPaid ? "text-success" : "text-warning"}>{isPaid ? "Paid" : "Not paid"}</p>
                    {isPaid && m.paidUntil && <p className="text-sm text-muted">until {formatFullDate(m.paidUntil)}</p>}
                  </td>
                  <td className="py-3 pr-4">{m.role === "ADMIN" ? "Admin" : "Member"}</td>
                  <td className="py-3 pr-4 text-sm text-muted">
                    {m._count.bookings} bookings, {m._count.registrations} events
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <form action={setMembership.bind(null, m.id, isPaid ? "UNPAID" : "PAID")}>
                        <button type="submit" className={isPaid ? "btn-secondary" : "btn-primary"}>
                          {isPaid ? "Mark as not paid" : "Mark as paid"}
                        </button>
                      </form>
                      {!isSelf && (
                        <form action={setRole.bind(null, m.id, m.role === "ADMIN" ? "MEMBER" : "ADMIN")}>
                          <button type="submit" className="btn-secondary">
                            {m.role === "ADMIN" ? "Remove admin" : "Make admin"}
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={Math.ceil(total / PAGE_SIZE)} href={pageHref} />

      <p className="text-sm text-muted">
        Members can pay by card on their membership page. Use &quot;Mark as paid&quot; for cash or Swish. It makes the
        membership valid for one year from today.
      </p>
    </div>
  );
}
