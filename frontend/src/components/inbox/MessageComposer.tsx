'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Paperclip, Smile, Send, X, Image, FileText, Mic, Video, MapPin, UserPlus, Star, Heart, ThumbsUp, Laugh, Wow, Cry, Angry } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
  onTyping?: (isTyping: boolean) => void;
  replyingTo?: any;
  onCancelReply?: () => void;
}

export function MessageComposer({ 
  value, 
  onChange, 
  onSend, 
  disabled,
  placeholder = "Type a message...",
  onTyping,
  replyingTo,
  onCancelReply,
}: MessageComposerProps) {
  const [showEmojiPicker, setShowEmojiPicker] = React.useState(false);
  const [showAttachments, setShowAttachments] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  
  React.useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [value]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onSend();
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim()) onSend();
    }
  };
  
  const handleTypingChange = (val: string) => {
    onChange(val);
    onTyping?.(val.length > 0);
  };
  
  const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👍', '👎', '❤️', '🔥', '✨', '🎉', '💯'];
  
  return (
    <form onSubmit={handleSubmit} className="border-t border-border p-4 bg-background relative">
      {replyingTo && (
        <div className="bg-muted/50 border-b border-border p-3 mb-3 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <X className="h-4 w-4 text-muted-foreground cursor-pointer" onClick={onCancelReply} />
              <span className="text-sm font-medium">Replying to</span>
              <span className="text-sm text-muted-foreground truncate max-w-[200px]">{replyingTo.content?.substring(0, 50)}</span>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex items-end gap-2">
        <Button 
          type="button" 
          variant="ghost" 
          size="icon" 
          className="h-10 w-10"
          onClick={() => setShowAttachments(!showAttachments)}
        >
          <Paperclip className="h-5 w-5" />
        </Button>
        
        <Button 
          type="button" 
          variant="ghost" 
          size="icon" 
          className="h-10 w-10"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
        >
          <Smile className="h-5 w-5" />
        </Button>
        
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => handleTypingChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              "w-full min-h-[44px] max-h-[150px] pr-12 py-2 pl-4 bg-muted border-0 rounded-full text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring",
              disabled && "opacity-50 cursor-not-allowed"
            )}
            rows={1}
          />
        </div>
        
        <Button 
          type="submit" 
          size="icon" 
          className="h-10 w-10" 
          disabled={!value.trim() || disabled}
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
      
      {showAttachments && (
        <div className="absolute bottom-full left-0 right-0 mb-2 p-3 bg-card border border-border rounded-t-lg shadow-lg">
          <div className="grid grid-cols-3 gap-2">
            <button type="button" className="flex flex-col items-center gap-1 p-3 bg-muted rounded-lg hover:bg-accent transition-colors">
              <Image className="h-5 w-5" />
              <span className="text-xs">Photo</span>
            </button>
            <button type="button" className="flex flex-col items-center gap-1 p-3 bg-muted rounded-lg hover:bg-accent transition-colors">
              <Video className="h-5 w-5" />
              <span className="text-xs">Video</span>
            </button>
            <button type="button" className="flex flex-col items-center gap-1 p-3 bg-muted rounded-lg hover:bg-accent transition-colors">
              <FileText className="h-5 w-5" />
              <span className="text-xs">Document</span>
            </button>
            <button type="button" className="flex flex-col items-center gap-1 p-3 bg-muted rounded-lg hover:bg-accent transition-colors">
              <Mic className="h-5 w-5" />
              <span className="text-xs">Audio</span>
            </button>
            <button type="button" className="flex flex-col items-center gap-1 p-3 bg-muted rounded-lg hover:bg-accent transition-colors">
              <MapPin className="h-5 w-5" />
              <span className="text-xs">Location</span>
            </button>
            <button type="button" className="flex flex-col items-center gap-1 p-3 bg-muted rounded-lg hover:bg-accent transition-colors">
              <UserPlus className="h-5 w-5" />
              <span className="text-xs">Contact</span>
            </button>
          </div>
        </div>
      )}
      
      {showEmojiPicker && (
        <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-card border border-border rounded-t-lg shadow-lg z-10 max-h-60 overflow-y-auto">
          <div className="flex flex-wrap gap-1 justify-center">
            {['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👍', '👎', '❤️', '🔥', '✨', '🎉', '💯'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onChange(value + emoji)}
                className="text-xl hover:bg-accent rounded p-1 transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}