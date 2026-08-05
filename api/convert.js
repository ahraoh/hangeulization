export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { text, mode } = req.body;
  if (!text) return res.status(400).json({ error: 'No text provided' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'API key not configured' });

  const modeDesc = mode === 'name' ? 'English name' : mode === 'sentence' ? 'English sentence' : 'English word';

  const prompt = `You are a Hangeulization expert. Convert the following ${modeDesc} into Korean Hangul based purely on English pronunciation (phonetic transcription, not meaning translation).

Rules:
- Transcribe the English pronunciation into Korean script (한글)
- Use natural Korean phonetic equivalents as commonly used in Korean
- For names, use standard Korean transliterations
- Return ONLY the Korean Hangul result, nothing else
- No explanation, no romanization, no punctuation unless in the original — just Korean characters

Input: "${text}"`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 256 }
        })
      }
    );

    const data = await response.json();
    console.log('Gemini response:', JSON.stringify(data));
    const result = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!result) return res.status(500).json({ error: 'No result', debug: JSON.stringify(data) });
    res.status(200).json({ result });
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to convert' });
  }
}
