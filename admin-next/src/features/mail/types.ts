export interface MailTemplate {
  id: number;
  title: string;
  subject: string;
  body: string;
  footer: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface MailPlaceholder {
  id: number;
  title: string;
  /** What is typed into the mail, e.g. `[first_name]`. */
  placeholder: string;
}

export interface Recipient {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
}
