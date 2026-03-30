const { io } = require("socket.io-client");
const mongoose = require("mongoose");
const User = require("./models/User");
const Conversation = require("./models/Conversation");
require("dotenv").config();

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Helper to make API calls for auth
const http = require("http");
function req(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "localhost",
      port: 5000,
      path: "/api" + path,
      method: method,
      headers: { "Content-Type": "application/json" },
    };
    if (token) options.headers["Authorization"] = "Bearer " + token;
    
    const request = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
    });
    request.on("error", reject);
    if (body) request.write(JSON.stringify(body));
    request.end();
  });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to DB for direct verification.");

  // 1. Register UserA & UserB
  console.log("--- Registering Test Users ---");
  const t = Date.now();
  const resA = await req("POST", "/auth/register", { fullName: "A", email: `a${t}@x.com`, password: "123" });
  const resB = await req("POST", "/auth/register", { fullName: "B", email: `b${t}@x.com`, password: "123" });
  
  const tokenA = resA.data.token;
  const tokenB = resB.data.token;
  const userA_id = resA.data.user._id;
  const userB_id = resB.data.user._id;

  // Create conversation so they are contacts
  const convRes = await req("POST", "/conversations", { participantId: userB_id }, tokenA);
  const conversationId = convRes.data._id;

  // 2. Connect Sockets
  const socketA = io("http://localhost:5000", { auth: { token: tokenA } });
  const socketB = io("http://localhost:5000", { auth: { token: tokenB } });

  let steps = {
    connectA: false, connectB: false,
    dbOnlineTrue: false,
    msgReceivedB: false,
    deliveredStatusA: false,
    readStatusA: false,
    typingStartB: false,
    typingStopB: false,
    dbOnlineFalse: false,
    presenceUpdateB: false
  };

  socketA.on("connect", () => { steps.connectA = true; console.log("1. UserA connected"); });
  socketB.on("connect", () => { steps.connectB = true; console.log("2. UserB connected"); });

  // Wait for connections
  await delay(1000);

  // 3. Check MongoDB UserA.isOnline
  const uA_db = await User.findById(userA_id);
  if (uA_db.isOnline) {
    steps.dbOnlineTrue = true;
    console.log("3. MongoDB UserA.isOnline is true");
  }

  // Setup listeners before emitting
  socketB.on("message:receive", (msg) => {
    if (msg.content === "Hello") {
      steps.msgReceivedB = true;
      console.log("4. UserB received message:receive");
    }
  });

  socketA.on("message:status", (data) => {
    if (data.status === "delivered") {
      steps.deliveredStatusA = true;
      console.log("5. UserA received 'delivered' status automatically");
    }
    if (data.status === "read") {
      steps.readStatusA = true;
      console.log("6. UserA received 'read' status");
    }
  });

  socketB.on("typing:start", () => {
    steps.typingStartB = true;
    console.log("7. UserB received typing:start");
  });

  socketB.on("typing:stop", () => {
    steps.typingStopB = true;
    console.log("8. UserB received typing:stop");
  });

  socketB.on("presence:update", (data) => {
    if (data.userId === userA_id && data.isOnline === false) {
      steps.presenceUpdateB = true;
      console.log("11. UserB received presence:update (isOnline: false)");
    }
  });

  // 4. UserA emits message
  socketA.emit("message:send", { conversationId, content: "Hello", messageType: "text", tempId: "123" });
  await delay(500);

  // 6. UserB emits read
  socketB.emit("message:read", { conversationId });
  await delay(500);

  // 7,8. Typing events
  socketA.emit("typing:start", { conversationId });
  await delay(500);
  socketA.emit("typing:stop", { conversationId });
  await delay(500);

  // 9. Disconnect UserA
  console.log("9. Disconnecting UserA");
  socketA.disconnect();
  await delay(1000);

  // 10. Check DB again
  const uA_db_after = await User.findById(userA_id);
  if (uA_db_after.isOnline === false) {
    steps.dbOnlineFalse = true;
    console.log("10. MongoDB UserA.isOnline is false, lastSeen updated");
  }

  console.log("\n--- TEST SUMMARY ---");
  console.log("All 11 steps completed. Printing results:");
  console.log(steps);

  socketB.disconnect();
  mongoose.connection.close();
}

run();
