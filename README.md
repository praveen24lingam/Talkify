<div align="center">

<img src="https://img.shields.io/badge/Chat-App-blue?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Chat App" />

# 💬 Chat App — Real-Time 1-to-1 Messaging

**A WhatsApp-style real-time chat application with modern UI and powerful features**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express%205-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-Real--Time-010101?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io/)
[![Vite](https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![JWT](https://img.shields.io/badge/JWT-Auth-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media-3448C5?style=flat-square&logo=cloudinary&logoColor=white)](https://cloudinary.com/)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Tech Stack](#-tech-stack)
- [Core Features](#-core-features)
- [Project Structure](#-project-structure)
- [Environment Variables](#-environment-variables)
- [Getting Started](#-getting-started)
- [Build & Deployment](#-build--deployment)

---

## 🌟 Overview

A full-stack real-time chat application built with the **MERN stack** and **Socket.io**, featuring 1-to-1 conversations, online presence, typing indicators, read receipts, media messages, message reactions, and a modern responsive UI with dark/light theme support.

---

## 🛠 Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 18 | SPA with `react-router-dom` routing |
| Vite | Dev server & production build |
| Tailwind CSS | Styling + dark/light theme support |
| Axios | HTTP client with interceptors |
| Socket.io Client | Real-time communication |
| dayjs | Date/time formatting |
| emoji-mart | Emoji picker |

### Backend
| Technology | Purpose |
|---|---|
| Node.js + Express 5 | REST API server |
| MongoDB + Mongoose | Database & data models |
| Socket.io Server | Real-time events & presence |
| JSON Web Tokens (JWT) | Authentication |
| bcryptjs | Password hashing |
| Cloudinary + multer | Avatar & image upload/storage |
| Nodemailer | Password reset emails via Gmail |
| express-rate-limit | Rate limiting |

---

## ✨ Core Features

### 🔐 Authentication & Security
- User registration with full name, email, and password
- JWT-based login with protected API routes
- Frontend protected routes (unauthenticated users redirected to login)
- **Password reset flow:** email with secure token → `/reset-password/:token`
- Password update from profile settings
- Full account deletion (removes user, conversations, and messages)

### 👤 User Profile & Settings
- Edit profile name & upload avatar (stored on Cloudinary)
- Toggle: **Show last seen**, **Read receipts**, **Message sound**
- Dark mode / light mode toggle (persisted in `localStorage`)

### 💬 Conversations
- 1-to-1 conversations between users
- Search users by name and start a new chat
- Conversation list with last message preview, time, and unread count
- Online/offline status and last seen (with privacy settings)
- **Pin** conversations to always show on top
- **Mute** conversations (no sound/notifications)
- **Delete** conversation (removes all messages)
- **Block/Unblock** users (blocks chat in both UI and socket flow)

### ✉️ Messages
- **Real-time** sending and receiving via Socket.io
- Message types: **Text** and **Images** (uploaded to Cloudinary)
- **Reply** to a specific message (with preview + scroll-to-original)
- **Edit** own messages (with "edited" tag)
- **Delete** message:
  - *Delete for me*
  - *Delete for everyone* (replaced with "This message was deleted")
- **Reactions:** emoji reaction bar on hover, toggle per user, reaction chips with counts
- **Star / Unstar** messages per user
- **Forward** messages to another conversation
- **Read receipts:** sent → delivered → read (with double-tick indicator)
- **Infinite scroll** upwards to load older messages

### ⚡ Real-Time & Presence
- JWT-protected Socket.io connection (server-side auth middleware)
- Track multiple connections per user
- Online status and last seen stored in DB
- **Presence events** emitted to contacts on connect/disconnect
- **Typing indicators** via `typing:start` / `typing:stop` events
- Live updates for: new messages, edits, deletes, reactions, read/delivered status

### 🔍 Search & UX Enhancements
- **In-conversation search** by message content (jump to message on click)
- **Global user search** by name (to start new chat)
- **Browser tab unread count** — title updates e.g. `(3) ChatApp`, resets on focus
- **Desktop notifications** for new messages when tab is hidden
- **Message sound** using Web Audio API (skipped when muted or disabled)
- **Responsive layout** — sidebar vs chat area with back button on mobile
- WhatsApp Web-style empty state when no conversation is selected

---

## 📁 Project Structure

```
chat-app/
├── backend/
│   ├── server.js                  # Express app, Socket.io, MongoDB
│   ├── models/
│   │   ├── User.js                # User model (settings, presence, tokens)
│   │   ├── Conversation.js        # Conversations (participants, pin/mute)
│   │   └── Message.js             # Messages (content, reactions, status)
│   ├── controllers/
│   │   ├── authController.js      # register, login, forgot/reset password
│   │   ├── conversationController.js  # list, create, pin/mute, delete, block
│   │   ├── messageController.js   # fetch (paginated), upload, search, star, forward
│   │   └── userController.js      # search, profile/settings, avatar, delete account
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── conversations.js
│   │   └── messages.js
│   ├── middleware/
│   │   └── auth.js                # JWT auth middleware
│   ├── config/
│   │   └── cloudinary.js          # Cloudinary + multer config
│   └── socket/
│       └── socketHandler.js       # All socket events (presence, messages, etc.)
│
└── frontend/
    └── src/
        ├── main.jsx               # App entry, theme bootstrap
        ├── App.jsx                # Routes, providers, route guards
        ├── api/
        │   └── axios.js           # Axios instance + auth interceptors
        ├── context/
        │   ├── AuthContext.jsx    # Auth state, login/logout, persistence
        │   └── SocketContext.jsx  # Socket connection lifecycle
        ├── pages/
        │   ├── Login.jsx          # Login / register / forgot / reset flow
        │   └── Chat.jsx           # Main chat layout (sidebar + message area)
        └── components/
            ├── Sidebar.jsx        # Conversations list, presence, pin/mute/delete
            ├── SearchPanel.jsx    # Search users & start new chat
            ├── ProfilePanel.jsx   # Profile, avatar, settings, theme, password
            ├── ChatHeader.jsx     # Conversation header, presence, block user
            ├── MessageArea.jsx    # Messages list, pagination, actions, search
            ├── MessageInput.jsx   # Text/emoji/image input, typing indicator
            └── ProtectedRoute.jsx # Auth guard for private routes
```

---

## 🔐 Environment Variables

### Backend — `backend/.env`

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key

FRONTEND_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_app_password
```

### Frontend — `frontend/.env`

```env
VITE_API_URL=http://localhost:5000
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB (local or Atlas)
- Cloudinary account
- Gmail account (for password reset emails)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/chat-app.git
cd chat-app
```

### 2. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Configure environment

Create `.env` files in both `backend/` and `frontend/` using the variables listed above.

### 4. Run the backend

```bash
cd backend

# Development (with nodemon)
npm run dev

# or Production
npm start
```

### 5. Run the frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. ✅

---

## 📦 Build & Deployment

### Frontend — Vercel / Netlify

```bash
cd frontend
npm run build
# Deploy the generated dist/ folder
```

> Set `VITE_API_URL` to your deployed backend URL in the hosting environment variables.

### Backend — Render / Railway

```bash
cd backend
npm start
```

> Set all environment variables on your hosting platform.
> Make sure `FRONTEND_URL` matches your deployed frontend URL for CORS to work correctly.

---

<div align="center">

Made with ❤️ using MERN Stack + Socket.io

</div>
