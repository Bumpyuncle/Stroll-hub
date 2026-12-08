// Fills the database with demo data.
// Run with: npx prisma db seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Returns a date `days` from today at the given hour (local time).
function at(days: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  console.log("Clearing old data...");
  await prisma.auditLog.deleteMany();
  await prisma.eventRegistration.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.room.deleteMany();
  await prisma.user.deleteMany();
  await prisma.setting.deleteMany();

  console.log("Creating users...");
  const passwordHash = await bcrypt.hash("password123", 10);
  const paidUntil = at(180, 0);

  const admin = await prisma.user.create({
    data: {
      name: "Admin Stroll",
      email: "admin@stroll.gg",
      passwordHash,
      role: "ADMIN",
      membershipStatus: "PAID",
      paidUntil,
    },
  });

  const members = await Promise.all(
    [
      { name: "Sara Lind", email: "sara@stroll.gg", paid: true },
      { name: "Omar Haddad", email: "omar@stroll.gg", paid: true },
      { name: "Elin Berg", email: "elin@stroll.gg", paid: true },
      { name: "Noah Karlsson", email: "noah@stroll.gg", paid: false },
      { name: "Maja Ek", email: "maja@stroll.gg", paid: false },
    ].map((m) =>
      prisma.user.create({
        data: {
          name: m.name,
          email: m.email,
          passwordHash,
          membershipStatus: m.paid ? "PAID" : "UNPAID",
          paidUntil: m.paid ? paidUntil : null,
        },
      }),
    ),
  );

  console.log("Creating rooms...");
  const [pcArena, consoleLounge, boardRoom, streamRoom, lounge] = await Promise.all([
    prisma.room.create({
      data: {
        name: "PC Arena",
        description: "10 gaming PCs with 240 Hz screens. Perfect for team practice.",
        type: "PC",
        capacity: 10,
      },
    }),
    prisma.room.create({
      data: {
        name: "Console Lounge",
        description: "PS5, Xbox Series X and Nintendo Switch on big screens.",
        type: "CONSOLE",
        capacity: 6,
      },
    }),
    prisma.room.create({
      data: {
        name: "Board Game Room",
        description: "Over 100 board games and card games. Tables for 12.",
        type: "BOARD_GAMES",
        capacity: 12,
      },
    }),
    prisma.room.create({
      data: {
        name: "Stream Studio",
        description: "Soundproof room with camera, mic and lights for streaming.",
        type: "PC",
        capacity: 2,
      },
    }),
    prisma.room.create({
      data: {
        name: "Chill Lounge",
        description: "Sofas, retro consoles and a projector.",
        type: "LOUNGE",
        capacity: 8,
      },
    }),
  ]);

  console.log("Creating events...");
  const events = await Promise.all([
    prisma.event.create({
      data: {
        title: "LAN Night",
        description: "Bring your friends and play all night. Snacks included.",
        category: "LAN",
        startTime: at(4, 18),
        endTime: at(4, 23),
        capacity: 10,
        roomId: pcArena.id,
        createdById: admin.id,
      },
    }),
    prisma.event.create({
      data: {
        title: "Smash Bros Tournament",
        description: "1v1 bracket, best of 3. Prizes for the top three.",
        category: "TOURNAMENT",
        startTime: at(7, 14),
        endTime: at(7, 19),
        capacity: 16,
        roomId: consoleLounge.id,
        createdById: admin.id,
      },
    }),
    prisma.event.create({
      data: {
        title: "Board Game Afternoon",
        description: "Try new games with other members. Beginners welcome!",
        category: "MEETUP",
        startTime: at(10, 12),
        endTime: at(10, 17),
        capacity: 12,
        roomId: boardRoom.id,
        createdById: admin.id,
      },
    }),
    prisma.event.create({
      data: {
        title: "Intro to Streaming",
        description: "Learn OBS, overlays and how to start streaming on Twitch.",
        category: "WORKSHOP",
        startTime: at(14, 17),
        endTime: at(14, 19),
        capacity: 2,
        roomId: streamRoom.id,
        createdById: admin.id,
      },
    }),
  ]);

  console.log("Creating registrations...");
  await prisma.eventRegistration.createMany({
    data: [
      { userId: members[0].id, eventId: events[0].id },
      { userId: members[1].id, eventId: events[0].id },
      { userId: members[2].id, eventId: events[1].id },
      { userId: members[3].id, eventId: events[2].id },
      { userId: members[4].id, eventId: events[2].id },
      // "Intro to Streaming" is full (2 spots), so Elin is on the waitlist.
      { userId: members[0].id, eventId: events[3].id },
      { userId: members[1].id, eventId: events[3].id },
      { userId: members[2].id, eventId: events[3].id, status: "WAITLISTED" },
    ],
  });

  console.log("Creating bookings...");
  await prisma.booking.createMany({
    data: [
      { userId: members[0].id, roomId: pcArena.id, startTime: at(0, 16), endTime: at(0, 18) },
      { userId: members[1].id, roomId: consoleLounge.id, startTime: at(0, 19), endTime: at(0, 21) },
      { userId: members[2].id, roomId: boardRoom.id, startTime: at(1, 12), endTime: at(1, 15) },
      { userId: members[0].id, roomId: streamRoom.id, startTime: at(2, 10), endTime: at(2, 12) },
      { userId: members[1].id, roomId: lounge.id, startTime: at(3, 18), endTime: at(3, 21) },
    ],
  });

  await prisma.setting.create({
    data: { key: "discordDailySummary", value: "true" },
  });

  await prisma.auditLog.createMany({
    data: [
      { actorId: admin.id, action: "Created room", details: "PC Arena" },
      { actorId: admin.id, action: "Marked as paid", details: "Sara Lind" },
      { actorId: admin.id, action: "Created event", details: "LAN Night" },
    ],
  });

  console.log("Done! Log in with admin@stroll.gg / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
