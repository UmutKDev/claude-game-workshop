// Turns an AudioBuffer, such as the one OfflineAudioContext.startRendering() gives, into the bytes of
// a WAV file. Pure and without dependencies: copy this file into the game's dev-only code.
//
// float: true writes 32-bit float samples. A sample past full scale is kept, so a measurement shows it.
// float: false writes 16-bit PCM for a program that wants it. A sample past full scale is clipped.
// shortcut: the plain 44-byte header for both forms, add a "fact" chunk if a strict reader refuses a float file.
export function encodeWav(buffer, { float = true } = {}) {
  const { numberOfChannels, length, sampleRate } = buffer
  if (numberOfChannels > 2) throw new Error(`encodeWav writes mono or stereo, got ${numberOfChannels} channels`)
  const bytes = float ? 4 : 2
  const frameBytes = numberOfChannels * bytes
  const size = length * frameBytes
  const view = new DataView(new ArrayBuffer(44 + size))
  let at = 0
  const text = (s) => { for (const c of s) view.setUint8(at++, c.charCodeAt(0)) }
  const u16 = (n) => { view.setUint16(at, n, true); at += 2 }
  const u32 = (n) => { view.setUint32(at, n, true); at += 4 }

  text('RIFF'); u32(36 + size); text('WAVE')
  text('fmt '); u32(16); u16(float ? 3 : 1); u16(numberOfChannels)
  u32(sampleRate); u32(sampleRate * frameBytes); u16(frameBytes); u16(bytes * 8)
  text('data'); u32(size)

  const channels = Array.from({ length: numberOfChannels }, (_, c) => buffer.getChannelData(c))
  for (let i = 0; i < length; i++) {
    for (const samples of channels) {
      if (float) view.setFloat32(at, samples[i], true)
      else view.setInt16(at, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true)
      at += bytes
    }
  }
  return view.buffer
}
