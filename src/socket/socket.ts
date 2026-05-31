import { io, Socket } from "socket.io-client";
import { BASE_URL_SOCKET } from "../components/Auth/Auth";
// import { BASE_URL_SOCKET } from "../components/Auth/Auth

let socket: Socket | null = null;

const DEFAULT_URL = BASE_URL_SOCKET; // your Mac's LAN IP

export const initSocket = (serverUrl = DEFAULT_URL) => {
  if (socket) return socket;

  socket = io(serverUrl, {
    transports: ["polling", "websocket"], // polling first, then websocket
    reconnection: true,
    autoConnect: true,
    reconnectionAttempts: Infinity,
    reconnectionDelayMax: 5000,
  });

  socket.on("connect", () => {
    console.log("✅ [SOCKET] connected:", socket?.id);
  });

  socket.on("disconnect", (reason) => {
    console.log("❌ [SOCKET] disconnected:", reason);
  });

  socket.on("connect_error", (err) => {
    console.log("⚠️ [SOCKET] connect_error:", err?.message || err);
  });

  // Debug: Log all incoming events
  const originalOn = socket.on.bind(socket);
  socket.on = function(event: string, ...args: any[]) {
    const callback = args[0];
    const wrappedCallback = function(...callbackArgs: any[]) {
      console.log('📨 [SOCKET EVENT RECEIVED]', event, '| Data:', JSON.stringify(callbackArgs[0])?.substring(0, 200));
      return callback.apply(this, callbackArgs);
    };
    return originalOn(event, wrappedCallback);
  };

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
