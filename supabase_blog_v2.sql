-- ============================================================================
-- KINBO TECHNOLOGIES — Blog System v2.0 Migration
-- Run on DEV Supabase project ONLY after review.
-- ============================================================================

-- 1. Upgrade `posts` table with rich editorial, SEO, and engagement fields
ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS cover_image TEXT,
  ADD COLUMN IF NOT EXISTS subcategory TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS author TEXT DEFAULT 'Arjun Jayesh',
  ADD COLUMN IF NOT EXISTS author_avatar TEXT,
  ADD COLUMN IF NOT EXISTS read_time INT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  ADD COLUMN IF NOT EXISTS views INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS likes INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS meta_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS og_image TEXT,
  ADD COLUMN IF NOT EXISTS table_of_contents JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS related_slugs TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_posts_status_date ON posts (status, date DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts (category);
CREATE INDEX IF NOT EXISTS idx_posts_featured ON posts (featured) WHERE featured = true;

-- 2. Hierarchical `categories` table (supports tree & breadcrumbs)
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  description TEXT,
  icon TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO categories (name, slug, sort_order, description) VALUES
  ('Software', 'software', 1, 'Systems engineering, full-stack architecture, and production code.'),
  ('Research', 'research', 2, 'Applied R&D, algorithms, and formal systems exploration.'),
  ('Automation', 'automation', 3, 'Workflow pipelines, CI/CD, and deterministic schedulers.'),
  ('Architecture', 'architecture', 4, 'Distributed systems, database design, and scalability.'),
  ('Infrastructure', 'infrastructure', 5, 'Cloud topology, edge runtime, and zero-downtime ops.'),
  ('AI & ML', 'ai-ml', 6, 'Applied intelligence, LLM tooling, and inference pipelines.')
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories" ON categories FOR SELECT USING (true);

-- 3. Threaded `blog_comments` table
CREATE TABLE IF NOT EXISTS blog_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_slug TEXT NOT NULL,
  parent_id UUID REFERENCES blog_comments(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_email TEXT,
  is_author BOOLEAN DEFAULT false,
  body TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'spam')),
  likes INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_comments_post_status ON blog_comments (post_slug, status, created_at DESC);

ALTER TABLE blog_comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read approved comments" ON blog_comments;
CREATE POLICY "Public read approved comments" ON blog_comments
  FOR SELECT USING (status = 'approved');

-- 4. `blog_subscribers` table for inline Newsletter CTA
CREATE TABLE IF NOT EXISTS blog_subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  source TEXT DEFAULT 'blog',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE blog_subscribers ENABLE ROW LEVEL SECURITY;
