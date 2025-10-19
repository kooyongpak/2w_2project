-- Migration: Create message_reactions table
-- Description: Stores like/reactions for messages with one reaction per user per message

BEGIN;

-- Create message_reactions table
CREATE TABLE IF NOT EXISTS message_reactions (
  reaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES chat_messages(message_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Ensure one reaction per user per message
  UNIQUE(message_id, user_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_message_reactions_message_id ON message_reactions(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user_id ON message_reactions(user_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_message_reactions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_message_reactions_updated_at
  BEFORE UPDATE ON message_reactions
  FOR EACH ROW
  EXECUTE FUNCTION update_message_reactions_updated_at();

-- Disable RLS as per guidelines
ALTER TABLE message_reactions DISABLE ROW LEVEL SECURITY;

-- Add comments for documentation
COMMENT ON TABLE message_reactions IS 'Stores like/reactions for messages';
COMMENT ON COLUMN message_reactions.reaction_id IS 'Unique identifier for the reaction';
COMMENT ON COLUMN message_reactions.message_id IS 'Reference to the message being reacted to';
COMMENT ON COLUMN message_reactions.user_id IS 'Reference to the user who reacted';
COMMENT ON COLUMN message_reactions.created_at IS 'Timestamp when the reaction was created';
COMMENT ON COLUMN message_reactions.updated_at IS 'Timestamp when the reaction was last updated';

COMMIT;
