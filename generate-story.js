// Secure Gemini story-generation endpoint for Vercel (Node.js)
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'Server par GEMINI_API_KEY set nahi hai. Vercel Environment Variables mein key add karein.' });
  try {
    const body = req.body || {};
    const mode = body.mode === 'continue' ? 'continue' : 'generate';
    const allowed = ['Funny','Love','Sad','Horror','Moral','Suspense','Action','Heartwarming','Shayari','Mix'];
    const mood = allowed.includes(body.mood) ? body.mood : 'Funny';
    const language = ['Hindi','Hinglish','Urdu','English'].includes(body.language) ? body.language : 'Hinglish';
    const duration = Math.min(300, Math.max(10, Number(body.durationSeconds) || 30));
    const chars = String(body.characters || '').slice(0, 300);
    const idea = String(body.idea || '').slice(0, 2000);
    const previous = String(body.previousStory || '').slice(0, 12000);
    const task = mode === 'continue'
      ? `Continue the following story naturally. Do not repeat its beginning. Resolve the plot with a satisfying ending.\nSTORY SO FAR:\n${previous}`
      : `Create a completely original, engaging ${mood} story for a ${duration}-second video. Premise from user (if any): ${idea || 'No premise provided; invent a fresh, strong idea yourself.'}`;
    const prompt = `You are an expert short-form storyteller and animation scriptwriter. Write ONLY the finished story in ${language}. ${task}\nCharacters to use if provided: ${chars || 'Invent suitable memorable characters.'}\nRules: Clear beginning, middle and ending; easy to understand; vivid but concise; natural dialogue with speaker names; no camera directions, no prompt engineering, no explanation, no headings outside the story. Fit the requested duration when generating a new story. For Shayari, create an emotionally coherent poetic piece suitable for a short video.`;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 4096 } })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: data?.error?.message || 'Gemini API request failed.' });
    const story = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
    if (!story) return res.status(502).json({ error: 'Gemini ne kahani return nahi ki. Dobara try karein.' });
    return res.status(200).json({ story });
  } catch (error) {
    return res.status(500).json({ error: 'Server error: ' + (error?.message || 'Unknown error') });
  }
}
