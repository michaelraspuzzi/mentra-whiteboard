import type { GeminiMessage } from "../services/gemini.js";

const MAX_TURNS = 10;

export class ConversationHistory {
  private turns: GeminiMessage[] = [];

  add(role: "user" | "model", text: string): void {
    this.turns.push({ role, text });
    // Keep a rolling window — drop oldest pairs when over limit
    if (this.turns.length > MAX_TURNS * 2) {
      this.turns = this.turns.slice(-MAX_TURNS * 2);
    }
  }

  getHistory(): GeminiMessage[] {
    return [...this.turns];
  }

  clear(): void {
    this.turns = [];
  }
}
