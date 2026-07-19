import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

interface SocketState {
  socket: Socket | null;
  isConnected: boolean;
  connectionError: string | null;
  connect: (token: string, workspaceId: string) => void;
  disconnect: () => void;
  joinConversation: (conversationId: string) => void;
  leaveConversation: (conversationId: string) => void;
  sendTyping: (conversationId: string, isTyping: boolean) => void;
  onMessage: (callback: (message: any) => void) => () => void;
  onConversationUpdate: (callback: (data: any) => void) => () => void;
  onTyping: (callback: (data: any) => void) => () => void;
  onSessionStatus: (callback: (data: any) => void) => () => void;
}

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  isConnected: false,
  connectionError: null,
  
  connect: (token: string, workspaceId: string) => {
    const { socket } = get();
    if (socket?.connected) return;
    
    const newSocket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    
    newSocket.on('connect', () => {
      set({ isConnected: true, connectionError: null });
      newSocket.emit('join:workspace', workspaceId);
    });
    
    newSocket.on('disconnect', (reason) => {
      set({ isConnected: false });
      console.log('Socket disconnected:', reason);
    });
    
    newSocket.on('connect_error', (error) => {
      set({ connectionError: error.message });
    });
    
    set({ socket: newSocket });
  },
  
  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null, isConnected: false });
    }
  },
  
  joinConversation: (conversationId: string) => {
    const { socket } = get();
    if (socket?.connected) {
      socket.emit('join:conversation', conversationId);
    }
  },
  
  leaveConversation: (conversationId: string) => {
    const { socket } = get();
    if (socket?.connected) {
      socket.emit('leave:conversation', conversationId);
    }
  },
  
  sendTyping: (conversationId: string, isTyping: boolean) => {
    const { socket } = get();
    if (socket?.connected) {
      socket.emit(isTyping ? 'typing:start' : 'typing:stop', { conversationId });
    }
  },
  
  onMessage: (callback) => {
    const { socket } = get();
    socket?.on('message:new', callback);
    return () => socket?.off('message:new', callback);
  },
  
  onConversationUpdate: (callback) => {
    const { socket } = get();
    socket?.on('conversation:update', callback);
    return () => socket?.off('conversation:update', callback);
  },
  
  onTyping: (callback) => {
    const { socket } = get();
    socket?.on('typing:start', callback);
    socket?.on('typing:stop', callback);
    return () => {
      socket?.off('typing:start', callback);
      socket?.off('typing:stop', callback);
    };
  },
  
  onSessionStatus: (callback) => {
    const { socket } = get();
    socket?.on('session:status', callback);
    return () => socket?.off('session:status', callback);
  },
}));