import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY || "dummy_key");

export async function triggerGeminiAnalysis(eventType, commentaryContext) {
  if (!GEMINI_API_KEY) {
     console.warn("No VITE_GEMINI_API_KEY provided. Using dummy AI response.");
     return {
        harshaCommentary: "[AI Disabled] " + commentaryContext,
        genZCommentary: "[AI Disabled] " + commentaryContext,
        sentiment: 5
     };
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  try {
    if (eventType === 'TIMEOUT_EVENT') {
      const timeoutPrompt = `
You are an AI Concierge for an IPL Watch Party. A match break (strategic timeout, innings break, or rain delay) has just occurred.
Match Context:
${commentaryContext}

Suggest 3 mouth-watering food combos (e.g., 'The Super King Slider Box' or 'The MI Paltan Pizza') and a witty 'order now' hook based on the teams playing or the reason for the break (like hot tea for a rain delay!).
Keep it punchy, engaging, and formatted nicely.
`;
      const timeoutRes = await model.generateContent(timeoutPrompt);
      return {
        harshaCommentary: timeoutRes.response.text(),
        genZCommentary: timeoutRes.response.text(),
        sentiment: 5
      };
    }

    if (eventType === 'TRIVIA_EVENT') {
       const triviaPrompt = `
You are an AI Host for an IPL Watch Party. Generate a fun, engaging multiple-choice trivia question based on the current match situation.
Match Context:
${commentaryContext}

Provide exactly 1 question and 4 options formatted clearly. Make it fun!
`;
       const triviaRes = await model.generateContent(triviaPrompt);
       return {
         question: "Fan Zone Trivia!",
         options: ["A", "B", "C", "D"], // Simplifying for now
         harshaCommentary: triviaRes.response.text(),
         genZCommentary: triviaRes.response.text(),
         sentiment: 5
       };
    }

    // Default Commentary Mode
    const prompt = `
You are two distinct AI cricket commentators reacting to this exact live ball event:
Event: ${commentaryContext}

Provide two separate commentaries:
1. Harsha Bhogle style (Analytical, poetic, respectful)
2. GenZ style (Using modern slang like 'bro', 'no cap', 'fr', 'lit')

Also provide a sentiment score from 1-10 on how exciting the event is (10 being most exciting).

Format EXACTLY like this:
HARSHA: <harsha text>
GENZ: <genz text>
SENTIMENT: <number>
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    let harsha = "What a delivery...";
    let genz = "Bro that was wild fr 💀";
    let sentiment = 5;

    try {
      harsha = text.split('HARSHA:')[1].split('GENZ:')[0].trim();
      genz = text.split('GENZ:')[1].split('SENTIMENT:')[0].trim();
      sentiment = parseInt(text.split('SENTIMENT:')[1].trim());
    } catch (e) {
      console.error("Failed to parse Gemini response strictly:", e);
      harsha = text; 
      genz = text;
    }

    return {
      harshaCommentary: harsha,
      genZCommentary: genz,
      sentiment: isNaN(sentiment) ? 5 : sentiment
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      harshaCommentary: "[AI Error] " + commentaryContext,
      genZCommentary: "[AI Error] " + commentaryContext,
      sentiment: 5
    };
  }
}
