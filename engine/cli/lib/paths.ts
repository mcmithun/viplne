import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ENGINE_DIR = path.resolve(__dirname, "../..");
export const REPO_ROOT = path.resolve(ENGINE_DIR, "..");
export const EPISODES_DIR = path.join(REPO_ROOT, "episodes");
export const RULES_PATH = path.join(ENGINE_DIR, "rules/editorial.yaml");

export function episodeDir(slug: string): string {
  return path.join(EPISODES_DIR, slug);
}
