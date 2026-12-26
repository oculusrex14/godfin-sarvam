// Wire contract from @sarvam/voice-agents-sdk 0.0.42. Shared by the mic and the fixed turn.
export type Line = { role: "user" | "bot"; content: string };
type Events = {
  connected: (send: (pcm: Uint8Array) => void, finish: () => void) => void;
  line: (line: Line) => void;
  audio: (pcm: Uint8Array, complete: boolean) => void;
  interrupt: () => void;
};

export function safeLine(text: string) {
  return text.replace(/(?:https?|wss):\/\/\S+|\S+@\S+|[\w-]{20,}|\+?\d(?:[ ()-]*\d){7,}/gi, "[redacted]")
    .replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 600);
}

export function webSession(url: string, signal: AbortSignal, events: Events) {
  return new Promise<"disconnected" | "limit" | "failed">((resolve) => {
    if (signal.aborted) return resolve("disconnected");
    const socket = new WebSocket(url);
    let ready = false, ended = false;
    const timer = setTimeout(() => close("limit"), 45_000);
    const cancel = () => close("disconnected");
    signal.addEventListener("abort", cancel, { once: true });

    function send(type: string, fields: Record<string, unknown> = {}) {
      if (socket.readyState === 1) {
        socket.send(JSON.stringify({ type, origin: "client", timestamp: Date.now() / 1000, ...fields }));
      }
    }
    function close(result: "disconnected" | "limit" | "failed") {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      // Do not report disconnection until the transport has actually closed.
      const deadline = setTimeout(() => resolve("failed"), 2000);
      function closed() {
        clearTimeout(deadline);
        resolve(result);
      }
      socket.onclose = closed;
      try {
        if (ready) send("client.action.interaction_end");
        socket.close();
        if (socket.readyState === 3) closed();
      } catch {
        clearTimeout(deadline);
        resolve("failed");
      }
    }
    function stream(pcm: Uint8Array) {
      if (ended || !ready) return;
      if (socket.bufferedAmount > 96_000) return close("failed");
      send("client.media.audio_chunk", {
        audio_base64: btoa(String.fromCharCode(...pcm)), format: "audio/wav", sample_rate: 16000,
      });
    }

    socket.onopen = () => send("client.action.interaction_start");
    socket.onerror = () => close("failed");
    socket.onclose = (event) => close(ready && event.wasClean ? "disconnected" : "failed");
    socket.onmessage = ({ data }) => {
      if (ended) return;
      try {
        const m: Record<string, unknown> = JSON.parse(data);
        // The runtime may send 8 kHz waiting audio until it receives the first PCM input.
        // Start the stream on that cue and keep the waiting tone out of 16 kHz playback.
        if (!ready && (m.type === "server.action.interaction_connected" || m.type === "server.media.audio_chunk")) {
          ready = true;
          events.connected(stream, cancel);
        }
        if (m.type === "server.system.ping") {
          send("client.system.pong", { event_id: m.event_id });
        } else if (m.type === "server.action.interaction_end") {
          close(ready ? "disconnected" : "failed");
        } else if (ready && m.type === "server.event.transcription" &&
          (m.role === "user" || m.role === "bot") && typeof m.content === "string") {
          const content = safeLine(m.content);
          if (content) events.line({ role: m.role, content });
        } else if (ready && m.type === "server.event.user_interrupt") {
          events.interrupt();
        } else if (ready && m.type === "server.media.audio_chunk") {
          if (m.status === "failed") return close("failed");
          if (m.sample_rate === 8000 && m.status === "pending") return;
          if (m.sample_rate != null && m.sample_rate !== 16000) return close("failed");
          const raw = typeof m.audio_base64 === "string" ? atob(m.audio_base64) : "";
          if (raw.length % 2) return close("failed");
          events.audio(Uint8Array.from(raw, c => c.charCodeAt(0)), m.status === "completed");
        }
      } catch {
        close("failed");
      }
    };
  });
}
