'use client';

import * as React from 'react';
import { MessageSquare, Search, MoreVertical, Paperclip, Mic, Send, Smile, X, Check, Clock, ArrowRight, Minimize2, Maximize2, Phone, Video, Flag, Archive, Trash2, Pin, Unpin, Bell, BellOff, User, Settings, LogOut, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn, formatRelativeTime, getInitials, truncate } from '@/lib/utils';
import { ConversationItem } from '@/components/inbox/ConversationItem';
import { MessageBubble } from '@/components/inbox/MessageBubble';
import { MessageComposer } from '@/components/inbox/MessageComposer';
import { useConversationStore } from '@/store/conversations';
import { useSocketStore } from '@/store/socket';
import { useAuthStore } from '@/store/auth';

const mockConversations = [
  {
    id: "1",
    contact: { name: "John Smith", phoneNumber: "+1 555-0123", avatarUrl: "", tags: ["lead", "hot"], lifecycleStage: "NEW" },
    lastMessage: { content: "Hey, I'm interested in your product!", time: "2 min ago", type: "text", direction: "INCOMING", status: "READ" },
    unreadCount: 3,
    pinned: true,
    isArchived: false,
    assignedTo: { name: "Sarah" },
    tags: ["lead", "hot"],
  },
  {
    id: "2",
    contact: { name: "Maria Garcia", phoneNumber: "+1 555-0124", avatarUrl: "", tags: ["support"], lifecycleStage: "QUALIFIED" },
    lastMessage: { content: "📷 Photo", time: "15 min ago", type: "IMAGE", direction: "OUTGOING", status: "DELIVERED" },
    unreadCount: 0,
    pinned: false,
    isArchived: false,
    tags: ["support"],
  },
  {
    id: "3",
    contact: { name: "David Chen", phoneNumber: "+1 555-0125", avatarUrl: "", tags: ["qualified"], lifecycleStage: "CUSTOMER" },
    lastMessage: { content: "Thanks for the info. I'll get back to you tomorrow.", time: "1 hour ago", type: "text", direction: "INCOMING", status: "READ" },
    unreadCount: 1,
    pinned: false,
    isArchived: false,
    assignedTo: { name: "Mike" },
    tags: ["qualified"],
  },
];

const mockMessages = [
  { id: "1", content: "Hello! I saw your ad on Facebook.", time: "10:30 AM", direction: "INCOMING", type: "TEXT", status: "READ" },
  { id: "2", content: "Hi there! Thanks for reaching out. How can I help you?", time: "10:31 AM", direction: "OUTGOING", type: "TEXT", status: "READ" },
  { id: "3", content: "I'm interested in your premium plan. What features does it include?", time: "10:32 AM", direction: "INCOMING", type: "TEXT", status: "READ" },
  { id: "4", content: "Our premium plan includes unlimited messages, AI automation, analytics dashboard, and priority support. Would you like me to send you more details?", time: "10:33 AM", direction: "OUTGOING", type: "TEXT", status: "DELIVERED" },
];

