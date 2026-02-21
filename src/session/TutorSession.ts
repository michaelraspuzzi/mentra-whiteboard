import type { AppSession } from "@mentra/sdk";
import type { LedColor } from "@mentra/sdk";
import { ConversationHistory } from "./ConversationHistory.js";
import { analyzeWhiteboard } from "../services/gemini.js";
import { speak } from "../services/tts.js";

type State = "idle" | "listening" | "capturing" | "thinking" | "speaking";

// LED colors for each state (using SDK's LedColor string literals)
const LED_COLORS: Record<State, LedColor> = {
  idle: "green",
  listening: "green",
  capturing: "blue",
  thinking: "orange",   // closest to yellow in the SDK palette
  speaking: "white",    // closest to purple — SDK supports red/green/blue/orange/white
};

const LED_DURATION_MS = 30000; // long duration, we'll override on state change
const DEBOUNCE_MS = 1500;

export class TutorSession {
  private state: State = "idle";
  private transcriptBuffer = "";
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private history = new ConversationHistory();
  private processing = false;

  constructor(
    private session: AppSession,
    private sessionId: string
  ) {
    this.setup();
  }

  private setup(): void {
    // Transcription handler — accumulate text, debounce on final
    this.session.events.onTranscription((data) => {
      if (this.processing) return;

      this.transcriptBuffer += (this.transcriptBuffer ? " " : "") + data.text;
      this.setState("listening");

      if (data.isFinal) {
        this.resetDebounce();
        this.debounceTimer = setTimeout(() => {
          this.triggerAnalysis();
        }, DEBOUNCE_MS);
      }
    });

    // Button press = manual trigger
    this.session.events.onButtonPress((data) => {
      if (this.processing) return;
      if (this.transcriptBuffer.trim()) {
        this.resetDebounce();
        this.triggerAnalysis();
      } else {
        // No speech yet — capture photo and give a general observation
        this.transcriptBuffer = "What do you see on the whiteboard?";
        this.triggerAnalysis();
      }
    });

    // Set initial state
    this.setState("idle");
    this.session.layouts.showTextWall("Whiteboard Tutor ready! Start talking and drawing.");
    console.log(`[TutorSession] Session ${this.sessionId} started`);
  }

  private async triggerAnalysis(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    const transcript = this.transcriptBuffer.trim();
    this.transcriptBuffer = "";

    if (!transcript) {
      this.processing = false;
      this.setState("idle");
      return;
    }

    try {
      // 1. Capture whiteboard photo
      this.setState("capturing");
      let imageBase64: string | null = null;

      if (this.session.capabilities?.hasCamera) {
        try {
          const photo = await this.session.camera.requestPhoto();
          // PhotoData returns a Buffer — convert to base64
          if (photo?.buffer) {
            imageBase64 = photo.buffer.toString("base64");
          }
        } catch (err) {
          console.warn(`[TutorSession] Photo capture failed, continuing text-only:`, err);
        }
      }

      // 2. Send to Gemini
      this.setState("thinking");
      this.session.layouts.showTextWall("Thinking...");

      const response = await analyzeWhiteboard(
        transcript,
        imageBase64,
        this.history.getHistory()
      );

      // 3. Update conversation history
      const userEntry = imageBase64
        ? `[whiteboard photo] ${transcript}`
        : transcript;
      this.history.add("user", userEntry);
      this.history.add("model", response);

      // 4. Speak response
      this.setState("speaking");
      this.session.layouts.showTextWall(response);
      await speak(this.session, response);
    } catch (err) {
      console.error(`[TutorSession] Analysis error:`, err);
      this.session.layouts.showTextWall("Sorry, I had trouble processing that. Try again!");
    } finally {
      this.processing = false;
      this.setState("idle");
    }
  }

  private setState(state: State): void {
    this.state = state;
    const color = LED_COLORS[state];
    try {
      this.session.led.solid(color, LED_DURATION_MS);
    } catch {
      // LED control may not be available on all devices
    }
  }

  private resetDebounce(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  cleanup(): void {
    this.resetDebounce();
    this.history.clear();
    try {
      this.session.led.turnOff();
    } catch {
      // ignore
    }
    console.log(`[TutorSession] Session ${this.sessionId} cleaned up`);
  }
}
