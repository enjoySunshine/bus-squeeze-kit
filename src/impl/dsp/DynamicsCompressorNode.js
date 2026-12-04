"use strict";

const DynamicsCompressorNodeDSP = {
  dspInit() {
    this._lastGain = 1;
  },

  dspProcess() {
    const inputBus = this.inputs[0].bus;
    const outputBus = this.outputs[0].bus;

    const inputs = inputBus.getChannelData();
    const outputs = outputBus.getMutableData();
    const numberOfChannels = inputs.length;
    const blockSize = this.blockSize;
    const sampleRate = this.sampleRate;

    const threshold = this._threshold.getValue();
    const knee = this._knee.getValue();
    const ratio = this._ratio.getValue();
    const attack = this._attack.getValue();
    const release = this._release.getValue();

    const attackCoeff = Math.exp(-1 / (attack * sampleRate));
    const releaseCoeff = Math.exp(-1 / (release * sampleRate));

    let gain = this._lastGain;

    for (let i = 0; i < blockSize; i++) {
      // detect the peak level over all channels
      let level = 0;

      for (let ch = 0; ch < numberOfChannels; ch++) {
        level = Math.max(level, Math.abs(inputs[ch][i]));
      }

      const desiredGain = Math.pow(10, computeDesiredGainDb(20 * Math.log10(level), threshold, knee, ratio) / 20);
      const coeff = desiredGain < gain ? attackCoeff : releaseCoeff;

      // smooth the gain: attack when the gain is reduced, release otherwise
      gain = desiredGain + (gain - desiredGain) * coeff;

      // apply the same gain to all channels
      for (let ch = 0; ch < numberOfChannels; ch++) {
        outputs[ch][i] = inputs[ch][i] * gain;
      }
    }

    this._lastGain = gain;
  }
};

/**
 * compute the desired gain in dB from the static compression curve
 * @param {number} levelDb   - input level in dB
 * @param {number} threshold - threshold in dB
 * @param {number} knee      - knee width in dB
 * @param {number} ratio     - compression ratio
 * @return {number} desired gain in dB
 */
function computeDesiredGainDb(levelDb, threshold, knee, ratio) {
  if (levelDb <= threshold - knee / 2) {
    // below the knee: no compression
    return 0;
  }
  if (levelDb < threshold + knee / 2) {
    // inside the knee: soft (quadratic) compression
    const x = levelDb - threshold + knee / 2;

    return (1 / ratio - 1) * x * x / (2 * knee);
  }
  // above the knee: full compression
  return (threshold - levelDb) * (1 - 1 / ratio);
}

module.exports = DynamicsCompressorNodeDSP;
