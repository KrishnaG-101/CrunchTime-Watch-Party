const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: 'gemini-2.0-flash',
});

/**
 * Trigger Gemini Analysis on a cricket event.
 * @param {string} eventType - 'WICKET_EVENT' | 'BIG_HIT_EVENT' | 'TIMEOUT_EVENT' | 'TRIVIA_EVENT'
 * @param {string} commentaryContext - Context string (e.g., last few balls or current match state)
 * @returns {Promise<Object>} Contains relevant AI responses based on the event type.
 */
async function triggerGeminiAnalysis(eventType, commentaryContext) {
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
      return { type: 'TIMEOUT', content: timeoutRes.response.text().trim() };
    }

    if (eventType === 'TRIVIA_EVENT') {
      const triviaPrompt = `
You are an AI hosting a live IPL Watch Party. The match is ongoing.
Current Match State:
${commentaryContext}

Generate a short, engaging multiple-choice trivia question or a 'predict the next ball' poll based on the current match situation.
Format as JSON with keys: question, options (array of strings).
`;
      const triviaRes = await model.generateContent(triviaPrompt);
      let content = triviaRes.response.text().trim();
      // attempt to clean JSON if wrapped in markdown
      if (content.startsWith('\`\`\`json')) {
        content = content.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      } else if (content.startsWith('\`\`\`')) {
        content = content.replace(/\`\`\`/g, '').trim();
      }
      return { type: 'TRIVIA', content: JSON.parse(content) };
    }

    // Default for WICKET_EVENT, BIG_HIT_EVENT, etc.
    // 1. Harsha Mode Prompt
    const harshaPrompt = `
You are Harsha Bhogle commenting on a live IPL match. A ${eventType.replace('_', ' ')} just occurred.
Context from the last few balls:
${commentaryContext}

Analyze this event. Use sophisticated vocabulary, profound cricketing metaphors, and a touch of philosophy. Keep it under 3 sentences. Do not use hashtags.
`;

    // 2. GenZ Mode Prompt
    const genzPrompt = `
You are a GenZ cricket fan watching the IPL. A ${eventType.replace('_', ' ')} just occurred.
Context from the last few balls:
${commentaryContext}

${eventType === 'WICKET_EVENT' ? 'Roast the batsman who just got out.' : 'Hype up the event.'}
Use 2026 brain-rot slang (skibidi, rizz, L-take, W-rizz, ratio, etc.). Be extremely funny, viral, and chaotic. Keep it under 3 sentences.
`;

    // 3. Sentiment Analysis Prompt
    const sentimentPrompt = `
Analyze the vibe and intensity of this cricket event:
${eventType}
Context: ${commentaryContext}

Rate the current "Vibe" or sentiment of the match on a scale of 1 to 10.
1 = Chilled, boring, slow (🧊)
10 = Absolute fire, high intensity, crazy (🔥)

Respond with ONLY A SINGLE NUMBER from 1 to 10.
`;

    // Fire all requests in parallel
    const [harshaRes, genzRes, sentimentRes] = await Promise.all([
      model.generateContent(harshaPrompt),
      model.generateContent(genzPrompt),
      model.generateContent(sentimentPrompt),
    ]);

    const harshaCommentary = harshaRes.response.text().trim();
    const genZCommentary = genzRes.response.text().trim();

    // Parse sentiment
    const sentimentRaw = sentimentRes.response.text().trim();
    let sentiment = parseInt(sentimentRaw, 10);
    if (isNaN(sentiment) || sentiment < 1 || sentiment > 10) {
      sentiment = 5; // fallback
    }

    return {
      type: 'COMMENTARY',
      harshaCommentary,
      genZCommentary,
      sentiment
    };
  } catch (error) {
    console.error("Gemini AI API Error:", error);
    return {
      type: 'ERROR',
      harshaCommentary: "A brilliant piece of cricket.",
      genZCommentary: "bruh moment.",
      sentiment: 5
    };
  }
}

module.exports = {
  triggerGeminiAnalysis
};
