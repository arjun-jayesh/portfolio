import type { BlogPost } from "./types";
import { PROJECT_IMAGES } from "../../data/projectImages";

export function getBlogCoverImage(post: Pick<BlogPost, "cover_image" | "slug">): string {
  if (post.cover_image) return post.cover_image;
  const keys = Object.keys(PROJECT_IMAGES);
  let hash = 0;
  for (let i = 0; i < post.slug.length; i++) {
    hash = (hash * 31 + post.slug.charCodeAt(i)) >>> 0;
  }
  const key = Number(keys[hash % keys.length]);
  return PROJECT_IMAGES[key] || PROJECT_IMAGES[1];
}
