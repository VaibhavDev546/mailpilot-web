# MailPilot Web

React + Vite port of the MailPilot Expo app, using react-native-web.

    npm install
    cp .env.example .env
    npm run dev

- `VITE_DATA_SOURCE=api` and `VITE_API_URL` connect the backend. Defaults in `.env.example` target a backend on `http://localhost:4000`.
- On first launch, the sign-in page checks whether an owner account exists and opens registration if it does not. Registration is available only once.
- Sign in with the owner credentials configured or registered through the backend.
- The API token is kept in localStorage.
- Follow-up reminders work only while a tab is open.
- On static hosting, rewrite all routes to `index.html`.
