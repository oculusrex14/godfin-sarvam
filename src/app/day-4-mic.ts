import { webSession, type Line } from "@/lib/day-4-voice";

export async function talk(controller: AbortController, getUrl: () => Promise<string>,
  status: (text: string) => void, line: (entry: Line) => void) {
  const { signal } = controller;
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
    throw new Error("Use HTTPS or localhost for microphone access, or run the recorded turn.");
  }
  const ctx = new AudioContext();
  const sources = new Set<AudioBufferSourceNode>();
  let mic: MediaStream | undefined;
  let worklet: AudioWorkletNode | undefined;
  let playAt = 0;
  function stopAudio() {
    sources.forEach(source => source.stop());
    sources.clear();
    playAt = 0;
  }
  function release() {
    mic?.getTracks().forEach(track => track.stop());
    worklet?.port.close();
    worklet?.disconnect();
    if (ctx.state !== "closed") void ctx.close();
  }
  signal.addEventListener("abort", release, { once: true });
  try {
    status("Waiting for microphone permission…");
    try {
      await ctx.resume();
      await ctx.audioWorklet.addModule("/day-4-mic.js");
      signal.throwIfAborted();
      const permission = navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      }).then(stream => {
        if (signal.aborted) stream.getTracks().forEach(track => track.stop());
        return stream;
      });
      mic = await Promise.race([permission, new Promise<never>((_, reject) => {
        signal.addEventListener("abort", () => reject(new Error()), { once: true });
      })]);
      signal.throwIfAborted();
      worklet = new AudioWorkletNode(ctx, "day-4-mic", { channelCount: 1, channelCountMode: "explicit" });
    } catch {
      throw new Error("Microphone unavailable. Check permissions or run the recorded turn.");
    }
    mic.getAudioTracks()[0].onended = () => controller.abort();
    const capture = worklet;
    const source = ctx.createMediaStreamSource(mic);
    status("Opening a secure web call…");
    const url = await getUrl();
    const result = await webSession(url, signal, {
      line, interrupt: stopAudio,
      connected(send) {
        capture.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => send(new Uint8Array(data));
        source.connect(capture).connect(ctx.destination);
        status("Mic live · Speak after Diallo’s greeting.");
      },
      audio(bytes) {
        if (!bytes.length) return;
        const pcm = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
        const buffer = ctx.createBuffer(1, pcm.length, 16000);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;
        const sound = ctx.createBufferSource();
        sound.buffer = buffer;
        sound.connect(ctx.destination);
        sources.add(sound);
        sound.onended = () => sources.delete(sound);
        playAt = Math.max(playAt, ctx.currentTime + 0.035);
        sound.start(playAt);
        playAt += buffer.duration;
      },
    });
    mic.getTracks().forEach(track => track.stop());
    if (result === "failed") throw new Error("Voice session interrupted. Check the connection before retrying.");
    status(result === "limit" ? "Disconnected at the 45-second limit." : "Disconnected · Mic off.");
    if (!signal.aborted && playAt > ctx.currentTime) {
      await new Promise(resolve => setTimeout(resolve, Math.min(8000, (playAt - ctx.currentTime) * 1000)));
    }
  } finally {
    signal.removeEventListener("abort", release);
    release();
  }
}
