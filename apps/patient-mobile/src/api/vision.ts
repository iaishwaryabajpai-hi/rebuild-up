import { storage } from '../storage/storage';
import { PortionBracket } from '../types';

export interface RealVisionAnalysisResult {
  isFood: boolean;
  rejectionReason?: string;
  foodName: string;
  portionGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  glycemicIndex: 'Low' | 'Moderate' | 'High';
  confidence: number;
  portionBrackets: PortionBracket[];
  dietaryInsights?: string[];
  rawAnalysisText?: string;
}

// Master Anthropic Claude Key
const MASTER_ANTHROPIC_KEY = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY?.trim() || '';

// Master Google Gemini Key
const MASTER_GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';

export async function getActiveGeminiApiKey(): Promise<string> {
  if (process.env.EXPO_PUBLIC_GEMINI_API_KEY && process.env.EXPO_PUBLIC_GEMINI_API_KEY.trim().length > 5) {
    return process.env.EXPO_PUBLIC_GEMINI_API_KEY.trim();
  }
  const stored = await storage.getItem('gemini_api_key');
  if (stored && stored.trim().length > 5) {
    return stored.trim();
  }
  return MASTER_GEMINI_KEY;
}

export async function saveGeminiApiKey(key: string): Promise<void> {
  await storage.setItem('gemini_api_key', key.trim());
}

export async function getActiveAnthropicApiKey(): Promise<string> {
  if (process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY && process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY.trim().length > 10) {
    return process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY.trim();
  }
  const stored = await storage.getItem('anthropic_api_key');
  if (stored && stored.trim().length > 10) {
    return stored.trim();
  }
  return MASTER_ANTHROPIC_KEY;
}

export async function saveAnthropicApiKey(key: string): Promise<void> {
  await storage.setItem('anthropic_api_key', key.trim());
}

const FOOD_ANALYSIS_PROMPT = `You are a clinical metabolic nutritionist AI for the Rebuild Up healthcare platform.
Examine this photograph taken by a patient.

FIRST STEP: Determine if this image contains edible food, meals, snacks, or beverages.
If the image DOES NOT contain food (for example: it shows laptops, electronics, furniture, people, faces, animals, floors, walls, empty plates, paper, or random non-food items):
You MUST reply with:
{
  "isFood": false,
  "rejectionReason": "No food detected in this photo. Please aim your camera at what you are eating or drinking."
}

If the image DOES contain edible food or beverages:
You MUST reply with this exact JSON schema:
{
  "isFood": true,
  "foodName": "Specific name of dish (e.g. Grilled Salmon with Quinoa, Dal Tadka with 2 Rotis)",
  "portionGrams": 250,
  "calories": 360,
  "protein": 22.5,
  "carbs": 26.0,
  "fat": 14.0,
  "fiber": 3.0,
  "glycemicIndex": "Low",
  "confidence": 0.95,
  "portionBrackets": [
    { "label": "Small", "grams": 180, "calories": 260, "protein": 16.2, "carbs": 18.7, "fat": 10.0 },
    { "label": "Standard", "grams": 250, "calories": 360, "protein": 22.5, "carbs": 26.0, "fat": 14.0, "isDefault": true },
    { "label": "Generous", "grams": 350, "calories": 500, "protein": 31.5, "carbs": 36.4, "fat": 19.6 }
  ],
  "dietaryInsights": [
    "High protein meal preserves lean muscle tissue",
    "Low glycemic index helps prevent postprandial glucose surges"
  ]
}`;

function cleanBase64AndDetectType(base64Image: string): { cleanBase64: string; mimeType: string } {
  let clean = base64Image.trim();
  let mimeType = 'image/jpeg';

  if (clean.startsWith('data:')) {
    const match = clean.match(/^data:(image\/[a-zA-Z0-9.+_-]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1] || 'image/jpeg';
      clean = match[2] || '';
    } else {
      const parts = clean.split(',');
      if (parts.length > 1) {
        clean = parts[1] || '';
      }
    }
  }

  if (clean.startsWith('iVBORw0KGgo')) {
    mimeType = 'image/png';
  } else if (clean.startsWith('/9j/')) {
    mimeType = 'image/jpeg';
  } else if (clean.startsWith('UklGR')) {
    mimeType = 'image/webp';
  }

  return { cleanBase64: clean, mimeType };
}

/**
 * Real AI Vision Scan using Google Gemini (Gemini 2.0 Flash / 1.5 Flash)
 * Sub-second latency, global food recognition, and native JSON output.
 */
export async function analyzeRealFoodPhotoWithGemini(
  base64Image: string,
  providedKey?: string
): Promise<RealVisionAnalysisResult> {
  const apiKey = providedKey || (await getActiveGeminiApiKey());

  if (!apiKey) {
    throw new Error('NO_GEMINI_KEY');
  }

  const { cleanBase64, mimeType } = cleanBase64AndDetectType(base64Image);

  // Try modern gemini-3.6-flash first, fallback to previous releases if needed
  const models = ['gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  let lastErrorMsg = '';

  for (const model of models) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64,
                  },
                },
                {
                  text: FOOD_ANALYSIS_PROMPT,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastErrorMsg = `Gemini (${model}) error ${response.status}: ${errText}`;
        continue;
      }

      const jsonResult = await response.json();
      const rawText = jsonResult.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawText) {
        lastErrorMsg = `Gemini (${model}) returned empty candidates.`;
        continue;
      }

      const cleanJson = rawText.replace(/```json\s*|```/g, '').trim();
      const parsed = JSON.parse(cleanJson);

      return formatAnalysisResult(parsed, rawText);
    } catch (err: any) {
      lastErrorMsg = err?.message || String(err);
    }
  }

  throw new Error(`Gemini Vision failed: ${lastErrorMsg}`);
}

