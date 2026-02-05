/**
 * WTL ERP System - Main Server Entry Point
 * Webel Technology Limited
 */

require("dotenv").config();

const express = require("express");
const session = require("express-session");
const RedisStore = require("connect-redis").default;
const passport = require("passport");
const flash = require("connect-flash");
const morgan = require("morgan");
const path = require("path");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const compression = require("compression");
const methodOverride = require("method-override");
const expressLayouts = require("express-ejs-layouts");
const { createServer } = require("http");
const { Server } = require("socket.io");

// Import configurations
const { sequelize, testConnection } = require("./config/database");
const redisClient = require("./config/redis");
const logger = require("./config/logger");

// Import passport configuration
require("./config/passport");

// Initialize Express app
const app = express();
const server = createServer(app);
const io = new Server(server);

// Trust proxy for secure cookies behind reverse proxy
app.set("trust proxy", 1);

// View engine setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);
app.set("layout", "layouts/main");
app.set("layout extractScripts", true);
app.set("layout extractStyles", true);

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
          "https://fonts.googleapis.com",
        ],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
          "https://code.jquery.com",
        ],
        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
          "https://cdnjs.cloudflare.com",
        ],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "ws:", "wss:"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

// Compression middleware
app.use(compression());

// Logging middleware
app.use(
  morgan("combined", {
    stream: { write: (message) => logger.info(message.trim()) },
  }),
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(methodOverride("_method"));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Session configuration with Redis
const sessionMiddleware = session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET || "fallback-secret-key",
  resave: false,
  saveUninitialized: false,
  name: "wtl.erp.sid",
  cookie: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: parseInt(process.env.SESSION_MAX_AGE) || 24 * 60 * 60 * 1000, // 24 hours
  },
});

app.use(sessionMiddleware);

// CSRF Protection
const csrf = require('csurf');
const csrfProtection = csrf({ cookie: true });
app.use(csrfProtection);

// CSRF Error Handler
app.use((err, req, res, next) => {
    if (err.code !== 'EBADCSRFTOKEN') return next(err);
    if (req.xhr || req.headers.accept.includes('application/json')) {
        return res.status(403).json({ success: false, message: 'Invalid CSRF Token' });
    }
    req.flash('error', 'Session expired or invalid CSRF token. Please try again.');
    res.redirect('back');
});

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Flash messages
app.use(flash());

// Global variables middleware
app.use((req, res, next) => {
  // User data
  res.locals.user = req.user || null;
  res.locals.isAuthenticated = req.isAuthenticated();

  // Flash messages
  res.locals.success_msg = req.flash("success");
  res.locals.error_msg = req.flash("error");
  res.locals.warning_msg = req.flash("warning");
  res.locals.info_msg = req.flash("info");

  // App configuration
  res.locals.appName = process.env.APP_NAME || "WTL ERP System";
  res.locals.currentYear = new Date().getFullYear();
  res.locals.currentPath = req.path;
  res.locals.csrfToken = req.csrfToken();

    // Fetch Notifications for authenticated user
    if (req.user) {
        const { Notification, Timesheet, Employee } = require('./models');
        
        Promise.all([
            Notification.findAll({
                where: { userId: req.user.id, isRead: false },
                order: [['createdAt', 'DESC']],
                limit: 5
            }),
            Notification.count({ where: { userId: req.user.id, isRead: false } }),
            Employee.findOne({ where: { userId: req.user.id } })
        ]).then(async ([notifications, count, employee]) => {
            res.locals.notifications = notifications;
            res.locals.unreadNotificationCount = count;
            
            // Check attendance status
            if (employee) {
                res.locals.hasEmployeeRecord = true;
                const today = new Date().toISOString().split('T')[0];
                const attendance = await Timesheet.findOne({ 
                    where: { employeeId: employee.id, date: today } 
                });
                res.locals.todayAttendance = attendance;
            } else {
                res.locals.hasEmployeeRecord = false;
                res.locals.todayAttendance = null;
            }
            
            next();
        }).catch(err => {
            console.error('Error fetching global data:', err);
            res.locals.notifications = [];
            res.locals.unreadNotificationCount = 0;
            res.locals.todayAttendance = null;
            next();
        });
    } else {
        res.locals.notifications = [];
        res.locals.unreadNotificationCount = 0;
        next();
    }
});

// Share socket.io instance with request
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use("/", require("./routes/index"));
app.use("/auth", require("./routes/auth"));
app.use("/dashboard", require("./routes/dashboard"));
app.use("/finance", require("./routes/finance"));
app.use("/inventory", require("./routes/inventory"));
app.use("/sales", require("./routes/sales"));
app.use("/hr", require("./routes/hr"));
app.use("/projects", require("./routes/projects"));
app.use("/reports", require("./routes/reports"));
app.use("/settings", require("./routes/settings"));
app.use("/profile", require("./routes/profile"));
app.use("/notifications", require("./routes/notifications"));
app.use("/api", require("./routes/api"));
app.use("/api/ai", require("./routes/ai"));

// 404 handler
app.use((req, res, next) => {
  res.status(404).render("errors/404", {
    title: "Page Not Found",
    layout: "layouts/error",
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error("Application Error:", err);

  const statusCode = err.status || 500;
  const message =
    process.env.NODE_ENV === "production"
      ? "Something went wrong"
      : err.message;

  res.status(statusCode).render("errors/500", {
    title: "Error",
    message: message,
    error: process.env.NODE_ENV === "development" ? err : {},
    layout: "layouts/error",
  });
});

// Socket.io connection handling
io.use((socket, next) => {
  sessionMiddleware(socket.request, {}, next);
});

io.on("connection", (socket) => {
  const session = socket.request.session;

  if (session && session.passport && session.passport.user) {
    const userId = session.passport.user;
    socket.join(`user:${userId}`);
    logger.info(`User ${userId} connected via Socket.io`);

    socket.on("disconnect", () => {
      logger.info(`User ${userId} disconnected from Socket.io`);
    });
  }

  // Listen for real-time events
  socket.on("notification:read", (notificationId) => {
    // Handle notification read event
  });
});

// Initialize database and start server
const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Test database connection
    await testConnection();

    // Sync database models (development only)
    // Note: Run 'npm run db:sync' manually to sync models
    // Auto-sync disabled to prevent alter issues on existing tables
    // if (process.env.NODE_ENV === "development") {
    //   await sequelize.sync({ alter: true });
    //   logger.info("Database models synchronized");
    // }

    // Start HTTP server
    server.listen(PORT, () => {
      logger.info(`=================================`);
      logger.info(`🚀 WTL ERP System Started`);
      logger.info(`📍 Environment: ${process.env.NODE_ENV}`);
      logger.info(`🌐 URL: http://localhost:${PORT}`);
      logger.info(`=================================`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM received. Shutting down gracefully...");
  server.close(() => {
    logger.info("HTTP server closed");
    sequelize.close().then(() => {
      logger.info("Database connection closed");
      process.exit(0);
    });
  });
});

startServer();

module.exports = { app, io };
