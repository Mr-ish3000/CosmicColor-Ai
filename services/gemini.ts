import { GoogleGenAI, Modality } from "@google/genai";

// Initialize the client with the API key from the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates a coloring page image based on a specific theme using Gemini 2.5 Flash Image.
 * @param theme The theme for the coloring page (e.g., "Space", "Dinosaurs").
 * @param pageNumber The specific page number in the sequence (e.g., 1, 2, 10). Used for variety.
 * @returns The base64 encoded image string.
 */
export const generateColoringPage = async (theme: string, pageNumber: number = 1): Promise<string> => {
  try {
    const prompt = `Create a high-quality, black and white line art coloring page for children. 
    The theme is '${theme}'. 
    Variation: This is page ${pageNumber} of a 10-page series. Ensure this image is distinct from others in the series.
    The style should be cute, distinct bold outlines, completely white background, no shading, no grayscale, and no fill colors. 
    It should look like a professional vector illustration for a coloring book.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    
    if (part && part.inlineData && part.inlineData.data) {
      return part.inlineData.data;
    } else {
      throw new Error("No image data received from Gemini.");
    }
  } catch (error) {
    console.error("Error generating coloring page:", error);
    throw error;
  }
};

/**
 * Edits an existing coloring page based on a user prompt using Gemini 2.5 Flash Image.
 * @param imageBase64 The base64 string of the original image.
 * @param prompt The instruction for editing (e.g. "Add a party hat").
 * @returns The base64 encoded string of the edited image.
 */
export const editColoringPage = async (imageBase64: string, prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: imageBase64,
              mimeType: 'image/png',
            },
          },
          {
            text: `Edit this coloring page line art. instruction: ${prompt}. Keep the style strictly black and white line art suitable for coloring. Maintain the original style.`,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];

    if (part && part.inlineData && part.inlineData.data) {
      return part.inlineData.data;
    } else {
      throw new Error("No edited image data received from Gemini.");
    }
  } catch (error) {
    console.error("Error editing coloring page:", error);
    throw error;
  }
};