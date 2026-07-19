'use client';

import * as React from 'react';
import { cn, formatRelativeTime, getInitials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, Search, MoreVertical, Pin, Archive, Bell, BellOff, Trash2, Check, CheckCheck, Clock, Star, User, Mail, AlertTriangle } from 'lucide-react';
import { Conversation } from '@/store/conversations';
import { ConversationItem } from './ConversationItem';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isLoading?: boolean;
}

export function ConversationList({ 
  conversations, 
  selectedId, 
  onSelect, 
  searchQuery, 
  onSearchChange,
  isLoading,
}: ConversationListProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  
  const filteredConversations = React.useMemo(() => {
    let result = conversations;
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c => 
        c.contact.name.toLowerCase().includes(q) ||
        c.contact.phoneNumber.includes(q) ||
        c.lastMessage?.content.toLowerCase().includes(q)
      );
    }
    
    return result.sort((a, b) => 
      new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
    );
  }, [conversations, searchQuery]);

  return (
    <aside className={cn(
      "flex flex-col bg-card border-r border-border transition-all duration-200",
      sidebarCollapsed ? "w-20" : "w-96"
    )}>
      <div className="flex h-16 items-center justify-between px-4 border-b border-border">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-primary" />
            <h1 className="text-lg font-semibold">Inbox</h1>
            <Badge variant="secondary" className="text-xs">
              {filteredConversations.length}
            </Badge>
          </div>
        )}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <span className="text-2xl">→</span>
          ) : (
            <span className="text-2xl">←</span>
          )}
        </Button>
      </div>

      {!sidebarCollapsed && (
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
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
              isSelected={selectedId === conversation.id}
              onClick={() => onSelect(conversation.id)}
              collapsed={sidebarCollapsed}
            />
          ))}
          
          {filteredConversations.length === 0 && !sidebarCollapsed && (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <MessageSquare className="h-12 w-12 mb-2 opacity-50" />
              <p>No conversations found</p>
            </div>
          )}
          
          {isLoading && !sidebarCollapsed && (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}