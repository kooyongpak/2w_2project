-- Migration: Create chat_messages table
-- Description: Stores all chat messages including text and emoticons, with support for replies

BEGIN;

-- Create message_type enum
DO $$ BEGIN
  CREATE TYPE message_type AS ENUM ('text', 'emoticon');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES chat_rooms(room_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  message_type message_type NOT NULL DEFAULT 'text',
  content TEXT NOT NULL,
  parent_message_id UUID REFERENCES chat_messages(message_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_parent_message_id ON chat_messages(parent_message_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at DESC);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_chat_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_chat_messages_updated_at
  BEFORE UPDATE ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_chat_messages_updated_at();

-- Disable RLS as per guidelines
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;

-- Add comments for documentation
COMMENT ON TABLE chat_messages IS 'Stores all chat messages including text and emoticons';
COMMENT ON COLUMN chat_messages.message_id IS 'Unique identifier for the message';
COMMENT ON COLUMN chat_messages.room_id IS 'Reference to the chat room';
COMMENT ON COLUMN chat_messages.user_id IS 'Reference to the user who sent the message';
COMMENT ON COLUMN chat_messages.message_type IS 'Type of message: text or emoticon';
COMMENT ON COLUMN chat_messages.content IS 'Message content (text or emoticon code)';
COMMENT ON COLUMN chat_messages.parent_message_id IS 'Reference to parent message for replies (null if not a reply)';
COMMENT ON COLUMN chat_messages.created_at IS 'Timestamp when the message was created';
COMMENT ON COLUMN chat_messages.updated_at IS 'Timestamp when the message was last updated';

COMMIT;
