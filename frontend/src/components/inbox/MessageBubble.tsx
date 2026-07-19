"use client";

import * as React from "react";
import { cn, getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Check, CheckCheck, Clock, Image, FileText, Music, Video, MapPin, UserPlus, MessageSquare } from "lucide-react";

interface Message {
  id: string;
  content: string;
  type: string;
  direction: "INCOMING" | "OUTGOING";
  status: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  quotedMessage?: Message;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
}

interface MessageBubbleProps {
  message: Message;
  contactName: string;
  contactAvatar?: string;
  onReply?: (messageId: string) => void;
  onReact?: (messageId: string, emoji: string) => void;
}

export function MessageBubble({
  message,
  contactName,
  contactAvatar,
  onReply,
  onReact,
}: MessageBubbleProps) {
  const isOutgoing = message.direction === "OUTGOING";
  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  
  const getStatusIcon = () => {
    switch (message.status) {
      case "READ":
        return <CheckCheck className="h-3.5 w-3.5 text-primary" />;
      case "DELIVERED":
        return <CheckCheck className="h-3.5 w-3.5 text-muted-foreground" />;
      case "SENT":
        return <Check className="h-3.5 w-3.5 text-muted-foreground" />;
      default:
        return <Clock className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };
  
  const renderContent = () => {
    switch (message.type) {
      case "IMAGE":
        return (
          <div className="rounded-lg overflow-hidden max-w-xs">
            <img 
              src={message.mediaUrl} 
              alt={message.content || "Image"} 
              className="w-full h-auto"
              loading="lazy"
            />
            {message.content && (
              <p className="mt-2 text-sm">{message.content}</p>
            )}
          </div>
        );
      case "VIDEO":
        return (
          <div className="rounded-lg overflow-hidden max-w-xs">
            <video 
              src={message.mediaUrl} 
              controls 
              className="w-full"
            />
            {message.content && (
              <p className="mt-2 text-sm">{message.content}</p>
            )}
          </div>
        );
      case "AUDIO":
        return (
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg min-w-[200px] max-w-xs">
            <Music className="h-5 w-5 text-muted-foreground" />
            <audio src={message.mediaUrl} controls className="flex-1" />
          </div>
        );
      case "DOCUMENT":
        return (
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg min-w-[200px] max-w-xs">
            <FileText className="h-6 w-6 text-muted-foreground" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {message.mediaFileName || "Document"}
              </p>
              <p className="text-xs text-muted-foreground">
                {message.mediaMimeType}
              </p>
            </div>
          </div>
        );
      case "LOCATION":
        return (
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <MapPin className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{message.content || "Location"}</p>
              <p className="text-xs text-muted-foreground">Tap to open map</p>
            </div>
          </div>
        );
      case "CONTACT":
        return (
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
            <UserPlus className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{message.content || "Contact"}</p>
            </div>
          </div>
        );
      case "REACTION":
        return (
          <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
            <span className="text-2xl">{message.content}</span>
            <p className="text-sm text-muted-foreground">Reacted to a message</p>
          </div>
        );
      default:
        return (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        );
    }
  };

  return (
    <div className={cn("flex gap-2 max-w-[75%]", isOutgoing && "ml-auto flex-row-reverse")}>
      {!isOutgoing && (
        <Avatar className="h-7 w-7 flex-shrink-0 self-end">
          <AvatarImage src={contactAvatar} alt={contactName} />
          <AvatarFallback>{getInitials(contactName)}</AvatarFallback>
        </Avatar>
      )}
      <div className={cn(
        "relative rounded-2xl px-4 py-2 shadow-sm",
        isOutgoing
          ? "bg-primary text-primary-foreground rounded-br-md"
          : "bg-muted text-muted-foreground rounded-bl-md"
      )}>
        {message.quotedMessage && (
          <div className="mb-2 p-2 bg-background/50 rounded-lg border border-border/50 max-w-xs">
            <p className="text-xs text-muted-foreground">Replying to</p>
            <p className="text-sm font-medium truncate">{message.quotedMessage.content?.substring(0, 50)}</p>
          </div>
        )}
        {renderContent()}
        <div className={cn(
          "flex items-end gap-1 mt-1 text-[10px]",
          isOutgoing ? "justify-end" : "justify-start"
        )}>
          <span>{time}</span>
          {isOutgoing && (
            <span className={message.status === "READ" ? "text-primary" : "text-muted-foreground"}>
              {message.status === "READ" ? (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="18 6 23 11 18 16" />
                  <polyline points="6 11 11 16 6 21" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <polyline points="18 6 23 11 18 16" />
                </svg>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}