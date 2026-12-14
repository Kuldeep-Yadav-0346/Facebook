// socket/groupSocket.js
import { Server } from "socket.io";
import { DBconnection } from "../db/DbConnection.js";

let groupNamespace;

export const initGroupSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "*",
      methods: ["GET", "POST"],
    },
  });

  groupNamespace = io.of("/groups");

  groupNamespace.use((socket, next) => {
    const userId = req.userId; // Replace with JWT verification in production
    if (!userId) {
      return next(new Error("Authentication required for /groups namespace"));
    }
    socket.userId = userId;
    next();
  });

  groupNamespace.on("connection", (socket) => {
    // Join a specific group room inside the "/groups" namespace
    socket.on("join_group", async ({ groupId }) => {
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
      } finally {
        if (pool.release) pool.release();
      }
    });

    socket.on("leave_group", ({ groupId }) => {
      if (groupId) {
        socket.leave(`group_${groupId}`);
      }
    });

    socket.on("typing", ({ groupId, userName, isTyping }) => {
      if (groupId) {
        socket.to(`group_${groupId}`).emit("user_typing", {
          groupId,
          userId: socket.userId,
          userName,
          isTyping,
        });
      }
    });
  });

  return groupNamespace;
};

// Broadcast specifically to a room inside the "/groups" namespace
export const broadcastToGroup = (groupId, event, payload) => {
  if (!groupNamespace) return;
  groupNamespace.to(`group_${groupId}`).emit(event, payload);
};
