# PublicEye

A full-stack MERN web application for reporting, tracking, and managing local civic issues with live GPS tagging, sequential tracking IDs (`PE-1001`), an AI support chatbot, and an admin analytics dashboard.

## Tech Stack
- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** MongoDB Atlas & Mongoose
- **Deployment:** Vercel (Client) & Render (Server)

## Project Structure
```text
PublicEye/
├── client/   # React frontend
└── server/   # Node.js + Express API
```

## Quick Start

### 1. Backend (`/server`)
```bash
cd server
npm install
```
Create a `.env` file in `/server`:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
AI_API_KEY=your_ai_api_key
```
Run the server:
```bash
npm run dev
```

### 2. Frontend (`/client`)
```bash
cd client
npm install
```
Create a `.env` file in `/client`:
```env
VITE_API_URL=http://localhost:5000/api
```
Run the client:
```bash
npm run dev
```

## Deployment
- **Database:** Create a free M0 cluster on MongoDB Atlas and allow network access (`0.0.0.0/0`).
- **Backend:** Deploy `/server` as a Web Service on Render (`node server.js`) with the `.env` variables above.
- **Frontend:** Deploy `/client` on Vercel (Vite preset) and set `VITE_API_URL` to your Render URL.
