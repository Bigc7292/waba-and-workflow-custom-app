"use client";

import * as React from "react";
import { cn, formatRelativeTime, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreVertical,
  Pin,
  Archive,
  Bell,
  BellOff,
  Trash2,
  Check,
  CheckCheck,
  Clock,
  Star,
  User,
  Mail,
} from "lucide-react";

interface Conversation {
  id: string;
  contact: {
    name: string;
    phone: string;
    avatarUrl?: string;
    tags: string[];
    lifecycleStage: string;
  };
  lastMessage: {
    content: string;
    time: string;
    type: "text" | "image" | "document" | "audio" | "video";
    fromMe: boolean;
    status: "sent" | "delivered" | "read" | "pending";
  };
  unreadCount: number;
  pinned: boolean;
  archived: boolean;
  assignedTo?: string;
  tags: string[];
}

interface ConversationItemProps {
  conversation: Conversation;
  isSelected: boolean;
  onClick: () => void;
  onPin: () => void;
  onArchive: () => void;
  onMute: () => void;
  onDelete: () => void;
  collapsed: boolean;
}

export function ConversationItem({
  conversation,
  isSelected,
  onClick,
  onPin,
  onArchive,
  onMute,
  onDelete,
  collapsed,
}: ConversationItemProps) {
  const lastMessage = conversation.lastMessage;
  const time = formatRelativeTime(lastMessage.time);
  
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full relative flex items-start gap-3 rounded-lg p-2.5 transition-colors text-left",
        isSelected
          ? "bg-primary/10 text-primary"
          : "hover:bg-accent",
        collapsed && "justify-center px-0"
      )}
      aria-current={isSelected ? "true" : "false"}
    >
      <div className="relative flex-shrink-0">
        <div className="relative">
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center overflow-hidden">
            <span className="text-sm font-medium text-muted-foreground">
              {getInitials(conversation.contact.name)}
            </span>
          </div>
          {conversation.pinned && (
            <span className="absolute -top-1 -right-1 h-4 w-4">
              <svg className="h-4 w-4 text-amber-500 fill-current" viewBox="0 0 24 24">
                <path d="M18 3h-5v3H9V3H6v14h12V3zM6 19h12v-3H6v3z" fill="currentColor" />
              </svg>
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h4 className="font-medium truncate">{conversation.contact.name}</h4>
            {conversation.pinned && (
              <svg className="h-3 w-3 text-amber-500 flex-shrink-0" viewBox="0 0 24 24">
                <path d="M18 3h-5v3H9V3H6v14h12V3zM6 19h12v-3H6v3z" fill="currentColor" />
              </svg>
            )}
            {conversation.assignedTo && (
              <span className="text-xs flex-shrink-0 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                {conversation.assignedTo}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="text-xs whitespace-nowrap text-muted-foreground">
              {formatRelativeTime(conversation.lastMessage.time)}
            </span>
            {conversation.unreadCount > 0 && (
              <span className="h-5 min-w-5 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-medium flex items-center justify-center">
                {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 mt-1">
          <p className="text-sm truncate text-muted-foreground">
            {conversation.lastMessage.content}
          </p>
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="text-xs text-muted-foreground"></span>
            <span className="h-3 w-3 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3 w-3">
                <polyline points="18 6 23 11 18 16" />
                <polyline points="6 11 11 16 6 21" />
              </svg>
            </span>
          </div>
        </div>
        {conversation.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {conversation.tags.map((tag) => (
              <span key={tag} className="text-[10px] h-4 px-1.5 rounded-full bg-primary/10 text-primary">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="p-1 rounded hover:bg-accent transition-colors" aria-label="More options">
            <svg className="h-4 w-4 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="1" />
              <circle cx="19" cy="12" r="1" />
              <circle cx="5" cy="12" r="1" />
            </svg>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onPin}>
            {conversation.pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onArchive}>
            {conversation.archived ? "Unarchive" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => {}}>
            Mute notifications
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={onDelete}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </button>
  );
}