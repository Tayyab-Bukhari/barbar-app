-- A stylist can have only one customer in the chair at a time.
CREATE UNIQUE INDEX "Booking_one_in_progress_per_staff"
  ON "Booking" ("staffId")
  WHERE "status" = 'in-progress';
