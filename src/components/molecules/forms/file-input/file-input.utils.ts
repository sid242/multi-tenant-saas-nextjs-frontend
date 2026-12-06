import { BLOG_IMAGE_MAX_BYTES, BLOG_IMAGE_TYPES } from "./file-input.constants";

export function isSupportedBlogImage(file: File) {
  return (
    file.size > 0 &&
    file.size <= BLOG_IMAGE_MAX_BYTES &&
    BLOG_IMAGE_TYPES.some((type) => type === file.type)
  );
}
