(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});
  const POLLINATIONS_DIRECT = 'https://text.pollinations.ai/openai';

  const CREATIVE_ANGLES = [
    'Start mid-conversation with a genuinely curious question about how the product works.',
    'Start with one person amazed at a real result they just saw on the spot.',
    'Start with a relatable everyday frustration that the product solves right in front of them.',
    'Start with playful skepticism that immediately flips into excitement once they hear what it does.',
    'Start with a candid, unscripted-feeling friend-to-friend recommendation.',
    'Start right in the middle of using the product and explaining why it saves so much hassle.'
  ];

  const VALID_VOICES = new Set(['ava', 'andrew', 'emma', 'brian']);

  function buildSystemPrompt(durationSec, defaultVoice, seed) {
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const wordTarget = durationSec === 10 ? '22-28' : durationSec === 30 ? '68-82' : '135-155';
    const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
    const angleHint = CREATIVE_ANGLES[seed % CREATIVE_ANGLES.length];

    return [
      'You are an elite commercial film director and dialogue writer.',
      'Turn the user request into a fresh, natural, 100% prompt-faithful English video ad storyboard in STRICT JSON (no markdown fences, no commentary).',
      '',
      'STRICT RULES:',
      '1. NEVER read, echo, or quote meta-prompt directions aloud (NEVER say "a scene with two people talking" or copy the user prompt sentence verbatim into spoken narration). Rewrite everything into natural spoken human speech!',
      '2. CLEARLY EXPLAIN WHAT THE APP/PRODUCT/BUSINESS ACTUALLY DOES in concrete, specific everyday English so a viewer immediately understands how it works and why they want it.',
      '3. CREATIVE VARIETY: ' + angleHint + ' NEVER use tired hooks like "Looking for something better?", "Stop scrolling!", "Have you tried X yet?", or "No gimmicks, no compromises".',
      '4. MULTI-PERSON DIALOGUE: If the prompt mentions 2 people, 2 ppl, two friends, 2 guys, 2 girls, coworkers, talking, chatting, conversation, interview, or skit, set isDialogue=true and write a REAL back-and-forth conversation alternating two speakers! Match voice gender: use "ava" and "emma" for women, "andrew" and "brian" for men ("2 guys" -> "andrew" & "brian"; "2 girls/women" -> "ava" & "emma"; mixed -> "ava" & "andrew"). Pick fresh natural first names.',
      '5. LITERAL VISUALS: Describe consistent visual appearance (age, hair, outfit) for the exact people and setting in the prompt, and repeat that appearance across every scene imagePrompt from varied cinematic angles (two-shot, over-the-shoulder, close-up reaction, looking at phone/product together). End every imagePrompt with ", candid 35mm commercial film still, natural lighting, no text or words in image".',
      '6. PACING: Return EXACTLY ' + sceneCount + ' scenes totaling ' + durationSec + 's (~' + perSceneSec + 's each), ' + wordTarget + ' total spoken words. Set isCta=true ONLY on the final scene.',
      '',
      'JSON SCHEMA:',
      '{"brand":"Exact Name","cta":"2-4 words","offerBadge":"short or empty","accentColor":"#hex","caption":"social caption + 4 hashtags","isDialogue":true/false,"scenes":[{"beat":"short label","speaker":"Name","voice":"ava|andrew|emma|brian","duration":' + perSceneSec + ',"headline":"short CTA line","narration":"natural spoken English line","imagePrompt":"vivid 35mm film still prompt","keywords":"2-3 photo keywords","motion":"zoom-in|zoom-out|pan-right|pan-left","isCta":false}]}'
    ].join('\n');
  }

  function normalizePlan(plan, { prompt, durationSec, aspectRatio, defaultVoice }) {
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
    const accent = /^#[0-9a-fA-F]{6}$/.test(plan.accentColor || '') ? plan.accentColor : '#6366f1';

    return {
      prompt,
      brand: String(plan.brand || 'Featured').slice(0, 36),
      cta: String(plan.cta || 'Try It Now').slice(0, 28),
      offerBadge: String(plan.offerBadge || '').slice(0, 40),
      aspectRatio,
      durationSec,
      isDialogue: Boolean(plan.isDialogue),
      palette: { bg: '#0f172a', accent, text: '#ffffff' },
      caption: String(plan.caption || `${plan.brand || 'Check this out'} — try it today! #SmallBusiness #Reels`),
      scenes: plan.scenes.slice(0, sceneCount).map((s, idx, arr) => ({
        beat: String(s.beat || `Scene ${idx + 1}`).slice(0, 32),
        speaker: String(s.speaker || (plan.isDialogue ? (idx % 2 === 0 ? 'Chloe' : 'Marcus') : 'Narrator')).slice(0, 20),
        voice: VALID_VOICES.has(String(s.voice || '').toLowerCase()) ? String(s.voice).toLowerCase() : defaultVoice,
        duration: Math.max(2.2, Math.min(12, Number(s.duration) || perSceneSec)),
        headline: String(s.headline || plan.brand || '').slice(0, 54),
        narration: String(s.narration || '').replace(/\s+/g, ' ').trim(),
        imagePrompt: String(s.imagePrompt || prompt).trim(),
        keywords: String(s.keywords || 'two people talking').trim(),
        motion: ['zoom-in', 'zoom-out', 'pan-right', 'pan-left'].includes(s.motion)
          ? s.motion
          : ['zoom-in', 'pan-right', 'pan-left', 'zoom-out'][idx % 4],
        isCta: idx === arr.length - 1 ? true : Boolean(s.isCta)
      }))
    };
  }

  function parseJsonFromLlm(raw) {
    let cleaned = String(raw || '').trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }
    const s = cleaned.indexOf('{');
    const e = cleaned.lastIndexOf('}');
    if (s !== -1 && e > s) cleaned = cleaned.slice(s, e + 1);
    return JSON.parse(cleaned);
  }

  // Primary: Browser-direct free LLM (uses visitor's own residential IP so it never hits shared Vercel 402s!)
  async function generateAiPlanDirect({ prompt, durationSec, aspectRatio, voice, signal }) {
    const seed = Math.floor(Math.random() * 999999);
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const systemPrompt = buildSystemPrompt(durationSec, voice, seed);

    for (const modelName of ['openai-fast', 'openai']) {
      try {
        const res = await fetch(POLLINATIONS_DIRECT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: modelName,
            seed,
            temperature: 1.0,
            messages: [
              { role: 'system', content: systemPrompt },
              {
                role: 'user',
                content: `Variation #${seed}. Target length: ${durationSec}s (${sceneCount} scenes, ${aspectRatio}). Default solo voice: ${voice}.\n\nUser request: ${prompt}`
              }
            ]
          }),
          signal
        });
        if (!res.ok) continue;
        const json = await res.json();
        const content = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
        if (!content) continue;
        const parsed = parseJsonFromLlm(content);
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length) {
          return normalizePlan(parsed, { prompt, durationSec, aspectRatio, defaultVoice: voice });
        }
      } catch (err) {
        if (err.name === 'AbortError') throw err;
      }
    }
    return null;
  }

  // Smart Local Fallback (NEVER echoes the raw prompt verbatim, honors 2-person dialogues & randomizes hooks!)
  function buildSmartFallbackPlan({ prompt, durationSec, aspectRatio, voice }) {
    const raw = String(prompt || '').trim();
    const lower = raw.toLowerCase();
    const isDialogue = /\b(2\s*(?:ppl|people|friends|guys|girls|men|women|coworkers|buddies)|two\s*(?:people|friends|guys|girls|men|women|coworkers)|talking|chatting|conversation|dialogue|interview|skit|podcast)\b/i.test(raw);
    const twoGuys = /\b(2|two)\s*(guys|men|bros|dudes|boys)\b/i.test(raw);
    const twoWomen = /\b(2|two)\s*(girls|women|ladies|sisters)\b/i.test(raw);

    // Strip meta stage-direction phrases so they are NEVER spoken aloud!
    const strippedWhat = raw
      .replace(/^.*?\b(?:talking|chatting|conversation|discussing|speaking|scene)\s+(?:at\s+[^,]+?\s+)?(?:about|regarding|on)\s+/i, '')
      .replace(/^(?:make|create|generate|write)\s+(?:a|an|me\s+a)?\s*(?:\d+\s*(?:sec|second|min|minute)s?\s+)?(?:video\s+)?(?:ad|commercial|scene)\s+(?:for|about|with)?\s*/i, '')
      .replace(/\b(?:my|our)\s+(app|business|company|brand|product|service|tool|website)\s*/i, '$1 ')
      .trim();

    // Extract brand/app name if capitalized
    const brandMatch = strippedWhat.match(/\b([A-Z][A-Za-z0-9'&-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&-]+){0,2})\b/);
    const skip = new Set(['Make', 'Create', 'Two', 'My', 'Our', 'The', 'This', 'That', 'Scene', 'Video', 'App']);
    const brand = (brandMatch && !skip.has(brandMatch[1].split(' ')[0])) ? brandMatch[1] : 'this app';

    // Extract what it actually DOES (after "that", "which", "where", "to help", "lets")
    const doesMatch = strippedWhat.match(/\b(?:that|which|where|it)\s+([^.!?]{8,120})/i);
    const whatItDoes = doesMatch ? doesMatch[1].replace(/\byou\b/gi, 'you').trim() : strippedWhat.slice(0, 95);

    // Extract setting if mentioned (coffee shop, gym, office, park, kitchen, car, etc.)
    const settingMatch = lower.match(/\b(?:at|in)\s+(?:a|an|the)?\s*(coffee shop|cafe|gym|office|kitchen|park|car|living room|studio|bakery|restaurant|bar|store)\b/);
    const setting = settingMatch ? `in a sunlit ${settingMatch[1]}` : 'in a bright modern space';

    const photoSuffix = 'candid 35mm commercial film still, natural lighting, shallow depth of field, authentic expressions, no text or words in image';

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    if (isDialogue) {
      const pair = twoGuys
        ? { n1: 'Marcus', v1: 'andrew', n2: 'Devon', v2: 'brian', desc: 'two friendly men in their late 20s in casual streetwear' }
        : twoWomen
        ? { n1: 'Chloe', v1: 'ava', n2: 'Hannah', v2: 'emma', desc: 'two friendly women in their late 20s in modern casual outfits' }
        : { n1: 'Chloe', v1: 'ava', n2: 'Marcus', v2: 'andrew', desc: 'a friendly woman in a warm knit sweater and a man in a casual denim jacket' };

      const openers = [
        `Wait, how did you pull that off so fast?`,
        `Hold on — what are you using on your phone right now?`,
        `Okay, I have to ask. What's the secret?`
      ];
      const reactions = [
        `Wait, seriously? It actually ${whatItDoes}?`,
        `No way — so it really handles all of that automatically?`,
        `That's huge. I've been wasting way too much time doing that manually.`
      ];
      const closers = [
        `Try ${brand} yourself today — tap the link below!`,
        `Check out ${brand} right now and see how fast it works!`,
        `Go try ${brand} today — link is right below!`
      ];

      const fullPool = [
        {
          beat: 'Curiosity Hook',
          speaker: pair.n1,
          voice: pair.v1,
          narration: pick(openers),
          imagePrompt: `Two-shot of ${pair.desc} talking animatedly ${setting}, ${pair.n1} leaning in curiously, ${photoSuffix}`
        },
        {
          beat: 'What It Does',
          speaker: pair.n2,
          voice: pair.v2,
          narration: `It's ${brand}. Basically, it ${whatItDoes}.`,
          imagePrompt: `Over-the-shoulder shot of ${pair.desc} ${setting}, ${pair.n2} smiling and showing a smartphone screen while explaining, ${photoSuffix}`
        },
        {
          beat: 'Reaction',
          speaker: pair.n1,
          voice: pair.v1,
          narration: pick(reactions),
          imagePrompt: `Close-up reaction shot of ${pair.desc} ${setting}, genuine surprised smile as they look closely together, ${photoSuffix}`
        },
        {
          beat: 'How Easy It Is',
          speaker: pair.n2,
          voice: pair.v2,
          narration: `Yeah! Zero complicated setup — you open ${brand}, put in what you need, and it does the heavy lifting in seconds.`,
          imagePrompt: `Medium side-by-side shot of ${pair.desc} ${setting}, both laughing and nodding enthusiastically while talking, ${photoSuffix}`
        },
        {
          beat: 'Why It Matters',
          speaker: pair.n1,
          voice: pair.v1,
          narration: `Honestly, that saves hours every single week. Send me the link right now.`,
          imagePrompt: `Candid two-shot of ${pair.desc} ${setting}, ${pair.n1} pulling out a phone with an excited smile, ${photoSuffix}`
        },
        {
          beat: 'Call to Action',
          speaker: pair.n2,
          voice: pair.v2,
          narration: pick(closers),
          imagePrompt: `Warm closing two-shot of ${pair.desc} smiling directly toward camera ${setting}, energetic upbeat commercial ending, ${photoSuffix}`,
          isCta: true
        }
      ];

      const chosen = durationSec === 10
        ? [fullPool[0], fullPool[1], fullPool[5]]
        : durationSec === 30
        ? fullPool
        : [...fullPool.slice(0, 5), {
            beat: 'Real Benefit',
            speaker: pair.n2,
            voice: pair.v2,
            narration: `The best part is anyone can use it right away without hiring a team or learning complicated tools.`,
            imagePrompt: `Warm candid shot of ${pair.desc} chatting comfortably ${setting}, natural gestures, ${photoSuffix}`
          }, {
            beat: 'Proof',
            speaker: pair.n1,
            voice: pair.v1,
            narration: `I'm already hooked. Every small business owner needs to know about ${brand}.`,
            imagePrompt: `Close-up of ${pair.desc} smiling warmly together ${setting}, golden natural light, ${photoSuffix}`
          }, fullPool[5]];

      const perSec = Number((durationSec / chosen.length).toFixed(1));
      return normalizePlan(
        {
          brand: brand === 'this app' ? 'Quick Create' : brand,
          cta: 'Try It Now',
          offerBadge: '',
          accentColor: '#6366f1',
          caption: `${brand === 'this app' ? 'Check this out' : brand} — ${whatItDoes}.\n\n#SmallBusiness #Reels #TikTok`,
          isDialogue: true,
          scenes: chosen.map((s, idx) => ({
            ...s,
            duration: perSec,
            headline: idx === chosen.length - 1 ? `Try ${brand === 'this app' ? 'It' : brand} Today` : '',
            keywords: 'two friends talking cafe',
            motion: ['zoom-in', 'pan-right', 'pan-left', 'zoom-out'][idx % 4]
          }))
        },
        { prompt: raw, durationSec, aspectRatio, defaultVoice: voice }
      );
    }

    // Solo narrator fallback (randomized hooks, never verbatim echo)
    const soloHooks = [
      `Here is the fastest way to upgrade your workflow with ${brand}.`,
      `Ever wish there was an easier way? Meet ${brand}.`,
      `Let me show you why everyone is switching to ${brand}.`
    ];
    const soloScenes = [
      {
        beat: 'Hook',
        speaker: 'Narrator',
        voice,
        narration: pick(soloHooks),
        imagePrompt: `Smiling authentic person ${setting} introducing ${brand}, ${photoSuffix}`
      },
      {
        beat: 'How It Works',
        speaker: 'Narrator',
        voice,
        narration: `${brand} makes it effortless because it ${whatItDoes}.`,
        imagePrompt: `Real smiling person actively using ${brand} ${setting}, candid action shot, ${photoSuffix}`
      },
      {
        beat: 'Call to Action',
        speaker: 'Narrator',
        voice,
        narration: `Try ${brand} today — tap the link below to get started!`,
        imagePrompt: `Confident happy person smiling at camera ${setting}, bright commercial closing shot, ${photoSuffix}`,
        isCta: true
      }
    ];

    const perSec = Number((durationSec / soloScenes.length).toFixed(1));
    return normalizePlan(
      {
        brand: brand === 'this app' ? 'Featured' : brand,
        cta: 'Try It Now',
        offerBadge: '',
        accentColor: '#6366f1',
        caption: `${brand} — ${whatItDoes}.\n\n#SmallBusiness #Reels #TikTok`,
        isDialogue: false,
        scenes: soloScenes.map((s, idx) => ({
          ...s,
          duration: perSec,
          headline: idx === soloScenes.length - 1 ? `Try ${brand} Today` : '',
          keywords: 'happy business owner smiling',
          motion: ['zoom-in', 'pan-right', 'zoom-out'][idx % 3]
        }))
      },
      { prompt: raw, durationSec, aspectRatio, defaultVoice: voice }
    );
  }

  QuickCreate.Director = {
    generateAiPlanDirect,
    buildSmartFallbackPlan
  };
})(window);
