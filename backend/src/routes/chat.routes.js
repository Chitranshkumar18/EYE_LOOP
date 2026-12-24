import { Router } from "express";
import {
  createOrGetChat,
  getMyChats,
  getChatById,
} from "../controllers/chat.controllers.js";
import {
  sendMessage,
  getMessages,
  markMessagesAsRead,
  deleteMessage,
} from "../controllers/message.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// All chat routes require authentication
router.use(verifyJWT);

router.post("/", createOrGetChat);
router.get("/", getMyChats);
router.get("/:id", getChatById);

router.post("/:chatId/messages", sendMessage);
router.get("/:chatId/messages", getMessages);
router.patch("/:chatId/read", markMessagesAsRead);
router.delete("/messages/:messageId", deleteMessage);

export default router;
