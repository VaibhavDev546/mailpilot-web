# MailPilot Web

React + Vite port of the MailPilot Expo app, using react-native-web.

    npm install
    cp .env.example .env
    npm run dev

- The web app always uses the backend API. Set `VITE_API_URL` to the backend base URL; `.env.example` targets `http://localhost:4000`.
- On first launch, the sign-in page checks whether an owner account exists and opens registration if it does not. Registration is available only once.
- Sign in with the owner credentials configured or registered through the backend.
- The API token is kept in localStorage.
- Follow-up reminders work only while a tab is open.
- On static hosting, rewrite all routes to `index.html`.
