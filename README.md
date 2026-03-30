# Talkify – WhatsApp‑style Real‑time Chat App

Talkify is a full‑stack, WhatsApp Web–style 1‑to‑1 chat application with real‑time messaging, message statuses, online presence, typing indicators, reactions, and rich profile/settings management. The stack is **React + Vite + Tailwind** on the frontend and **Node.js + Express + MongoDB + Socket.io** on the backend.

> Tip: Open the app in two different browsers or tabs (two different accounts) to see real‑time updates, presence, typing, and message statuses in action.

---

## Features

**Real‑time chat & delivery**
- 1‑to‑1 conversations with **Socket.io** for real‑time updates.
- Message status lifecycle: **sent → delivered → read** (controlled by user read‑receipt setting).
- **Typing indicators** per conversation.
- **Online / offline presence** with last‑seen timestamps and a global “reconnecting…” banner when the socket is offline.

**Messages & conversations**
- Text and **image messages** (images are uploaded to **Cloudinary**).
- **Reply** to a specific message with inline preview in the bubble.
- **Edit** your own messages with “edited” metadata.
- **Delete for me** or **delete for everyone** (replaced with “This message was deleted”).
- **Reactions** with multiple emojis per message and real‑time updates.
- **Star / unstar messages** to bookmark important messages.
- **Forward messages** to another conversation.
- Per‑conversation **search** with server‑side filtering.
- **Pin** conversations to the top and **mute** conversations (affects local notifications/sounds).
- Unread count badges per chat and unread count in the **browser tab title**.

**User accounts & auth**
- Email/password **registration & login** with **JWT**.
- Persistent login using localStorage and a `/api/auth/verify` endpoint.
- **Forgot password** flow using email + secure token and a **reset password** page.
- Per‑user **settings**:
  - Show/hide **last seen**.
  - Enable/disable **read receipts**.
  - Enable/disable **message sound**.
- **Avatar upload** via Cloudinary.
- **Change password** from the profile panel.
- **Delete account**, which also cleans up conversations and messages.

**Privacy & blocking**
- **Block/unblock users**; blocked users cannot start or continue conversations.
- User search automatically excludes users you blocked and users who blocked you.

**UI/UX**
- WhatsApp Web–inspired responsive layout (sidebar + chat panel) with mobile optimizations.
- Modern UI built with Tailwind (dark/light theming via localStorage + `document.documentElement` class).
- In‑tab **desktop notifications** and subtle **beep** sound for new messages (both respect mute/sound settings and tab visibility).
- Skeleton loaders and clear error states for loading conversations and messages.

---

## Tech Stack

**Frontend**
- React (with hooks and context)
- React Router (protected/public routes)
- Vite (bundler/dev server)
- Tailwind CSS + PostCSS + Autoprefixer
- Axios (REST API client with auth interceptor)
- Socket.io‑client (real‑time events)
- Day.js (date/time formatting)
- Emoji‑mart (emoji picker)

**Backend**
- Node.js + Express
- MongoDB + Mongoose (models for `User`, `Conversation`, `Message`)
- Socket.io (websocket server with JWT auth middleware)
- JSON Web Tokens (`jsonwebtoken`) for auth
- Bcrypt (`bcryptjs`) for password hashing
- Cloudinary + Multer (file uploads for avatars and message images)
- Nodemailer (Gmail‑based password reset emails)
- CORS, dotenv, express‑rate‑limit (optional), etc.

**Deployment (example setup)**
- Frontend: Vercel / Netlify / any static host.
- Backend: Render / Railway / any Node host.
- MongoDB Atlas (managed MongoDB).
- Cloudinary for media storage.

You can adapt hosting providers as needed; just keep the environment variables in sync.

---

## Project Structure

