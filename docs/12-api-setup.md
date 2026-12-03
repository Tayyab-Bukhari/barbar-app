# API and database setup

The API lives in `server/`: NestJS 12 + PostgreSQL + Prisma 7. The app talks to it over REST
(`docs/13-api-reference.md`). There is no dummy data in the app any more.

**Tested on 2026-12-02** (macOS, Node 22.13 with npm 11, a temporary PostgreSQL 18): migrations, seed,
build, 58 end-to-end tests, and a browser walkthrough of the web app against the API from an empty
database. Not tested: the Homebrew install in step 2, real SMS, deployment.

## 1. Tools
Use **Node 24 LTS** (includes npm 11). The generator needs Node 22.22.3 or newer, and npm 10 failed to
install the server's packages (`Cannot read properties of null (reading 'edgesOut')`).
```bash
nvm install 24 && nvm use 24
```

## 2. Database
```bash
brew install postgresql@18
brew services start postgresql@18
export PATH="$(brew --prefix postgresql@18)/bin:$PATH"   # add to ~/.zshrc to keep it

createuser barbar --pwprompt --createdb   # Prisma needs createdb for its shadow database
createdb barbar --owner=barbar
psql "postgresql://barbar:YOUR_PASSWORD@localhost:5432/barbar" -c "select 1"
```
**Intel Macs:** Homebrew no longer builds ready-made packages for them, so this compiles PostgreSQL
and its tools from source and can take hours. Leave it running. Alternatives:
[Postgres.app](https://postgresapp.com) (check that the current version supports your Mac) or a hosted
PostgreSQL, where you only change `DATABASE_URL`. Homebrew's local setup trusts every local
connection, so the password is not checked on your own machine; a real server must check it.

## 3. Settings
```bash
cp server/.env.example server/.env
openssl rand -base64 48        # use the output as JWT_SECRET
```
Fill in `server/.env` (no blank values except `DEV_OTP_CODE` if you want random codes):

| Setting | Meaning |
|---------|---------|
| `DATABASE_URL` | the database from step 2 |
| `JWT_SECRET` | at least 32 characters; never share it |
| `CORS_ORIGIN` | addresses allowed to call the API from a browser (Expo web: `http://localhost:8081`) |
| `DEV_OTP_CODE` | development only: every customer code becomes this value. Empty prints a random code in the server terminal. Refused in production |
| `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD` | your owner (admin) login, created by the seed |

## 4. Create the tables and your owner login
```bash
cd server
npm install
npx prisma migrate deploy
npx prisma db seed
```
The seed creates the salon and your owner only. **There are no sample services or staff.** Add them in
the app: sign in as the owner, then Settings > Services aur rates and Team aur logins.
Running the seed again with the same email changes nothing (it cannot reset a password).

## 5. Run everything
```bash
# terminal 1 (API)
cd server && npm run start:dev        # http://localhost:3000/api/v1

# terminal 2 (app), from the project root
cp .env.example .env                  # EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
npm start                             # press w for the web app
```
A real phone cannot reach `localhost`: set `EXPO_PUBLIC_API_URL` to `http://<your computer's network
address>:3000/api/v1`, and add the app's address to `CORS_ORIGIN` if you use web.

Try it: log in as the owner, add services and a stylist (the screen shows a one-time temporary
password), then sign up as a customer with any Pakistani mobile number and the `DEV_OTP_CODE`.

## 6. Checks
```bash
cd server
npm run verify                  # build, lint, unit tests

# End-to-end tests use a SEPARATE database. They wipe it. The name must contain "test".
createdb barbar_test --owner=barbar
DATABASE_URL=postgresql://barbar:YOUR_PASSWORD@localhost:5432/barbar_test npx prisma migrate deploy
TEST_DATABASE_URL=postgresql://barbar:YOUR_PASSWORD@localhost:5432/barbar_test npm run test:e2e
```
The tests refuse to run on any other database, never read `.env`, and check the real connection before
wiping anything. GitHub runs both suites on every push (`.github/workflows/ci.yml`).

## 7. What is not done
- **Real SMS:** implement `OtpSender` (`server/src/auth/otp-sender.ts`). Until then the server refuses
  to start with `NODE_ENV=production`.
- **Invitation emails:** the owner sees a one-time temporary password instead.
- **WhatsApp automation, reminders sent by the server, JazzCash/Easypaisa API verification.**
- **Web sign-in storage:** the refresh token is kept in `sessionStorage` on web. Move it to an
  HttpOnly cookie before real customers use the web app.
- Deployment: hosted PostgreSQL with backups, HTTPS, secrets on the host, `npx prisma migrate deploy`,
  `npm run build`, `npm run start:prod`. Behind a proxy, configure Express "trust proxy" so rate limits
  see real addresses.

## Added a table or endpoint?
`npx prisma migrate dev --name <what>`, then `npx prisma generate`. Update the end-to-end tests,
`docs/13-api-reference.md` and, if the app reads it, `src/shared/data/api/schemas.ts`.
