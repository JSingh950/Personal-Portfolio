import { readFile, writeFile } from 'node:fs/promises';

const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error('Set ELEVENLABS_API_KEY in your local environment before generating the greeting.');
  process.exit(1);
}

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const text = html.match(/id="pet-greeting" hidden>\s*<p>([^<]+)<\/p>/)?.[1];
if (!text) throw new Error('Could not find the pet greeting in index.html.');

const voice = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
const response = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
  {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' })
  }
);
if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) {
  throw new Error(`ElevenLabs did not return audio (HTTP ${response.status}).`);
}
await writeFile(
  new URL('../dist/assets/byte-greeting.mp3', import.meta.url),
  Buffer.from(await response.arrayBuffer())
);
