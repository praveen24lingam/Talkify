# WhatsApp Clone

## Live Demo
[URL] — open in two tabs to test real-time messaging

## Features
- Real-time 1-on-1 messaging with Socket.io
- Message status: sent, delivered, read (ticks)
- Online/offline presence with last seen
- Typing indicators
- Unread message count badges
- User search to start new conversations
- JWT authentication
- Persistent message history
- Responsive — works on mobile

## Tech Stack
Frontend: React, Tailwind CSS, Socket.io-client
Backend: Node.js, Express, Socket.io, MongoDB
Deployment: Vercel (frontend), Render (backend)

## Run Locally
1. Clone the repo
2. `cd backend` → `npm install` → add `.env` → `npm run dev`
3. `cd frontend` → `npm install` → add `.env` → `npm run dev`

## Why I built it this way
Messages are saved to MongoDB before delivery so 
no message is ever lost even if recipient is offline.

Presence uses a connection counter so if you open 
two tabs you stay online until both are closed.

The app uses REST API for loading history and 
Socket.io only for real-time events — this way 
history always loads even if socket is slow.
