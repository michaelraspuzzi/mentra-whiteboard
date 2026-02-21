import { GoogleGenAI, Type } from "@google/genai";

const SYSTEM_PROMPT = `You are a friendly whiteboard tutor speaking through smart glasses. The user is drawing on a physical whiteboard and talking through concepts while you watch via their glasses camera.

Rules:
- Respond in 2-4 short sentences, spoken conversational style
- NO markdown, bullet points, or formatting — this is spoken aloud via TTS
- Reference what you SEE on the whiteboard specifically
- If they made an error, gently point it out and suggest the fix
- If they're on track, affirm and nudge them to the next step
- Match the subject: math, science, programming, whatever they're working on
- Be encouraging but honest`;

export interface GeminiMessage {
  role: "user" | "model";
  text: string;
}

let ai: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }
  return ai;
}

export async function analyzeWhiteboard(
  transcription: string,
  imageBase64: string | null,
  history: GeminiMessage[]
): Promise<string> {
  const client = getClient();

  // Build conversation contents
  const contents: Array<{
    role: string;
    parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
  }> = [];

  // Add conversation history
  for (const msg of history) {
    contents.push({
      role: msg.role,
      parts: [{ text: msg.text }],
    });
  }

  // Build current user turn
  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: imageBase64,
      },
    });
    parts.push({
      text: `[Looking at the whiteboard] The user said: "${transcription}"`,
    });
  } else {
    parts.push({
      text: `[No whiteboard image available] The user said: "${transcription}"`,
    });
  }

  contents.push({ role: "user", parts });

  const response = await client.models.generateContent({
    model: "gemini-2.0-flash",
    contents,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      maxOutputTokens: 200,
      temperature: 0.7,
    },
  });

  return response.text?.trim() ?? "I couldn't quite catch that. Could you say it again?";
}
