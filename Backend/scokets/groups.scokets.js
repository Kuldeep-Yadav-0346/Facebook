// socket/groupSocket.js
import { Server } from "socket.io";
import * as cookie from "cookie";
import { DBconnection } from "../db/DbConnection.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

let groupNamespace;
const onlineUserSockets = new Map();

export const getOnlineUserIds = () => Array.from(onlineUserSockets.keys());

export const initGroupSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  groupNamespace = io.of("/groups");

  groupNamespace.use((socket, next) => {
    const rawCookies = socket.request.headers.cookie || "";
    socket.request.cookies = cookie.parseCookie(rawCookies);

    const res = {
      status: () => res,
      json: (body) => next(new Error(body?.error || "Unauthorized")),
      cookie: () => res,
      clearCookie: () => res,
    };

    authMiddleware(socket.request, res, (err) => {
      if (err) return next(err);

      if (!socket.request.user?.id) {
        return next(new Error("Authentication required for /groups namespace"));
      }

      socket.user = socket.request.user;
      socket.userId = socket.request.user.id;
      next();
    });
  });

  groupNamespace.on("connection", (socket) => {
    const userId = socket.userId;
    if (userId) {
      let sockets = onlineUserSockets.get(userId);
      const wasOffline = !sockets || sockets.size === 0;
      if (!sockets) {
        sockets = new Set();
        onlineUserSockets.set(userId, sockets);
      }
      sockets.add(socket.id);

      socket.emit("online_users", { userIds: getOnlineUserIds() });

      if (wasOffline) {
        groupNamespace.emit("user_presence", { userId, isOnline: true });
      }
    }

    socket.on("get_online_users", () => {
      socket.emit("online_users", { userIds: getOnlineUserIds() });
    });

    socket.on("join_group", async ({ groupId } = {}) => {
      if (!groupId) return;

      const pool = await DBconnection();
      try {
        const [rows] = await pool.query(
          "SELECT role FROM `group_members` WHERE group_id = ? AND user_id = ?",
          [groupId, socket.userId]
        );

        if (rows.length > 0) {
          const roomName = `group_${groupId}`;
          socket.join(roomName);
          socket.emit("joined_group", { groupId, room: roomName });
        } else {
          socket.emit("socket_error", { message: "Not authorized to join this group." });
        }
      } catch (err) {
        console.error("Namespace join_group error:", err);
        socket.emit("socket_error", { message: "Internal server error." });
      }
    });

    socket.on("leave_group", ({ groupId } = {}) => {
      if (groupId) {
        socket.leave(`group_${groupId}`);
      }
    });

    socket.on("typing", ({ groupId, isTyping } = {}) => {
      if (!groupId) return;
      const roomName = `group_${groupId}`;

      if (socket.rooms.has(roomName)) {
        socket.to(roomName).emit("user_typing", {
          groupId,
          userId: socket.userId,
          userName: socket.user.name || socket.user.username,
          isTyping,
        });
      }
    });

    socket.on("disconnect", () => {
      if (!userId) return;
      const sockets = onlineUserSockets.get(userId);
      if (!sockets) return;

      sockets.delete(socket.id);
      if (sockets.size === 0) {
        onlineUserSockets.delete(userId);
        groupNamespace.emit("user_presence", { userId, isOnline: false });
      }
    });
  });

  return groupNamespace;
};

export const broadcastToGroup = (groupId, event, payload) => {
  if (!groupNamespace) return;
  groupNamespace.to(`group_${groupId}`).emit(event, payload);
};
