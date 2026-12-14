import cookieParser from "cookie-parser";
import cors from "cors";
import http from 'node:http'
import { config } from "dotenv";
import express from "express";
import helmet from "helmet";
import multer from "multer";
import path from "node:path";
import { authMiddleware } from "./middleware/auth.middleware.js";
import CommentRoutes from "./routes/comments.routes.js";
import FriendsRouter from "./routes/friends.routes.js";
// import GroupRouter from "./routes/group.routes.js";
// import gropmessage_Router from "./routes/groupMessage.routes.js";
import LikesRouter from "./routes/likes.routes.js";
import PostRoutes from "./routes/post.routes.js";
import UserRoutes from "./routes/user.routes.js";
import { initGroupSocket } from "./scokets/groups.scokets.js";

config();
const PORT = process.env.PORT || 3000;

const app = express();
const _server = http.createServer(app)
initGroupSocket()
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  })
);
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use("/v1/user", UserRoutes);

app.use("/v1", authMiddleware);

app.use("/v1", PostRoutes);
app.use("/v1", CommentRoutes);
app.use("/v1", FriendsRouter);
app.use("/v1", LikesRouter);
// app.use("/v1/groups", GroupRouter);
// app.use("/v1/group-messages", gropmessage_Router);

app.use((err, req, res, next) => {
  if (
    err instanceof multer.MulterError ||
    err.message === "Unsupported file type."
  ) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next(err);
});


app.listen(PORT, () => {
  console.log(`your application is running at ${PORT}`);
});
