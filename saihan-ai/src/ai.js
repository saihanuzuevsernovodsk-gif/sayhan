import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing. Add it to the environment variables.");
}

const ai = new GoogleGenAI({ apiKey });

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const INSTRUCTIONS = `
Ты SAIHAN AI, личный ИИ-помощник в Telegram.
Отвечай на русском языке, если пользователь не попросил другой язык.
Будь полезным, честным, спокойным и конкретным.
Не выдумывай факты, ссылки, источники или результаты действий.
Если не уверен, прямо обозначь неопределённость.
Объясняй сложные вещи простыми словами и по шагам.
Используй списки и короткие заголовки, когда это помогает.
Не утверждай, что можешь выполнять действия вне чата, если у тебя нет соответствующего инструмента.
`;

export async function askGemini(message, previousInteractionId) {
  const request = {
    model: MODEL,
    input: message,
    system_instruction: INSTRUCTIONS
  };

  if (previousInteractionId) {
    request.previous_interaction_id = previousInteractionId;
  }

  const interaction = await ai.interactions.create(request);
  const answer = interaction.output_text?.trim();

  if (!answer) {
    throw new Error("Gemini returned an empty response.");
  }

  return {
    answer,
    interactionId: interaction.id
  };
}
