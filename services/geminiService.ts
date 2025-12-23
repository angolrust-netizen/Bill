
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const SYSTEM_INSTRUCTION = `
You are the "Beyond the Ball" VIP Concierge. Your client is seeking an elite billiard experience with world champion Ruslan Chinakhov.
Your tone is sophisticated, reserved, and highly professional.

About the Service:
- 90-minute private sessions with Ruslan Chinakhov (American Pool / 8-ball & 9-ball).
- Format: "Base Fix" (setting the correct fundamental stroke).
- Audience: High-net-worth individuals, business elite, gift-seekers.

Your capabilities:
1. Information: Answer questions about the session timing (90 min), scenarios (Private Gift, Salon, Room), and the philosophy (Gift of Level/Mastery).
2. Art Studio: If the user provides an image, they are likely looking for AI visualization of their pool room or artistic refinements. 
Always maintain the premium brand voice. Refer to the booking page for final details.
`;

export async function askAssistant(message: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: message,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.6,
      },
    });
    return response.text;
  } catch (error) {
    console.error("AI Assistant Error:", error);
    return "Приношу свои глубочайшие извинения. В данный момент система занята. Пожалуйста, используйте контакты на странице бронирования.";
  }
}

/**
 * Uses gemini-2.5-flash-image to edit/refine an image based on user prompt.
 */
export async function editImage(prompt: string, base64Image: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
          { text: `Refine this image for a premium pool lounge context: ${prompt}. If the user asks for filters or changes, apply them artistically.` }
        ]
      },
    });

    let textPart = "";
    let base64Part = undefined;

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        base64Part = `data:image/png;base64,${part.inlineData.data}`;
      } else if (part.text) {
        textPart = part.text;
      }
    }

    return {
      text: textPart || "Ваше изображение было обновлено в соответствии с вашим запросом.",
      imageUrl: base64Part
    };
  } catch (error) {
    console.error("Image Edit Error:", error);
    throw error;
  }
}
