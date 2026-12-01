declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    PUBLISHED_COURSE_FILES?: Fetcher;
  }
}
