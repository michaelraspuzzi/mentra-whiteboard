/**
 * TTS service — MVP uses MentraOS built-in session.audio.speak().
 * Upgrade path: swap to Deepgram Aura-2 if built-in latency is too high.
 */

import type { AppSession } from "@mentra/sdk";

export async function speak(session: AppSession, text: string): Promise<void> {
  await session.audio.speak(text);
}
