import { AppServer, type AppSession } from "@mentra/sdk";
import { TutorSession } from "./session/TutorSession.js";

export class WhiteboardTutorApp extends AppServer {
  private sessions = new Map<string, TutorSession>();

  protected async onSession(session: AppSession, sessionId: string, userId: string): Promise<void> {
    console.log(`[App] New session: ${sessionId} (user: ${userId})`);
    const tutorSession = new TutorSession(session, sessionId);
    this.sessions.set(sessionId, tutorSession);
  }

  protected async onStop(sessionId: string, userId: string, reason: string): Promise<void> {
    console.log(`[App] Session ended: ${sessionId} (reason: ${reason})`);
    const tutorSession = this.sessions.get(sessionId);
    if (tutorSession) {
      tutorSession.cleanup();
      this.sessions.delete(sessionId);
    }
  }
}
