import { GoogleGenAI } from "@google/genai";
import { CartItem } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const getGeminiSuggestions = async (
  cart: CartItem[], 
  budget: number, 
  total: number
): Promise<string> => {
  const cartDetails = cart
    .map(item => `- ${item.name} (x${item.quantity}) at $${item.price.toFixed(2)} each`)
    .join('\n');
    
  // Fix: Refactored the Gemini API call to align with best practices.
  // 1. Removed the manual API key check, as the guidelines state to assume it's always available in the environment.
  // 2. Implemented a system instruction to separate the model's role and task from the user's specific data, which improves clarity and reliability.
  const systemInstruction = `You are a smart shopping assistant. The user is over their budget. Your goal is to provide concise, practical suggestions to help them get back under budget.
You can suggest removing an item, reducing the quantity of an item, or swapping an item for a generic or cheaper alternative if it makes sense (e.g., swapping organic for regular).
Format your suggestions as a clear, bulleted list. Do not include a preamble, conclusion, or any conversational text. Just provide the list of suggestions.`;

  const userPrompt = `My shopping details:
- Budget: $${budget.toFixed(2)}
- Current Cart Total: $${total.toFixed(2)}
- Amount Over Budget: $${(total - budget).toFixed(2)}

Items in my cart:
${cartDetails}`;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: userPrompt,
        config: {
          systemInstruction,
        }
    });
    return response.text;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Could not get suggestions from AI. The service might be temporarily unavailable.");
  }
};
