export type PostStatus = "draft" | "published" | "archived";
export type CommentStatus = "pending" | "approved" | "spam";

export interface TableOfContentsItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  subcategory?: string | null;
  tags: string[];
  author: string;
  author_avatar?: string | null;
  date: string;
  rawDate: string;
  read_time: number;
  cover_image?: string | null;
  featured: boolean;
  status: PostStatus;
  views: number;
  likes: number;
  meta_title?: string | null;
  meta_description?: string | null;
  og_image?: string | null;
  table_of_contents: TableOfContentsItem[];
  related_slugs: string[];
  comment_count?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  description?: string | null;
  icon?: string | null;
  sort_order: number;
  post_count?: number;
  created_at?: string;
}

export interface CategoryNode extends Category {
  children: CategoryNode[];
}

export interface BlogComment {
  id: string;
  post_slug: string;
  parent_id: string | null;
  author_name: string;
  author_email?: string | null;
  is_author?: boolean;
  body: string;
  status: CommentStatus;
  likes: number;
  created_at: string;
  replies?: BlogComment[];
}

export interface BlogAnalyticsSummary {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalViews: number;
  totalLikes: number;
  topPosts: Array<{ slug: string; title: string; views: number; likes: number }>;
  categoryBreakdown: Array<{ category: string; count: number }>;
}
