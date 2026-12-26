// Mix one mic channel down to 20 ms frames at the agent's 16 kHz input rate.
class DayFourMic extends AudioWorkletProcessor {
  frame = new Int16Array(320);
  index = 0;
  phase = 0;
  sum = 0;
  count = 0;

  process(inputs) {
    for (const sample of inputs[0]?.[0] ?? []) {
      this.sum += sample;
      this.count++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      this.frame[this.index++] = Math.max(-32768, Math.min(32767, this.sum * 32768 / this.count));
      this.sum = this.count = 0;
      if (this.index === this.frame.length) {
        this.port.postMessage(this.frame.buffer, [this.frame.buffer]);
        this.frame = new Int16Array(320);
        this.index = 0;
      }
    }
    return true;
  }
}
registerProcessor("day-4-mic", DayFourMic);
