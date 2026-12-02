require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const cron = require("node-cron");
const connectDB = require("./config/db");

// Connect Database
connectDB();

const app = express();
const server = http.createServer(app);

// Socket.io Setup for Real-Time Grocery List & Live Updates
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

app.set("io", io);

io.on("connection", (socket) => {
  // Join specific flat room for live updates
  socket.on("joinFlatRoom", (flatId) => {
    if (flatId) {
      socket.join(flatId);
    }
  });

  socket.on("disconnect", () => {});
});

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/flats", require("./routes/flatRoutes"));
app.use("/api/expenses", require("./routes/expenseRoutes"));
app.use("/api/tracker", require("./routes/trackerRoutes"));

app.get("/", (req, res) => {
  res.json({ status: "RoomSync API is running smoothly" });
});

// Automated Monthly Rent Reminder Cron Job (Runs on 1st of every month at 9:00 AM)
cron.schedule("0 9 1 * *", () => {
  console.log("[CRON] Monthly Rent & Cook Salary Calculation Triggered");
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));