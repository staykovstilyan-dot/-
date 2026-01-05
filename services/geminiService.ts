
import { GoogleGenAI, Type } from "@google/genai";
import { Subtitle } from "../types";

export async function transcribeAudio(audioFile: Blob): Promise<Subtitle[]> {
  // Always create a fresh instance right before making an API call to ensure it uses the most up-to-date key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Convert blob to base64
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error("Failed to read audio file"));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(audioFile);
  });

  const systemInstruction = `Ти си Senior Editor и експерт по транскрипция на съдържание за социални медии (TikTok/Reels/Shorts).
Твоите цели са:
1. ПЪЛНА ТОЧНОСТ: Транскрибирай всяка дума на български език без грешки.
2. ДИНАМИЧЕН ТАЙМИНГ: Раздели текста на много кратки сегменти (максимум 2-4 думи). Това е критично за "Captions" стила.
3. ПРЕДСТАВЯНЕ: Върни резултата ЕДИНСТВЕНО като JSON масив от обекти. Всеки обект трябва да има: "start" (число в секунди), "end" (число в секунди) и "text" (текста на български).
4. ЕНЕРГИЯ: Не прави паузи по-големи от 1-2 секунди без текст, ако има говор.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", // Transcription is a complex task requiring high-quality multimodal reasoning
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: audioFile.type || "audio/mp3",
            },
          },
          {
            text: "Транскрибирай това аудио на български за TikTok. Направи субтитрите кратки и динамични. Върни JSON.",
          }
        ],
      },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              start: { 
                type: Type.NUMBER,
                description: "Начално време в секунди (float)"
              },
              end: { 
                type: Type.NUMBER, 
                description: "Крайно време в секунди (float)"
              },
              text: { 
                type: Type.STRING,
                description: "Текстът на субтитрите"
              },
            },
            required: ["start", "end", "text"],
          },
        },
      },
    });

    let text = response.text;
    if (!text) throw new Error("Моделът не върна резултат.");

    // Strip potential markdown code blocks returned by the model
    text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '').trim();

    const rawSubs = JSON.parse(text);
    return rawSubs.map((s: any, index: number) => ({
      id: `sub-${index}`,
      start: Number(s.start),
      end: Number(s.end),
      text: String(s.text),
    }));
  } catch (e: any) {
    console.error("Gemini Error:", e);
    throw new Error(e.message || "Грешка при комуникацията с AI модела.");
  }
}
