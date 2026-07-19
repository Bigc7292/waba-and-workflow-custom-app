import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

export interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  avatarUrl?: string;
  tags: string[];
  lifecycleStage: string;
  isOptedIn: boolean;
  lastMessageAt?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  contactId: string;
  direction: 'INCOMING' | 'OUTGOING';
  type: string;
  content: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaFilename?: string;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  externalId?: string;
  senderId?: string;
  quotedMessageId?: string;
  metadata: Record<string, any>;
  createdAt: string;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
}

export interface Conversation {
  id: string;
  contact: Contact;
  contactId: string;
  status: 'OPEN' | 'PENDING' | 'CLOSED' | 'SNOOZED';
  assignedToId?: string;
  assignedToName?: string;
  lastMessageAt?: string;
  lastMessage?: Message;
  unreadCount: number;
  tags: string[];
  priority: number;
  snoozedUntil?: string;
}

interface ConversationState {
  conversations: Map<string, Conversation>;
  selectedConversationId: string | null;
  messages: Map<string, Message[]>;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  filterStatus: string;
  filterTags: string[];
  filterAssigned: string;
  
  setConversations: (conversations: Conversation[]) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (id: string, data: Partial<Conversation>) => void;
  removeConversation: (id: string) => void;
  selectConversation: (id: string | null) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, data: Partial<Message>) => void;
  markMessagesRead: (conversationId: string, messageIds: string[]) => void;
  setSearchQuery: (query: string) => void;
  setFilterStatus: (status: string) => void;
  setFilterTags: (tags: string[]) => void;
  setFilterAssigned: (assigned: string) => void;
  incrementUnread: (conversationId: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  getFilteredConversations: () => Conversation[];
  getConversationMessages: (conversationId: string) => Message[];
}

export const useConversationStore = create<ConversationState>()(
  subscribeWithSelector((set, get) => ({
    conversations: new Map(),
    selectedConversationId: null,
    messages: new Map(),
    isLoading: false,
    error: null,
    searchQuery: '',
    filterStatus: '',
    filterTags: [],
    filterAssigned: '',
    
    setConversations: (conversations) => set({
      conversations: new Map(conversations.map(c => [c.id, c])),
    }),
    
    addConversation: (conversation) => set((state) => {
      const newMap = new Map(state.conversations);
      newMap.set(conversation.id, conversation);
      return { conversations: newMap };
    }),
    
    updateConversation: (id, data) => set((state) => {
      const conversation = state.conversations.get(id);
      if (!conversation) return state;
      const newMap = new Map(state.conversations);
      newMap.set(id, { ...conversation, ...data });
      return { conversations: newMap };
    }),
    
    removeConversation: (id) => set((state) => {
      const newMap = new Map(state.conversations);
      newMap.delete(id);
      return { conversations: newMap };
    }),
    
    selectConversation: (id) => set({ selectedConversationId: id }),
    
    setMessages: (conversationId, messages) => set((state) => {
      const newMap = new Map(state.messages);
      newMap.set(conversationId, messages);
      return { messages: newMap };
    }),
    
    addMessage: (message) => set((state) => {
      const newMap = new Map(state.messages);
      const existing = newMap.get(message.conversationId) || [];
      newMap.set(message.conversationId, [...existing, message]);
      return { messages: newMap };
    }),
    
    updateMessage: (id, data) => set((state) => {
      const newMap = new Map(state.messages);
      newMap.forEach((messages, conversationId) => {
        const index = messages.findIndex(m => m.id === id);
        if (index !== -1) {
          const newMessages = [...messages];
          newMessages[index] = { ...newMessages[index], ...data };
          newMap.set(conversationId, newMessages);
        }
      });
      return { messages: newMap };
    }),
    
    markMessagesRead: (conversationId, messageIds) => set((state) => {
      const newMap = new Map(state.messages);
      const messages = newMap.get(conversationId) || [];
      const newMessages = messages.map(m => 
        messageIds.includes(m.id) ? { ...m, status: 'READ' as const, readAt: new Date().toISOString() } : m
      );
      newMap.set(conversationId, newMessages);
      
      const conv = state.conversations.get(conversationId);
      if (conv) {
        const convMap = new Map(state.conversations);
        convMap.set(conversationId, { ...conv, unreadCount: Math.max(0, conv.unreadCount - messageIds.length) });
        return { messages: newMap, conversations: convMap };
      }
      return { messages: newMap };
    }),
    
    setSearchQuery: (query) => set({ searchQuery: query }),
    setFilterStatus: (status) => set({ filterStatus: status }),
    setFilterTags: (tags) => set({ filterTags: tags }),
    setFilterAssigned: (assigned) => set({ filterAssigned: assigned }),
    
    incrementUnread: (conversationId) => set((state) => {
      const conv = state.conversations.get(conversationId);
      if (!conv) return state;
      const newMap = new Map(state.conversations);
      newMap.set(conversationId, { ...conv, unreadCount: conv.unreadCount + 1 });
      return { conversations: newMap };
    }),
    
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    
    getFilteredConversations: () => {
      const { conversations, searchQuery, filterStatus, filterTags, filterAssigned } = get();
      let result = Array.from(conversations.values());
      
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        result = result.filter(c => 
          c.contact.name.toLowerCase().includes(q) ||
          c.contact.phoneNumber.includes(q) ||
          c.lastMessage?.content.toLowerCase().includes(q)
        );
      }
      
      if (filterStatus) {
        result = result.filter(c => c.status === filterStatus);
      }
      
      if (filterTags.length > 0) {
        result = result.filter(c => filterTags.some(t => c.tags.includes(t)));
      }
      
      if (filterAssigned) {
        if (filterAssigned === 'me') {
          result = result.filter(c => c.assignedToId === 'current-user');
        } else if (filterAssigned === 'unassigned') {
          result = result.filter(c => !c.assignedToId);
        }
      }
      
      return result.sort((a, b) => 
        new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
      );
    },
    
    getConversationMessages: (conversationId) => {
      return get().messages.get(conversationId) || [];
    },
  }))
);