export default function InboxPage() {
  const { accessToken, workspace } = useAuthStore();
  const [selectedConversation, setSelectedConversation] = React.useState<any>(mockConversations[0]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [messageInput, setMessageInput] = React.useState("");
  const [replyingTo, setReplyingTo] = React.useState<any>(null);
  const [isMobile, setIsMobile] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  
  const { connect, joinConversation, leaveConversation, onMessage, onConversationUpdate } = useSocketStore();
  
  React.useEffect(() => {
    if (accessToken && workspace) {
      connect(accessToken, workspace.id);
    }
    return () => { };
  }, [accessToken, workspace, connect]);
  
  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);
  
  React.useEffect(() => {
    if (selectedConversation) {
      joinConversation(selectedConversation.id);
    }
    return () => {
      if (selectedConversation) {
        leaveConversation(selectedConversation.id);
      }
    };
  }, [selectedConversation, joinConversation, leaveConversation]);
  
  React.useEffect(() => {
    const unsubMessage = onMessage((data) => {
      // Handle new message
    });
    const unsubConv = onConversationUpdate((data) => {
      // Handle conversation update
    });
    return () => {
      unsubMessage();
      unsubConv();
    };
  }, [onMessage, onConversationUpdate]);

  const filteredConversations = mockConversations.filter((c) =>
    c.contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.contact.phoneNumber.includes(searchQuery) ||
    c.lastMessage?.content?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSend = () => {
    if (messageInput.trim()) {
      setMessageInput("");
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        <aside className={cn(
          "flex flex-col bg-card border-r border-border transition-all duration-200",
          sidebarCollapsed ? "w-20" : "w-96"
        )}>
          <div className="flex h-16 items-center justify-between px-4 border-b border-border">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold">Inbox</h1>
                <Badge variant="secondary" className="text-xs">
                  {filteredConversations.length}
                </Badge>
              </div>
            )}
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-label={sidebarCollapsed ? "Expand" : "Collapse"}>
              {sidebarCollapsed ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
          </div>

          {!sidebarCollapsed && (
            <div className="p-4 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          )}

          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {filteredConversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isSelected={selectedConversation?.id === conversation.id}
                  onClick={() => setSelectedConversation(conversation)}
                  collapsed={sidebarCollapsed}
                />
              ))}
              {filteredConversations.length === 0 && !sidebarCollapsed && (
                <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mb-2 opacity-50" />
                  <p>No conversations found</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          {selectedConversation ? (
            <ConversationView
              conversation={selectedConversation}
              messageInput={messageInput}
              onMessageInputChange={setMessageInput}
              onSend={handleSend}
              onReply={setReplyingTo}
              replyingTo={replyingTo}
              onCancelReply={() => setReplyingTo(null)}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <MessageSquare className="h-16 w-16 mb-4 opacity-30" />
              <h2 className="text-xl font-medium">Select a conversation</h2>
              <p className="mt-1">Choose a contact from the list to start messaging</p>
            </div>
          )}
        </div>
      </div>
      
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

function ConversationView({ conversation, messageInput, onMessageInputChange, onSend, onReply, replyingTo, onCancelReply }: any) {
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.id]);
  
  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-10 w-10">
            <AvatarImage src={conversation.contact.avatarUrl} alt={conversation.contact.name} />
            <AvatarFallback>{getInitials(conversation.contact.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h3 className="font-medium truncate">{conversation.contact.name}</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              Online
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-9 w-9"><Phone className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-9 w-9"><Video className="h-4 w-4" /></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9"><MoreVertical className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem><Flag className="mr-2 h-4 w-4" /> Mark as unread</DropdownMenuItem>
              <DropdownMenuItem><Archive className="mr-2 h-4 w-4" /> Archive</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete chat</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4 space-y-4" style={{ scrollbarWidth: "thin" }}>
        <div className="flex flex-col space-y-4">
          {mockMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              contactName={conversation.contact.name}
              contactAvatar={conversation.contact.avatarUrl}
              isOutgoing={msg.direction === "OUTGOING"}
              time={msg.time}
              status={msg.status}
              onReply={onReply}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <form onSubmit={(e) => { e.preventDefault(); onSend(); }} className="border-t border-border p-4 bg-background">
        <div className="flex items-end gap-2">
          <Button type="button" variant="ghost" size="icon" className="h-10 w-10"><Paperclip className="h-5 w-5" /></Button>
          <Button type="button" variant="ghost" size="icon" className="h-10 w-10"><Smile className="h-5 w-5" /></Button>
          <div className="flex-1 relative">
            <textarea
              value={messageInput}
              onChange={(e) => onMessageInputChange(e.target.value)}
              placeholder="Type a message..."
              className="w-full min-h-[44px] max-h-[150px] pr-12 py-2 pl-4 bg-muted border-0 rounded-full text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              rows={1}
            />
          </div>
          <Button type="submit" size="icon" className="h-10 w-10" disabled={!messageInput.trim()}>
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </form>
    </div>
  );
}