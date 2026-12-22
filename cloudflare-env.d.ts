declare namespace Cloudflare {
  interface Env {
    ASSETS: Fetcher;
    REVIEW_STUDIO_DEPLOYMENT: string;
    DB: D1Database;
    BUCKET?: R2Bucket;
    PUBLISHED_COURSE_FILES?: Fetcher;
  }
}
