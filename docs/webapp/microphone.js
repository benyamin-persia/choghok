// AudioContext resamples the microphone to TinyASR's 16 kHz mono input.
// Send 100 ms at a time and flush the last short block before ending a session.
class Microphone extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1600);
    this.used = 0;
    this.port.onmessage = () => {
      if (this.used) this.port.postMessage(this.block.slice(0,this.used).buffer);
      this.port.postMessage(null);
      this.closed = true;
    };
  }
  process(inputs) {
    if (this.closed) return false;
    const samples = inputs[0][0];
    if (samples) for (const sample of samples) {
      this.block[this.used++] = sample;
      if (this.used === this.block.length) {
        this.port.postMessage(this.block.buffer);
        this.used = 0;
      }
    }
    return true;
  }
}
registerProcessor('microphone', Microphone);
