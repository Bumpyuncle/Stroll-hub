import Link from "next/link";

type Props = {
  page: number;
  pageCount: number;
  // Builds the link for a page number, keeping the other filters.
  href: (page: number) => string;
};

export default function Pagination({ page, pageCount, href }: Props) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 text-[15px]">
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn-secondary">
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={href(page + 1)} className="btn-secondary">
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

// Reads ?page= safely and returns skip/take for Prisma.
export function getPage(value: unknown, pageSize: number) {
  const page = Math.max(1, Number.parseInt(typeof value === "string" ? value : "1", 10) || 1);
  return { page, skip: (page - 1) * pageSize, take: pageSize };
}
