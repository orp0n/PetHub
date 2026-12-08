const isPhoto = (value) =>
  typeof value === 'string' && /^data:image\/(?:jpeg|png|webp);base64,/.test(value);

// Sends 1-5 photos (data URLs) of one pet to the AI service and returns its full answer.
export async function analyzeImages(images) {
  const photos = images.filter(isPhoto).slice(0, 5);
  if (!photos.length) throw new Error('No usable image');
  const base = (process.env.AI_SERVICE_URL || '').replace(/\/$/, '');
  const res = await fetch(`${base}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.AI_API_KEY || '' },
    body: JSON.stringify({ images: photos }),
    signal: AbortSignal.timeout(90000), // a sleeping free Render service needs up to ~1 minute to wake up
  });
  if (!res.ok) throw new Error(`AI service error ${res.status}`);
  return res.json();
}

// Cocoa page: converts the AI answer into the shape CocoaScratchPanel displays.
export function toCocoaResult(ai) {
  const pretty = (text) => text.replace(/_/g, ' ');
  const others = ai.top3
    .slice(1)
    .map((t) => `${pretty(t.disease)} ${Math.round(t.probability * 100)}%`)
    .join(', ');
  const unclear = ai.verdict === 'Unclear';
  return {
    score: ai.health_score,
    meter: ai.health_score,
    band: ai.status,
    bandClass: ai.status === 'Good' ? '' : ai.status === 'Needs attention' ? 'warn' : 'rose',
    rows: [
      ['Result', ai.verdict],
      ['Condition', unclear ? `Not sure (maybe ${pretty(ai.disease)})` : pretty(ai.disease)],
      ['Confidence', `${Math.round(ai.confidence * 100)}%`],
      ['Other possibilities', others],
    ],
    advice: unclear
      ? 'The AI is not confident about this photo. Please upload a clear, well-lit close-up of the skin or coat, or ask a vet to check.'
      : ai.key_info.join(' '),
  };
}
