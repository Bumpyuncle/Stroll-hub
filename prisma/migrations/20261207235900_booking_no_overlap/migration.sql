-- Makes double bookings impossible at the database level.
-- Even if the app had a bug, PostgreSQL refuses two bookings
-- in the same room whose time ranges overlap.
-- Ranges are [start, end), so 14-16 and 16-18 do NOT overlap.

-- Lets a GiST index combine "same room" (=) with "overlapping time" (&&).
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
  ADD CONSTRAINT "booking_no_overlap"
  EXCLUDE USING gist ("roomId" WITH =, tsrange("startTime", "endTime") WITH &&);
