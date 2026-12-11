import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { config } from "dotenv";
import UserRoutes from "./routes/user.routes.js";
import PostRoutes from "./routes/post.routes.js";
import CommentRoutes from "./routes/comments.routes.js";
import FriendsRouter from "./routes/friends.routes.js";
import LikesRouter from "./routes/likes.routes.js";
import { authMiddleware } from "./middleware/auth.middleware.js";

config();
const PORT = process.env.PORT || 3000;

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  })
);
app.use(express.json());
app.use(cookieParser());

app.use("/v1/user", UserRoutes);

app.use("/v1", authMiddleware);

app.use("/v1", PostRoutes);
app.use("/v1", CommentRoutes);
app.use("/v1", FriendsRouter);
app.use("/v1", LikesRouter);

app.listen(PORT, () => {
  console.log(`your application is running at ${PORT}`);
});
