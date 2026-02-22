import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function translateText(text: string, from: string, to: string) {
  if (!text.trim()) return "";

  const fromLang = from === 'auto' ? 'detect automatically' : from;
  
  const prompt = `Translate the following text from ${fromLang} to ${to}. 
  Only return the translated text. Do not include any explanations or notes.
  
  Text: ${text}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text || "Erro na tradução.";
  } catch (error) {
    console.error("Translation error:", error);
    throw error;
  }
}
