// Gemini Vision REST client for memory-only image-to-prompt conversion.
// Images are passed inline to Gemini and never persisted to disk, D1, KV, or logs.

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const FORMAT_INSTRUCTIONS = Object.freeze({
  midjourney:
    'Midjourney v6/v7 prompt: rich comma-separated visual descriptors (subject, composition, lighting, lens/style, color palette, mood) ending with appropriate Midjourney parameters such as --ar and --v 6.1.',
  flux:
    'Flux prompt: dense, vivid natural-language paragraph describing the subject, exact spatial layout, textures, lighting, atmosphere, and photographic or artistic style. Do not use -- flags.',
  nano_banana:
    'Nano Banana (Gemini image) prompt: clear, concise, structured natural-language prompt covering subject, action/pose, setting, lighting, color palette, and rendering style.',
  general:
    'General prompt: clean, universal plain-English descriptive prompt suitable for any AI image generator, with no tool-specific syntax.',
});

function buildInstruction(formats) {
  const lines = [
    'Analyze the uploaded image and generate accurate, ready-to-use image prompts in the exact JSON format requested.',
    'Return ONLY a valid JSON object whose keys are strictly: ' + formats.join(', ') + '.',
    'Each value must be a single non-empty English prompt string (no markdown, no arrays, no extra commentary).',
    'Format requirements:',
  ];
  for (const fmt of formats) {
    lines.push(`- "${fmt}": ${FORMAT_INSTRUCTIONS[fmt]}`);
  }
  return lines.join('\n');
}

function extractJsonObject(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export async function convertImageToPrompts(env, { mimeType, base64Data, formats, signal }, fetchFn = fetch) {
  const model = String(env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const body = {
    contents: [
      {
        parts: [
          { text: buildInstruction(formats) },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.4,
    },
  };

  const res = await fetchFn(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.GEMINI_API_KEY,
    },
    body: JSON.stringify(body),
    ...(signal ? { signal } : {}),
  });

  if (!res.ok) {
    const err = new Error(`Gemini API request failed (status=${res.status})`);
    err.code = 'GEMINI_UPSTREAM_HTTP_ERROR';
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const parts = data && data.candidates && data.candidates[0] &&
    data.candidates[0].content && data.candidates[0].content.parts;
  const rawText = Array.isArray(parts)
    ? parts.map(p => (typeof p.text === 'string' ? p.text : '')).join('\n').trim()
    : '';
  if (!rawText) {
    const err = new Error('Gemini returned an empty response');
    err.code = 'GEMINI_EMPTY_RESPONSE';
    throw err;
  }

  let parsed;
  try {
    parsed = extractJsonObject(rawText);
  } catch {
    const err = new Error('Gemini returned non-JSON prompt output');
    err.code = 'GEMINI_INVALID_JSON';
    throw err;
  }

  const prompts = {};
  for (const fmt of formats) {
    const val = parsed && typeof parsed[fmt] === 'string' ? parsed[fmt].trim() : '';
    if (!val) {
      const err = new Error(`Gemini output missing format: ${fmt}`);
      err.code = 'GEMINI_MISSING_FORMAT';
      throw err;
    }
    prompts[fmt] = val;
  }

  return { model, prompts };
}
