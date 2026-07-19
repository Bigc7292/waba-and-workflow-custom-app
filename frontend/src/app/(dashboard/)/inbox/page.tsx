'use client';

import * as React from 'react';
import { ConversationList } from '@/components/inbox/ConversationList';
import { ConversationView } from '@/components/inbox/ConversationView';
import { useConversationStore } from '@/store/conversations';
import { cn } from '@/lib/utils';

export default function InboxPage() {
  const { 
    conversations, 
    selectedConversationId, 
    messages, 
    selectConversation,
    setMessages,
    addMessage,
    updateMessage,
    incrementUnread,
    getConversationMessages,
    setSearchQuery,
    setFilterStatus,
    setFilterTags,
    setFilterAssigned,
    isLoading,
  } = useConversationStore();

  const selectedConversation = conversations.get(selectedConversationId || '');
  const conversationMessages = selectedConversationId 
    ? getConversationMessages(selectedConversationId) 
    : [];

  const handleSend = (content: string) => {
    if (!selectedConversation) return;
    
    const newMessage = {
      id: `msg-${Date.now()}`,
      conversationId: selectedConversation.id,
      contactId: selectedConversation.contactId,
      direction: 'OUTGOING' as const,
      type: 'TEXT' as const,
      content,
      status: 'SENT' as const,
      metadata: {},
      createdAt: new Date().toISOString(),
      sentAt: new Date().toISOString(),
    };
    
    addMessage(newMessage);
  };

  const handleReply = (messageId: string) => {
    // TODO: Implement reply functionality
  };

  const handleReact = (messageId: string, emoji: string) => {
    // TODO: Implement reaction functionality
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 flex overflow-hidden">
        <ConversationList
          conversations={Array.from(conversations.values())}
          selectedId={selectedConversationId}
          onSelect={selectConversation}
          searchQuery=""
          onSearchChange={setSearchQuery}
          isLoading={isLoading}
        />
        
        <div className={cn(
          "flex flex-col flex-1 min-w-0",
          selectedConversation ? "border-l border-border" : ""
        )}>
          {selectedConversation ? (
            <ConversationView
              conversation={selectedConversation}
              messages={conversationMessages}
              onSend={handleSend}
              onReply={handleReply}
              onReact={handleReact}
              isLoading={isLoading}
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
    </div>
  );
}