# PublicEye

PublicEye is a civic issue reporting and resolution platform that connects residents with their municipal teams. Residents can report neighborhood problems, follow progress using a tracking ID, and see public updates from the officers handling their reports. Municipal administrators get a shared workspace to review, prioritize, assign, and resolve those reports.

## How It Works

1. A resident creates an account and submits an issue with a category, description, location, and optional photo.
2. PublicEye records the report and gives it a sequential tracking ID (for example, `PE-1001`).
3. Municipal staff review the report, set its priority, assign an officer, and update its status.
4. Each status change and public resolution remark is added to the report timeline, where the resident can follow it from **My Reports** or **Track an Issue**.

## What You Can Do

### Residents
- Submit reports about local issues such as potholes, broken lights, garbage, or water problems.
- Attach a photo and provide GPS coordinates or an address.
- View submitted reports and their current status.
- Track a report by its PublicEye tracking ID and read municipal updates.
- Ask the support chatbot for help.

### Municipal Administrators
- Register with a municipal invite code and select a department.
- View an operations overview with report totals, pending and in-progress counts, resolution rate, categories, and location hotspots.
- Search and filter complaints by tracking ID or keywords, status, category, and priority.
- Review citizen details, photos, map locations, and the complete status timeline.
- Set priority, assign an officer, and publish status updates and resolution notes to the resident's tracker.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Lucide
- **Backend:** Node.js, Express, JWT authentication, bcryptjs
- **Database:** MongoDB with Mongoose
- **Image storage:** Cloudinary
- **Optional AI support:** OpenAI-compatible chat completions API
- **Deployment:** Vercel (client) and Render (server)

## Project Structure

```text
PublicEye/
├── client/   # React application
└── server/   # Express API, MongoDB models, routes, and middleware
```

## Run Locally

### 1. Configure and run the API

Start a MongoDB instance or use MongoDB Atlas. In PowerShell:

```powershell
cd server
Copy-Item .env.example .env
```

Set `MONGODB_URI` and a long, unique `JWT_SECRET` in `server/.env`. Set a private `ADMIN_INVITE_CODE` for municipal admin sign-up; replace the example value before sharing or deploying the application. For report photo uploads, configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. To enable chatbot responses, configure `OPENAI_API_KEY`.

```powershell
npm install
npm run dev
```

The API runs at `http://localhost:5000` by default.

### 2. Configure and run the client

In another terminal:

```powershell
cd client
Copy-Item .env.example .env
npm install
npm run dev
```

The client runs at the Vite URL shown in the terminal (normally `http://localhost:5173`). Set `VITE_API_URL` if the API is hosted at a different address; it should include `/api`.

## Deployment

- **Database:** Configure a MongoDB Atlas connection and set `MONGODB_URI` on the API host.
- **Backend:** Deploy `server/` as a Render web service using `npm install` and `npm start`. Configure `JWT_SECRET`, `ADMIN_INVITE_CODE`, `CORS_ORIGIN`, and any Cloudinary or AI settings in the host's environment variables.
- **Frontend:** Deploy `client/` to Vercel using `npm run build` and the `dist` output directory. Set `VITE_API_URL` to the deployed API URL ending in `/api`.
- Use a private, unique invite code in deployed environments; do not reuse development values.
