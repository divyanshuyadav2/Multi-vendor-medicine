export type ChatUserType = "admin" | "sub_admin" | "vendor" | "staff";

/** A person the signed-in user may write to, with the state of their conversation. */
export interface Contact {
  id: number;
  name: string;
  email: string;
  user_type: ChatUserType;
  /** For a staff member seen by an admin: the vendor they work for. */
  vendor_name: string | null;
  conversation_id: number | null;
  unread_count: number;
  last_message_at: string | null;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  sender_user_type: ChatUserType;
  body: string;
  subject: string | null;
  read_at: string | null;
  created_at: string | null;
  is_me: boolean;
}

export interface ConversationInfo {
  id: number;
  subject: string | null;
  status: "open" | "done" | "closed";
  /** False when the user only oversees the conversation, it is closed, or the other person is gone. */
  can_write: boolean;
  /** Why not, in words for the screen. */
  write_problem?: string | null;
}

export interface MessagePage {
  conversation: ConversationInfo;
  records: ChatMessage[];
  has_more: boolean;
}

/** One line of the inbox. For a vendor, the conversations their staff have with the admins are in it too. */
export interface InboxItem {
  id: number;
  subject: string | null;
  status: "open" | "done" | "closed";
  vendor_id: number;
  admin_id: number | null;
  staff_id: number | null;
  admin_name: string | null;
  staff_name: string | null;
  last_message_body: string | null;
  last_message_at: string | null;
  unread_count: number;
}
