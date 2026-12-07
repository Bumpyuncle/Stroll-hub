import type { Metadata } from "next";
import Link from "next/link";
import RoomForm from "@/components/admin/RoomForm";

export const metadata: Metadata = { title: "New room" };

export default function NewRoomPage() {
  return (
    <div className="space-y-6">
      <Link href="/admin/rooms" className="text-[15px] text-muted hover:text-text hover:underline">
        Back to rooms
      </Link>
      <h2 className="text-xl font-bold">New room</h2>
      <RoomForm roomId={null} />
    </div>
  );
}