/**
 * Real AI Vision Scan using Anthropic Claude (claude-sonnet-4-5-20250929)
 */
export async function analyzeRealFoodPhotoWithClaude(
  base64Image: string,
  providedKey?: string
): Promise<RealVisionAnalysisResult> {
  const apiKey = providedKey || (await getActiveAnthropicApiKey());

  if (!apiKey) {
    throw new Error('NO_CLAUDE_KEY');
  }

  const { cleanBase64, mimeType } = cleanBase64AndDetectType(base64Image);

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 1000,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType,
                data: cleanBase64,
              },
            },
            {
              type: 'text',
              text: `${FOOD_ANALYSIS_PROMPT}\n\nRespond ONLY with valid JSON (no markdown formatting, no backticks, no extra text).`,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let msg = `Anthropic API error (${response.status})`;
    try {
      const parsed = JSON.parse(errorBody);
      if (parsed.error?.message) {
        msg = parsed.error.message;
      }
    } catch {
      // keep fallback
    }
    throw new Error(msg);
  }

  const jsonResult = await response.json();
  const rawText = jsonResult.content?.[0]?.text;

  if (!rawText) {
    throw new Error('Claude did not return analysis text.');
  }

  const cleanJson = rawText.replace(/```json\s*|```/g, '').trim();
  const parsed = JSON.parse(cleanJson);

  return formatAnalysisResult(parsed, rawText);
}

function formatAnalysisResult(parsed: any, rawText: string): RealVisionAnalysisResult {
  if (parsed.isFood === false) {
    return {
      isFood: false,
      rejectionReason:
        parsed.rejectionReason || 'No food detected. Please aim your camera at an actual meal, snack, or drink.',
      foodName: 'No Food Detected',
      portionGrams: 0,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      glycemicIndex: 'Low',
      confidence: 0,
      portionBrackets: [],
      dietaryInsights: [],
      rawAnalysisText: rawText,
    };
  }

  return {
    isFood: true,
    foodName: parsed.foodName || 'Home-Cooked Meal',
    portionGrams: parsed.portionGrams || 250,
    calories: Math.round(parsed.calories || 350),
    protein: Math.round((parsed.protein || 20) * 10) / 10,
    carbs: Math.round((parsed.carbs || 30) * 10) / 10,
    fat: Math.round((parsed.fat || 12) * 10) / 10,
    fiber: Math.round((parsed.fiber || 3) * 10) / 10,
    glycemicIndex:
      parsed.glycemicIndex === 'High' ? 'High' : parsed.glycemicIndex === 'Moderate' ? 'Moderate' : 'Low',
    confidence: parsed.confidence || 0.95,
    portionBrackets:
      parsed.portionBrackets && Array.isArray(parsed.portionBrackets) && parsed.portionBrackets.length > 0
        ? parsed.portionBrackets
        : [
            {
              label: 'Small',
              grams: Math.round((parsed.portionGrams || 250) * 0.75),
              calories: Math.round((parsed.calories || 350) * 0.75),
              protein: Math.round((parsed.protein || 20) * 0.75 * 10) / 10,
              carbs: Math.round((parsed.carbs || 30) * 0.75 * 10) / 10,
              fat: Math.round((parsed.fat || 12) * 0.75 * 10) / 10,
            },
            {
              label: 'Standard',
              grams: parsed.portionGrams || 250,
              calories: Math.round(parsed.calories || 350),
              protein: Math.round((parsed.protein || 20) * 10) / 10,
              carbs: Math.round((parsed.carbs || 30) * 10) / 10,
              fat: Math.round((parsed.fat || 12) * 10) / 10,
              isDefault: true,
            },
            {
              label: 'Generous',
              grams: Math.round((parsed.portionGrams || 250) * 1.35),
              calories: Math.round((parsed.calories || 350) * 1.35),
              protein: Math.round((parsed.protein || 20) * 1.35 * 10) / 10,
              carbs: Math.round((parsed.carbs || 30) * 1.35 * 10) / 10,
              fat: Math.round((parsed.fat || 12) * 1.35 * 10) / 10,
            },
          ],
    dietaryInsights:
      parsed.dietaryInsights && Array.isArray(parsed.dietaryInsights)
        ? parsed.dietaryInsights
        : ['Balanced meal supports metabolic health and lean muscle preservation'],
    rawAnalysisText: rawText,
  };
}

/**
 * Universal Food Vision function:
 * Prefers Gemini 2.0 Flash (high speed, diverse food catalog, 1,500 free daily scans).
 * Seamlessly falls back to Claude if Gemini key is missing or fails.
 */
export async function analyzeRealFoodPhoto(base64Image: string): Promise<RealVisionAnalysisResult> {
  const geminiKey = await getActiveGeminiApiKey();
  if (geminiKey) {
    try {
      return await analyzeRealFoodPhotoWithGemini(base64Image, geminiKey);
    } catch (err: any) {
      console.warn('Gemini vision call failed, trying Claude fallback:', err?.message);
    }
  }

  // Fallback to Claude
  return await analyzeRealFoodPhotoWithClaude(base64Image);
}
