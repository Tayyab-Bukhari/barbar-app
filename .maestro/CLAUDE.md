# End-to-end flows (Maestro)
- One YAML file per user journey in `flows/`; run with `npm run test:e2e`.
- Needs a development build and `APP_ID`.
- Run against mock data. Select by visible text or `testID`, never by coordinates.
- Priority journeys: login per role; book a slot; walk-in to token; bill with cash and UPI; commission totals.
