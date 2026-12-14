export interface CmsPage {
  id: number;
  page: string;
  title: string;
  content: string;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}
