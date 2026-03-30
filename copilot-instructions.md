# Project: MERN Real-Time Chat App

## Tech Stack
- Backend: Node.js, Express, MongoDB, Mongoose, Socket.io, JWT, bcryptjs
- Frontend: React (Vite), Tailwind CSS, socket.io-client, axios, react-router-dom, dayjs

## Project Structure
/backend
  /models - User.js, Conversation.js, Message.js
  /controllers - authController.js, conversationController.js,
    messageController.js, userController.js
  /middleware - auth.js
  /routes - auth.js, conversations.js, messages.js, users.js
  /socket - socketHandler.js
  server.js

/frontend/src
  /api - axios.js
  /context - AuthContext.jsx, SocketContext.jsx
  /pages - Login.jsx, Chat.jsx
  /components - Sidebar.jsx, ChatHeader.jsx,
    MessageArea.jsx, MessageInput.jsx,
    SearchPanel.jsx, ProfilePanel.jsx,
    ProtectedRoute.jsx

## Coding Rules — Follow Every Time
1. Never rewrite existing files from scratch
2. Never change existing logic or variable names
3. Only add new code where needed
4. Keep code simple like a student wrote it
5. useState and useEffect only in React
6. No new packages unless listed in feature
7. Show complete updated file after every change
8. One feature at a time
9. If something is already working, do not touch it
10. No extra abstractions, no design patterns

## Auto Implementation Rule
When this project opens, go through every feature 
in the checklist below one by one:
- Check if the feature already exists in codebase
- If YES: mark it as done, move to next
- If NO: implement it immediately, then move to next
- Do this automatically without asking me
- After all features done, tell me what was 
  already there and what you implemented

## Full Feature Checklist

### Auth & Account
- [ ] Register with name, email, password
- [ ] Login with JWT token
- [ ] Logout
- [ ] Token persistence on refresh
- [ ] Forgot password via email (nodemailer)
- [ ] Change password (current + new + confirm)
- [ ] Edit profile name
- [ ] Profile picture upload (Cloudinary)
- [ ] Account delete (user + messages + conversations)

### User Discovery
- [ ] Search users by name
- [ ] Debounced search (400ms)
- [ ] Exclude self from results
- [ ] Show avatar, name, online status in results
- [ ] Start new conversation on click

### Conversation System
- [ ] 1-on-1 conversation create or reuse
- [ ] Conversation list in sidebar
- [ ] Last message preview
- [ ] Timestamp on each conversation
- [ ] Unread message count badge
- [ ] Sort by latest message
- [ ] Pin conversation (stays on top)
- [ ] Mute conversation (no notifications)
- [ ] Delete conversation (removes messages too)
- [ ] Block / unblock user

### Core Messaging
- [ ] Send text message
- [ ] Receive message in real time
- [ ] Save messages in MongoDB
- [ ] Load message history (last 50)
- [ ] Lazy load older messages on scroll up
- [ ] Optimistic UI on send
- [ ] Message status: sending, sent, delivered, read
- [ ] Left/right bubble alignment
- [ ] Timestamps on messages
- [ ] Date separators between days

### Advanced Message Features
- [ ] Image sharing via Cloudinary
- [ ] Image preview/lightbox on click
- [ ] Emoji picker in input
- [ ] Emoji reactions (👍❤️😂😮😢😡)
- [ ] Message delete for me
- [ ] Message delete for everyone
- [ ] Edit message (with "edited" label)
- [ ] Reply to message (quoted preview)
- [ ] Copy message text
- [ ] Forward message
- [ ] Star / bookmark message
- [ ] Search inside conversation

### Real-Time Features
- [ ] Instant message delivery via Socket.io
- [ ] Typing indicator with auto stop
- [ ] Online / offline presence
- [ ] Last seen timestamp
- [ ] Live conversation list updates
- [ ] Multi-tab connection handling
- [ ] Prevent duplicate messages on reconnect

### Notifications
- [ ] Browser notification when tab inactive
- [ ] Sound notification on new message
- [ ] Sound toggle in settings
- [ ] Unread count in browser tab title

### Scroll Behavior
- [ ] Auto scroll on new message
- [ ] Do not scroll if user reading old messages
- [ ] New message button when scrolled up
- [ ] Infinite scroll to load older messages

### Presence System
- [ ] Online status green dot
- [ ] Offline status with last seen
- [ ] Last seen hide option (showLastSeen toggle)
- [ ] Read receipts toggle (showReadReceipts)

### Settings / Profile Panel
- [ ] View own profile
- [ ] Edit profile name
- [ ] Upload profile picture
- [ ] Change password
- [ ] Dark / light mode toggle
- [ ] Last seen hide toggle
- [ ] Read receipts toggle
- [ ] Sound notification toggle
- [ ] Logout with confirmation

### UI / UX
- [ ] Mobile responsive layout
- [ ] Sidebar toggle on mobile
- [ ] Back button on mobile
- [ ] No horizontal overflow
- [ ] Keyboard safe input on mobile
- [ ] Loading skeletons
- [ ] Error states with retry
- [ ] Empty states on all screens
- [ ] Disabled buttons while loading

### Security
- [ ] Password hashing with bcrypt
- [ ] JWT verification on all protected routes
- [ ] Socket authentication with JWT
- [ ] Input validation on all endpoints
- [ ] Rate limiting (express-rate-limit)
- [ ] CORS configured properly

### Performance
- [ ] MongoDB indexes on frequently queried fields
- [ ] Debounced search
- [ ] Paginated message loading
- [ ] Limit search results to 10

## Packages Available
Backend: express, mongoose, socket.io, jsonwebtoken, 
bcryptjs, dotenv, cors, nodemailer, express-rate-limit,
cloudinary, multer, multer-storage-cloudinary

Frontend: react, react-router-dom, axios, 
socket.io-client, dayjs, emoji-mart

## ENV Variables Available
MONGODB_URI, JWT_SECRET, PORT, FRONTEND_URL,
CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY,
CLOUDINARY_API_SECRET, EMAIL_USER, EMAIL_PASS
```

---

Ye file save karo. Phir Copilot ko sirf itna likho:
```
Read copilot-instructions.md and start implementing 
all unchecked features one by one.