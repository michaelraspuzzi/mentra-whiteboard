# MentraOS — Software Reference

## Architecture

MentraOS apps are **TypeScript web servers** that connect to MentraOS Cloud via WebSocket. The cloud routes user sessions from glasses → phone → your server.

```
Glasses ↔ Phone App ↔ MentraOS Cloud ↔ Your AppServer (WebSocket)
```

## Stack

- **Runtime:** Node.js v18+
- **Package manager:** Bun
- **Language:** TypeScript
- **Dev tunneling:** ngrok

## Core Classes

### AppServer

The base class you extend. Handles webhooks, WebSocket connection, and session routing.

```typescript
class MyApp extends AppServer {
  protected async onSession(session: AppSession, sessionId: string, userId: string) {
    // user opened your app
  }

  protected async onStop(session: AppSession, sessionId: string, reason: string) {
    // session ended, cleanup
  }

  protected async onToolCall(session: AppSession, tool: string, args: any) {
    // Mira AI invoked one of your tools
  }
}

const server = new MyApp({
  packageName: 'com.yourName.yourApp',
  apiKey: process.env.API_KEY,
  port: 3000
});

server.start();
```

### AppSession

One per user. Isolated state, events, and storage. Exposes all hardware through managers:

| Manager | What it does |
|---|---|
| `session.events` | Subscribe to voice, buttons, sensors |
| `session.layouts` | Display text/cards on glasses |
| `session.audio` | TTS, play audio, capture voice |
| `session.camera` | Capture photos, stream video |
| `session.led` | RGB LED control |
| `session.location` | GPS coordinates |
| `session.dashboard` | Persistent status display |
| `session.simpleStorage` | Key-value persistence |
| `session.settings` | Dev console settings |
| `session.capabilities` | Check hardware features |
| `session.logger` | Structured logging |

### Quick Examples

```typescript
// Display text
session.layouts.showTextWall('Hello from Mentra Live');

// Listen to voice
session.events.onTranscription((data) => {
  console.log('User said:', data.text);
});

// Take a photo
if (session.capabilities?.hasCamera) {
  await session.camera.requestPhoto();
}

// Persist data
await session.simpleStorage.set('key', 'value');
const val = await session.simpleStorage.get('key');
```

## Mira Tool Calls

Users can control your app via natural language through Mira (the AI assistant). You define tools, Mira invokes them via `onToolCall()`.

## Permissions

Declared at registration. Controls access to mic, camera, location, etc.

## Dev Console

`console.mentraglass.com` — register apps, set package name, public URL, and permissions.

## Deployment

| Method | Use case |
|---|---|
| **Railway** | Recommended, auto-scaling |
| **Ubuntu server** | Self-hosted |
| **ngrok** | Local dev only |

## Dev Flow

```bash
# 1. Clone template
git clone <template-repo>
cd <repo> && bun install

# 2. Configure
cp .env.example .env  # add API_KEY

# 3. Run
bun run dev

# 4. Expose (dev only)
ngrok http --url=<YOUR_STATIC_URL> 3000
```

## Supported Glasses

- **Mentra Live** — camera glasses (no display)
- **G1, Vuzix** — display glasses
- Device capabilities are runtime-checked via `session.capabilities`
