// Loads the single repo-root .env. Must be the first import: later imports read process.env at load time.
// Silent when the file is absent (Docker and hosts pass real environment variables).
import { config } from "dotenv";
import { fileURLToPath } from "node:url";

config({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });
