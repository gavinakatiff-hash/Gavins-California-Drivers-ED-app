(function (global) {
  'use strict';

  const AdForge = (global.AdForge = global.AdForge || {});
  const STORAGE_KEY = 'adforge_ai_settings_v1';

  const DEFAULTS = {
    provider: 'local',
    apiKey: '',
    model: '',
    endpoint: 'https://ai-gateway.vercel.sh/v1/chat/completions'
  };

  const DEFAULT_MODELS = {
    gemini: 'gemini-2.5-flash',
    openai: 'gpt-4o-mini',
    vercel: 'openai/gpt-4o-mini'
  };

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULTS };
    }
  }

  function saveSettings(settings) {
    const merged = { ...DEFAULTS, ...settings };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota issues
    }
    return merged;
  }

  function isLiveConfigured(settings) {
    const s = settings || getSettings();
    return s.provider !== 'local' && Boolean(s.apiKey && s.apiKey.trim());
  }

  function buildSystemPrompt() {
    return [
      'You are an award-winning performance marketing director and creative copywriter.',
      'Given a business prompt, goal, tone, and optional style, output ONLY valid JSON (no markdown fences, no commentary) matching this exact schema:',
      '{',
      '  "brand": "Short Brand Name",',
      '  "url": "branddomain.com",',
      '  "concepts": [',
      '    {',
      '      "id": "direct-offer",',
      '      "label": "Direct Offer",',
      '      "tag": "Conversion",',
      '      "badge": "SHORT UPPERCASE OFFER PILL (<=32 chars)",',
      '      "headline": "Punchy visual ad headline (<=52 chars)",',
      '      "subhead": "Compelling 1-sentence subheadline (<=115 chars)",',
      '      "cta": "2-4 word CTA button",',
      '      "theme": "kinetic|editorial|tech|artisan|neon",',
      '      "musicVibe": "upbeat|lofi|tech|warm",',
      '      "benefits": ["Short benefit 1", "Short benefit 2", "Short benefit 3"],',
      '      "proofQuote": "Short 1-sentence 5-star customer proof quote",',
      '      "palette": { "bg": "#hex", "accent": "#hex", "text": "#hex", "muted": "#hex" },',
      '      "copy": {',
      '        "meta": { "primaryText": "multi-line engaging post", "headline": "<=40 chars", "description": "<=55 chars", "cta": "CTA", "hashtags": ["#tag1","#tag2","#tag3","#tag4"] },',
      '        "google": { "headlines": ["<=30 chars","<=30 chars","<=30 chars"], "descriptions": ["<=90 chars","<=90 chars"], "displayUrl": "domain.com/offer" },',
      '        "linkedin": { "intro": "professional hook & body", "headline": "<=70 chars", "cta": "CTA" },',
      '        "x": { "post": "<=275 chars punchy post" },',
      '        "targeting": { "audiences": ["Audience 1","Audience 2","Audience 3"], "location": "Geo recommendation", "budgetTip": "Actionable starter budget tip" }',
      '      },',
      '      "video": {',
      '        "musicNote": "Music genre, BPM, and editing rhythm note",',
      '        "scripts": {',
      '          "15": [ { "time": "0-3s", "duration": 3, "beat": "Hook", "visual": "...", "overlay": "<=40 chars", "voiceover": "..." } ],',
      '          "30": [ { "time": "0-3s", "duration": 3, "beat": "Hook", "visual": "...", "overlay": "<=40 chars", "voiceover": "..." } ]',
      '        }',
      '      }',
      '    }',
      '  ]',
      '}',
      'Always return exactly 3 distinct creative concepts: (1) Direct Offer / Conversion, (2) Problem -> Solution Thumb-Stopper, (3) Social Proof / Aspirational.',
      'Ensure color palettes have high contrast between bg and text. Keep 15s scripts to 4 scenes totaling 15s and 30s scripts to 5 scenes totaling 30s.'
    ].join('\n');
  }

  function extractJson(rawText) {
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      throw new Error('Could not parse JSON from AI response.');
    }
  }

  async function callGemini(settings, userPrompt) {
    const model = settings.model || DEFAULT_MODELS.gemini;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.85,
          responseMimeType: 'application/json'
        }
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini error (${res.status}): ${errText.slice(0, 160)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned an empty response.');
    return extractJson(text);
  }

  async function callOpenAICompatible(settings, userPrompt) {
    const isVercel = settings.provider === 'vercel';
    const endpoint = isVercel
      ? (settings.endpoint || DEFAULTS.endpoint)
      : 'https://api.openai.com/v1/chat/completions';
    const model = settings.model || (isVercel ? DEFAULT_MODELS.vercel : DEFAULT_MODELS.openai);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.85,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`${isVercel ? 'Vercel AI Gateway' : 'OpenAI'} error (${res.status}): ${errText.slice(0, 160)}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Provider returned an empty response.');
    return extractJson(text);
  }

  function mergeWithFallback(aiJson, fallbackCampaign, providerName) {
    if (!aiJson || !Array.isArray(aiJson.concepts) || aiJson.concepts.length === 0) {
      return fallbackCampaign;
    }

    const brand = aiJson.brand || fallbackCampaign.brand;
    const url = aiJson.url || fallbackCampaign.url;

    const mergedConcepts = fallbackCampaign.concepts.map((fb, idx) => {
      const src = aiJson.concepts[idx] || aiJson.concepts[0];
      if (!src) return fb;
      return {
        ...fb,
        id: src.id || fb.id,
        label: src.label || fb.label,
        tag: src.tag || fb.tag,
        brand,
        url,
        badge: src.badge || fb.badge,
        headline: src.headline || fb.headline,
        subhead: src.subhead || fb.subhead,
        cta: src.cta || fb.cta,
        theme: ['kinetic', 'editorial', 'tech', 'artisan', 'neon'].includes(src.theme) ? src.theme : fb.theme,
        musicVibe: ['upbeat', 'lofi', 'tech', 'warm', 'mute'].includes(src.musicVibe) ? src.musicVibe : fb.musicVibe,
        benefits: Array.isArray(src.benefits) && src.benefits.length ? src.benefits.slice(0, 3) : fb.benefits,
        proofQuote: src.proofQuote || fb.proofQuote,
        palette: src.palette && src.palette.bg && src.palette.accent && src.palette.text
          ? { muted: fb.palette.muted, ...src.palette }
          : fb.palette,
        copy: {
          meta: { ...fb.copy.meta, ...(src.copy?.meta || {}) },
          google: {
            headlines: Array.isArray(src.copy?.google?.headlines) && src.copy.google.headlines.length ? src.copy.google.headlines.slice(0, 3) : fb.copy.google.headlines,
            descriptions: Array.isArray(src.copy?.google?.descriptions) && src.copy.google.descriptions.length ? src.copy.google.descriptions.slice(0, 2) : fb.copy.google.descriptions,
            displayUrl: src.copy?.google?.displayUrl || fb.copy.google.displayUrl
          },
          linkedin: { ...fb.copy.linkedin, ...(src.copy?.linkedin || {}) },
          x: { ...fb.copy.x, ...(src.copy?.x || {}) },
          targeting: { ...fb.copy.targeting, ...(src.copy?.targeting || {}) }
        },
        video: {
          musicNote: src.video?.musicNote || fb.video.musicNote,
          scripts: {
            15: Array.isArray(src.video?.scripts?.['15']) && src.video.scripts['15'].length ? src.video.scripts['15'] : fb.video.scripts[15],
            30: Array.isArray(src.video?.scripts?.['30']) && src.video.scripts['30'].length ? src.video.scripts['30'] : fb.video.scripts[30]
          }
        }
      };
    });

    return {
      ...fallbackCampaign,
      source: providerName,
      brand,
      url,
      concepts: mergedConcepts
    };
  }

  async function generateCampaign(options) {
    const fallback = AdForge.Engine.generateCampaign(options);
    const settings = getSettings();

    if (!isLiveConfigured(settings)) {
      return { campaign: fallback, warning: null };
    }

    const userPrompt = [
      `Business Prompt: ${options.prompt}`,
      `Campaign Goal: ${options.goal}`,
      `Tone of Voice: ${options.tone}`,
      options.style && options.style !== 'auto' ? `Preferred Visual Layout: ${options.style}` : 'Visual Layout: Choose the best match for the brand.'
    ].join('\n');

    try {
      let aiJson;
      let label;
      if (settings.provider === 'gemini') {
        aiJson = await callGemini(settings, userPrompt);
        label = `Gemini (${settings.model || DEFAULT_MODELS.gemini})`;
      } else {
        aiJson = await callOpenAICompatible(settings, userPrompt);
        label = settings.provider === 'vercel'
          ? `Vercel AI Gateway`
          : `OpenAI (${settings.model || DEFAULT_MODELS.openai})`;
      }
      const campaign = mergeWithFallback(aiJson, fallback, label);
      return { campaign, warning: null };
    } catch (err) {
      return {
        campaign: fallback,
        warning: `Live AI fell back to Instant Mode: ${err.message}`
      };
    }
  }

  async function generateBackgroundVisual(promptText) {
    const settings = getSettings();
    if (!isLiveConfigured(settings) || settings.provider !== 'openai') {
      throw new Error('AI image generation requires OpenAI mode in AI Settings.');
    }
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: `Clean, studio-lit commercial advertising photography background for: ${promptText}. Minimal negative space for typography, no text or words in the image, high-end art direction.`,
        n: 1,
        size: '1024x1024',
        response_format: 'b64_json'
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Image generation failed (${res.status}): ${errText.slice(0, 140)}`);
    }
    const data = await res.json();
    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) throw new Error('No image returned by OpenAI.');
    return `data:image/png;base64,${b64}`;
  }

  AdForge.AI = {
    DEFAULT_MODELS,
    getSettings,
    saveSettings,
    isLiveConfigured,
    generateCampaign,
    generateBackgroundVisual
  };
})(window);
