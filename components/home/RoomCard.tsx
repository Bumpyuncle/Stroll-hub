import Link from "next/link";
import Cover from "@/components/ui/Cover";
import { roomTypeInfo } from "@/lib/rooms";
import { formatTime } from "@/lib/format";
import type { RoomType } from "@/lib/generated/prisma/enums";

type Props = {
  room: { id: string; name: string; type: RoomType; imageUrl: string | null };
  status: { openNow: boolean; busyUntil: Date | null };
};

export default function RoomCard({ room, status }: Props) {
  const info = roomTypeInfo[room.type];
  const [text, color] = !status.openNow
    ? ["Closed now", "#5B6475"]
    : status.busyUntil
      ? [`In use until ${formatTime(status.busyUntil)}`, "#9A5B00"]
      : ["Free now", "#1F8A4C"];

  return (
    <Link href={`/rooms/${room.id}`} className="group block">
      <Cover
        src={room.imageUrl}
        alt={room.name}
        tint={info.tint}
        label={info.label}
        sizes="(max-width: 640px) 50vw, 240px"
        className="aspect-[4/5] rounded-2xl transition-transform group-hover:-translate-y-0.5"
      />
      <p className="mt-3 text-[19px] font-bold">{room.name}</p>
      <p className="text-[15px] font-semibold" style={{ color }}>
        {text}
      </p>
    </Link>
  );
}
