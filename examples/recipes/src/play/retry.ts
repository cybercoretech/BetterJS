/**
 * Retry something flaky
 */
import { safeRetry } from "@betterjs-dev/async";

let attempt = 0;

const result = await safeRetry(
  async () => {
    attempt++;
    console.log(`attempt ${attempt}`);
    if (attempt < 3) throw new Error("not yet");
    return `it worked on attempt ${attempt}`;
  },
  { attempts: 5, delay: 50 }, // waits 50 ms, then 100 ms
);

console.log(result);