```text
.
├── backend/
│   ├── server.js              # Express app + Socket.io server bootstrap
│   ├── package.json
│   ├── config/
│   │   └── cloudinary.js      # Cloudinary + Multer storage configs
│   ├── controllers/
│   │   ├── authController.js        # Register, login, verify, forgot/reset password
│   │   ├── conversationController.js# List/create/pin/mute/delete conversations, block user
│   │   ├── messageController.js     # List/search/star/forward/upload messages
│   │   └── userController.js        # Search users, profile, settings, password, avatar, delete
│   ├── middleware/
│   │   └── auth.js            # JWT auth middleware for protected routes
│   ├── models/
│   │   ├── User.js
│   │   ├── Conversation.js
│   │   └── Message.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── conversations.js
│   │   └── messages.js
│   └── socket/
│       └── socketHandler.js   # All Socket.io events (send/read/edit/delete/react/typing)
└── frontend/
	 ├── package.json
	 ├── vite.config.js, tailwind.config.js, etc.
	 └── src/
		  ├── main.jsx, App.jsx  # App entry + routing
		  ├── api/axios.js       # Axios instance with JWT interceptor
		  ├── context/
		  │   ├── AuthContext.jsx    # Auth state, login/logout, verify
		  │   └── SocketContext.jsx  # Socket.io client, connection state
		  ├── pages/
		  │   ├── Login.jsx          # Login/register + forgot/reset password UI
		  │   └── Chat.jsx           # Main chat layout
		  └── components/
				├── Sidebar.jsx        # Conversations list, search users, profile panel
				├── SearchPanel.jsx    # User search + start conversation
				├── ProfilePanel.jsx   # Avatar, name, settings, password, delete account
				├── ChatHeader.jsx     # Contact info, presence, block user, search in chat
				├── MessageArea.jsx    # Messages list, search in conversation, reactions, etc.
				├── MessageInput.jsx   # Text/emoji/image input, reply, optimistic updates
				├── ProtectedRoute.jsx # Route guard for authenticated pages
				└── others (header, panels, etc.)
``

---

## Backend – API Overview

All protected routes use the `Authorization: Bearer <token>` header with a JWT created on login/register.

### Auth routes (`/api/auth`)

- `POST /register` – Register a new user.
- `POST /login` – Login, returns `token` and `user` profile.
- `GET /verify` – Verify token and return current user.
- `POST /forgot-password` – Send password reset email with secure token.
- `PUT /reset-password/:token` – Reset password using the token from the email.

### User routes (`/api/users`)

- `GET /search?query=...` – Search users by name (excludes blocked/blocked‑you and yourself).
- `PUT /profile` – Update profile fields (currently full name).
- `PUT /settings` – Update `showLastSeen`, `showReadReceipts`, `soundEnabled`.
- `PUT /password` – Change password (requires current password).
- `POST /avatar` – Upload avatar image (Cloudinary).
- `DELETE /account` – Delete account (requires password; cascades cleanup).

### Conversation routes (`/api/conversations`)

- `GET /` – List all conversations for the logged‑in user, including:
  - `participants`
  - `lastMessage` and `lastMessageAt`
  - `unreadCount` per conversation
  - `isPinned`, `isMuted`
- `POST /` – Create or get an existing 1‑to‑1 conversation with `participantId`.
- `PUT /:conversationId/pin` – Toggle pinned state for current user.
- `PUT /:conversationId/mute` – Toggle muted state for current user.
- `DELETE /:conversationId` – Delete conversation and its messages.
- `PUT /block/:targetUserId` – Block/unblock a user (affects messaging and search).

### Message routes (`/api/messages`)

- `GET /:conversationId` – Paginated list of messages in a conversation.
- `GET /:conversationId/search?q=...` – Search messages by text within a conversation.
- `PUT /:messageId/star` – Toggle star for a specific message for the current user.
- `POST /:messageId/forward` – Forward a message to another conversation.
- `POST /upload` – Upload an image (`multipart/form-data` with field `image`).

---

## Realtime – Socket.io Events

The client connects with:

```js
io(VITE_API_URL, { auth: { token } });
```

**Client → Server**
- `message:send` – Send a message (text/image) with `conversationId`, `content`, `messageType`, optional `replyTo`, and `tempId` for optimistic UI.
- `message:read` – Mark all messages in a conversation as read.
- `typing:start` / `typing:stop` – Typing indicators per conversation.
- `message:react` – Add/update/remove a reaction on a message.
- `message:edit` – Edit your own message (text only).
- `message:delete` – Delete for me or for everyone.

**Server → Client**
- `message:receive` – New message in a conversation (used for both real messages and image upload completions).
- `message:status` – Updates status (`sent`, `delivered`, `read`) and timestamps.
- `message:react:update` – Updated reactions array for a message.
- `message:edited` – Updated content and edit metadata.
- `message:deleted` – Delete‑for‑me or delete‑for‑everyone notification.
- `presence:update` – Online/offline + last‑seen changes for contacts.
- `message:error` – Error for blocked conversations, etc.

---

## Running the Project Locally

### 1. Prerequisites

- Node.js (LTS recommended)
- MongoDB (local instance or MongoDB Atlas URI)
- Cloudinary account (for avatars & message images)
- Gmail (or another SMTP account) for password reset emails

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your_jwt_secret_here
FRONTEND_URL=http://localhost:5173

EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your_app_password_or_smtp_password

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Then start the backend:

```bash
npm run dev
```

### 3. Frontend setup

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/`:

```env
VITE_API_URL=http://localhost:5000
```

Then start the frontend:

```bash
npm run dev
```

The Vite dev server usually runs on `http://localhost:5173`. This should match `FRONTEND_URL` in the backend `.env`.

---

## Typical User Flow

1. **Register** a new account or **login** with an existing one.
2. After login, you land on the **Chats** page:
	- Start a new chat from **Search** (search users by name).
	- Existing chats show avatar, last message, time, and unread badge.
3. Inside a chat:
	- Send **text**, **emoji**, or **image** messages.
	- Reply, react, edit, delete, and forward messages.
	- See presence (online/last seen), typing indicator, and message statuses.
	- Search inside the conversation and jump to matching messages.
4. From the **Profile** panel:
	- Update your **avatar** and **display name**.
	- Toggle **dark mode**, last seen, read receipts, and sounds.
	- Change your password or permanently delete your account.
5. Use the chat header menu to **block/unblock** a user if needed.

---

## Notes & Design Decisions

- Messages are written to MongoDB **before** being emitted over Socket.io so they are never lost, even if the recipient is offline.
- Presence uses a per‑user connection counter to handle multiple tabs/devices: the user stays online until all connections close.
- REST APIs are used for initial data (conversations, message history, search), while Socket.io is used for **realtime events only**, which keeps the architecture simple and reliable.

You can customize styling, add group chats, or extend the data model further based on these foundations.
