-- The database itself refuses two active bookings that overlap for one stylist.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking" ADD CONSTRAINT "Booking_valid_time" CHECK ("endsAt" > "startsAt");

ALTER TABLE "Booking" ADD CONSTRAINT "Booking_no_overlap"
  EXCLUDE USING gist ("staffId" WITH =, tstzrange("startsAt", "endsAt") WITH &&)
  WHERE ("status" IN ('upcoming', 'in-progress'));
