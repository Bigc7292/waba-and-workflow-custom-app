'use client';

import * as React from 'react';
import { cn, formatRelativeTime, getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, Phone, Video, MoreVertical, Flag, Archive, Trash2, Check, Clock, ArrowRight, ChevronDown, X } from 'lucide-react';
import { MessageBubble } from './MessageBubble';
import { MessageComposer } from './MessageComposer';
import { Conversation, Message } from '@/store/conversations';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ConversationViewProps {
  conversation: Conversation;
  messages: Message[];
  onSend: (content: string) => void;
  onReply?: (messageId: string) => void;
  onReact?: (messageId: string, emoji: string) => void;
  onTyping?: (isTyping: boolean) => void;
  isLoading?: boolean;
  isTyping?: boolean;
  typingUser?: string;
}

export function ConversationView({ 
  conversation, 
  messages, 
  onSend,
  onReply,
  onReact,
  onTyping,
  isLoading,
  isTyping,
  typingUser,
}: ConversationViewProps) {
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const [messageInput, setMessageInput] = React.useState('');
  const [replyingTo, setReplyingTo] = React.useState<Message | null>(null);
  
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const handleSend = () => {
    if (messageInput.trim()) {
      onSend(messageInput);
      setMessageInput('');
      setReplyingTo(null);
    }
  };
  
  const handleTyping = (value: string) => {
    setMessageInput(value);
    onTyping?.(value.length > 0);
  };
  
  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'READ': return <Check className="h-3 w-3 text-primary" />;
      case 'DELIVERED': return <Check className="h-3 w-3 text-muted-foreground" />;
      case 'SENT': return <Check className="h-3 w-3 text-muted-foreground" />;
      default: return <Clock className="h-3 w-3 text-muted-foreground" />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-10 w-10">
            <AvatarImage src={conversation.contact.avatarUrl} alt={conversation.contact.name} />
            <AvatarFallback>{getInitials(conversation.contact.name || '')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h3 className="font-medium truncate">{conversation.contact.name || conversation.contact.phoneNumber}</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {conversation.contact.lifecycleStage === 'NEW' && (
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              )}
              {conversation.contact.lifecycleStage === 'QUALIFIED' && (
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              )}
              {isTyping && typingUser ? (
                <span>{typingUser} is typing...</span>
              ) : conversation.contact.lifecycleStage === 'NEW' ? (
                <span>New lead</span>
              ) : conversation.contact.lifecycleStage === 'QUALIFIED' ? (
                <span>Qualified lead</span>
              ) : (
                <span>Active</span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-9 w-9" title="Voice call">
            <Phone className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9" title="Video call">
            <Video className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Flag className="mr-2 h-4 w-4" />
                Mark as unread
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Archive className="mr-2 h-4 w-4" />
                Archive
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete chat
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {replyingTo && (
        <div className="bg-muted/50 border-b border-border p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <X className="h-4 w-4 text-muted-foreground" onClick={() => setReplyingTo(null)} />
              <p className="text-sm font-medium">Replying to</p>
              <p className="text-sm text-muted-foreground truncate max-w-[200px]">{replyingTo.content}</p>
            </div>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 p-4 space-y-4" style={{ scrollbarWidth: 'thin' }}>
        <div className="flex flex-col space-y-4">
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              contactName={conversation.contact.name || ''}
              contactAvatar={conversation.contact.avatarUrl}
              isOutgoing={msg.direction === 'OUTGOING'}
              time={formatTime(msg.createdAt)}
              status={msg.status}
              onReply={() => setReplyingTo(msg)}
              onReact={(emoji) => onReact?.(msg.id, emoji)}
            />
          ))}
          {isLoading && (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {isTyping && typingUser && (
        <div className="px-4 py-2 text-xs text-muted-foreground animate-pulse">
          {typingUser} is typing...
        </div>
      )}

      <MessageComposer
        value={messageInput}
        onChange={handleTyping}
        onSend={handleSend}
        disabled={false}
        placeholder="Type a message..."
      />
    </div>
  );
}