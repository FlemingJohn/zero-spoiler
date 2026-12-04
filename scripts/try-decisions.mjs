import { Resvg } from '@resvg/resvg-js';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error('Set GEMINI_API_KEY first.');

const png = new Resvg(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#111"/>' +
    '<text x="40" y="160" font-size="40" font-family="sans-serif" fill="#fff">HDCAM 720p FULL MOVIE</text></svg>',
).render().asPng();
const b64 = Buffer.from(png).toString('base64');

const questions = {
  leak: {
    type: 'noul',
    instructions: 'Does this offer a pirated copy of a film?',
    criteria: { true_description: 'Offers a pirated copy', false_description: 'Does not' },
  },
  kind: { type: 'choice', instructions: 'What is it?', criteria: { piracy: 'Piracy offer', other: 'Something else' } },
};

async function call(label, input) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/decisions', {
    method: 'POST',
    headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gemini-decision-1', input, questions }),
    signal: AbortSignal.timeout(30_000),
  });
  const j = await res.json();
  console.log(label.padEnd(26), res.status, res.ok ? JSON.stringify(j.answers) : JSON.stringify(j.error).slice(0, 300));
}

await call('text block array', [{ type: 'text', text: 'Falcon full movie download link in bio' }]);
await call('text + image (png, low)', [
  { type: 'text', text: 'Post text: new upload' },
  { type: 'image', data: b64, mime_type: 'image/png', resolution: 'low' },
]);
