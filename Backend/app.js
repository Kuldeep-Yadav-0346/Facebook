import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "dotenv";
import express from "express";
import helmet from "helmet";
import multer from "multer";
import http from "node:http";
import path from "node:path";
import { authMiddleware } from "./middleware/auth.middleware.js";
import CommentRoutes from "./routes/comments.routes.js";
import FriendsRouter from "./routes/friends.routes.js";
import Gropmessage_Router from "./routes/group_message.routes.js";
import GroupRouter from "./routes/groups.routes.js";
import LikesRouter from "./routes/likes.routes.js";
import PostRoutes from "./routes/post.routes.js";
import SparkRouter from "./routes/spark.routes.js";
import UserRoutes from "./routes/user.routes.js";
import { initGroupSocket } from "./scokets/groups.scokets.js";
import { setupSwagger } from "./swagger_ui/swagger.js";

config();
const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);

initGroupSocket(server);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  })
);
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

setupSwagger(app);

app.use("/v1/user", UserRoutes);

app.use("/v1", authMiddleware);

app.use("/v1", PostRoutes);
app.use("/v1", CommentRoutes);
app.use("/v1", FriendsRouter);
app.use("/v1", LikesRouter);
app.use("/v1/groups", GroupRouter);
app.use("/v1/group-messages", Gropmessage_Router);
app.use("/v1/sparks", SparkRouter);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File exceeds the maximum allowed upload size limit."
        : err.message;
    return res.status(400).json({ success: false, message });
  }
  if (err?.message === "Unsupported file type.") {
    return res.status(400).json({ success: false, message: err.message });
  }
  next(err);
});

server.listen(PORT, () => {
  console.log(`your application is running at ${PORT}`);
});
