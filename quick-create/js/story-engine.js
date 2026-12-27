(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});
  const POLLINATIONS_DIRECT = 'https://text.pollinations.ai/openai';

  const VALID_VOICES = new Set(['ava', 'andrew', 'emma', 'brian']);
  const VALID_SETTINGS = new Set(['cafe', 'gym', 'office', 'bakery', 'outdoor', 'studio']);
  const VALID_SHOTS = new Set(['two-shot', 'speaker-closeup', 'phone-demo', 'cta-finale']);
  const VALID_EMOTIONS = new Set(['happy', 'curious', 'surprised', 'excited', 'thinking']);

  const ANGLES = [
    'Open mid-conversation with a genuine, curious question about how the product actually works.',
    'Open with one person impressed by seeing the product work live on a phone screen.',
    'Open with a relatable everyday frustration that the other person solves immediately.',
    'Open with playful skepticism that turns into excitement once the concrete features are explained.',
    'Open with a casual, authentic friend-to-friend recommendation.'
  ];

  // Clean character visual presets so characters always look stylish, distinct & harmonious
  const CHARACTER_STYLES = {
    ava: { skin: '#f1c29b', hair: '#2c1e18', hairStyle: 'long', shirt: '#6366f1', accent: '#a5b4fc' },
    emma: { skin: '#e8b08a', hair: '#7c3f1d', hairStyle: 'bob', shirt: '#ec4899', accent: '#fbcfe8' },
    andrew: { skin: '#d99b72', hair: '#1e1b18', hairStyle: 'short', shirt: '#0ea5e9', accent: '#bae6fd' },
    brian: { skin: '#8d5524', hair: '#161412', hairStyle: 'fade', shirt: '#10b981', accent: '#a7f3d0' }
  };

  function detectSetting(prompt) {
    const l = String(prompt || '').toLowerCase();
    if (/\b(coffee|cafe|latte|barista|cold brew|espresso|tea|matcha)\b/.test(l)) return 'cafe';
    if (/\b(gym|workout|fitness|pilates|yoga|hiit|lift|reps|protein|trainer|coach)\b/.test(l)) return 'gym';
    if (/\b(bakery|croissant|bread|cake|kitchen|cook|chef|restaurant|pizza|burger|food)\b/.test(l)) return 'bakery';
    if (/\b(park|outside|outdoor|street|walk|run|beach|travel|car|yard)\b/.test(l)) return 'outdoor';
    if (/\b(office|work|coworker|desk|meeting|startup|team|saas|laptop|app|software|website)\b/.test(l)) return 'office';
    return 'studio';
  }

  function buildSystemPrompt(durationSec, defaultVoice, seed) {
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const wordTarget = durationSec === 10 ? '22-30' : durationSec === 30 ? '70-85' : '140-165';
    const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
    const angle = ANGLES[seed % ANGLES.length];

    return [
      'You are a creative director for an animated explainer & social commercial studio.',
      'Turn the user request into a vivid, natural, 100% prompt-faithful English animated commercial script in STRICT JSON (no markdown fences).',
      '',
      'STRICT RULES:',
      '1. NEVER echo or quote the user prompt directions aloud (NEVER say "a scene with 2 people talking" or read the prompt verbatim). Write 100% natural spoken American English.',
      '2. ACTUALLY EXPLAIN WHAT THE PRODUCT/APP/BUSINESS DOES in clear, concrete, everyday speech using every specific feature or detail from the prompt. ZERO generic clichés ("Looking for something better?", "Stop scrolling!", "No gimmicks", "Made with real care").',
      '3. CREATIVE VARIETY: ' + angle,
      '4. CAST & DIALOGUE: If the prompt mentions 2 people / 2 ppl / two friends / 2 guys / 2 girls / coworkers / talking / chatting / conversation / interview / skit, set isDialogue=true and create 2 characters in "cast" (voice1 and voice2 from ava/emma for women, andrew/brian for men — e.g., "2 guys" -> andrew & brian; "2 women" -> ava & emma; default 2 people -> ava & andrew). Alternate speakerIdx (0 and 1) naturally across scenes!',
      '5. If solo (no 2 people requested), set isDialogue=false, put 1 character in "cast" using voice "' + defaultVoice + '", and use speakerIdx=0 for all scenes.',
      '6. LIVE PRODUCT DEMO MOCKUP: Fill "appDemo" with 3 short, specific, concrete steps/features of what the user\'s app/business actually does (max 34 chars each) and a punchy "demoTitle" (max 24 chars) so the animated phone/card mockup on screen visually demonstrates their actual product!',
      '7. CAMERA SHOTS: Mix shots naturally: "two-shot" (both talking), "speaker-closeup" (active speaker close-up), "phone-demo" (character beside live animated mockup of the app/product), and "cta-finale" (final scene ONLY).',
      '8. PACING: Return EXACTLY ' + sceneCount + ' scenes totaling ' + durationSec + 's (~' + perSceneSec + 's each), ' + wordTarget + ' total spoken words.',
      '',
      'JSON SCHEMA:',
      '{"brand":"Exact Brand/App Name","setting":"cafe|gym|office|bakery|outdoor|studio","accentColor":"#hex","cta":"2-4 word CTA","offerBadge":"short offer or empty","caption":"social post caption + 4 hashtags","isDialogue":true/false,"cast":[{"name":"First Name","voice":"ava|andrew|emma|brian"}],"appDemo":{"demoTitle":"What app does","steps":["Concrete step 1","Concrete step 2","Concrete step 3"]},"scenes":[{"beat":"short beat","speakerIdx":0,"emotion":"happy|curious|surprised|excited|thinking","shot":"two-shot|speaker-closeup|phone-demo|cta-finale","demoStepIdx":0,"duration":' + perSceneSec + ',"narration":"Exact natural spoken English line"}]}'
    ].join('\n');
  }

  function parseJsonLoose(raw) {
    let s = String(raw || '').trim();
    if (s.startsWith('```')) {
      s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }
    const i = s.indexOf('{');
    const j = s.lastIndexOf('}');
    if (i !== -1 && j > i) s = s.slice(i, j + 1);
    return JSON.parse(s);
  }

  function normalizePlan(rawPlan, { prompt, durationSec, aspectRatio, defaultVoice }) {
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
    const accent = /^#[0-9a-fA-F]{6}$/.test(rawPlan.accentColor || '') ? rawPlan.accentColor : '#6366f1';
    const isDialogue = Boolean(rawPlan.isDialogue);

    // Normalize cast (1 or 2 characters with distinct visual palettes)
    let cast = Array.isArray(rawPlan.cast) && rawPlan.cast.length ? rawPlan.cast.slice(0, isDialogue ? 2 : 1) : [];
    if (isDialogue && cast.length < 2) {
      cast = [
        { name: 'Chloe', voice: 'ava' },
        { name: 'Marcus', voice: 'andrew' }
      ];
    } else if (!cast.length) {
      cast = [{ name: defaultVoice === 'andrew' ? 'Marcus' : 'Chloe', voice: defaultVoice }];
    }

    cast = cast.map((member, idx) => {
      const v = VALID_VOICES.has(String(member.voice || '').toLowerCase())
        ? String(member.voice).toLowerCase()
        : (idx === 0 ? defaultVoice : (defaultVoice === 'andrew' ? 'brian' : 'andrew'));
      const style = CHARACTER_STYLES[v] || CHARACTER_STYLES.ava;
      return {
        name: String(member.name || (idx === 0 ? 'Chloe' : 'Marcus')).slice(0, 16),
        voice: v,
        ...style
      };
    });

    const setting = VALID_SETTINGS.has(rawPlan.setting) ? rawPlan.setting : detectSetting(prompt);
    const appDemo = {
      demoTitle: String((rawPlan.appDemo && rawPlan.appDemo.demoTitle) || rawPlan.brand || 'Live Demo').slice(0, 26),
      steps: Array.isArray(rawPlan.appDemo && rawPlan.appDemo.steps) && rawPlan.appDemo.steps.length
        ? rawPlan.appDemo.steps.slice(0, 3).map((x) => String(x).slice(0, 40))
        : ['Type what you need', 'Instant smart results', 'Ready to share today']
    };

    const rawScenes = Array.isArray(rawPlan.scenes)
      ? rawPlan.scenes.filter((s) => s && String(s.narration || '').trim().length > 1).slice(0, sceneCount)
      : [];
    const scenes = rawScenes.map((s, idx, arr) => {
      const spIdx = isDialogue ? (Number(s.speakerIdx) === 1 ? 1 : 0) : 0;
      const member = cast[spIdx] || cast[0];
      const isLast = idx === arr.length - 1;
      let shot = VALID_SHOTS.has(s.shot) ? s.shot : (isLast ? 'cta-finale' : (idx === 1 || idx === 3 ? 'phone-demo' : (isDialogue ? 'two-shot' : 'speaker-closeup')));
      if (isLast) shot = 'cta-finale';
      if (!isDialogue && shot === 'two-shot') shot = 'speaker-closeup';

      return {
        beat: String(s.beat || `Scene ${idx + 1}`).slice(0, 28),
        speakerIdx: spIdx,
        speaker: member.name,
        voice: member.voice,
        emotion: VALID_EMOTIONS.has(s.emotion) ? s.emotion : 'happy',
        shot,
        demoStepIdx: Math.max(0, Math.min(2, Number(s.demoStepIdx) || (idx % 3))),
        duration: Math.max(2.2, Math.min(12, Number(s.duration) || perSceneSec)),
        narration: String(s.narration || '').replace(/\s+/g, ' ').trim(),
        isCta: isLast
      };
    });

    return {
      prompt,
      brand: String(rawPlan.brand || 'Featured').slice(0, 32),
      setting,
      accent,
      cta: String(rawPlan.cta || 'Try It Now').slice(0, 26),
      offerBadge: String(rawPlan.offerBadge || '').slice(0, 36),
      caption: String(rawPlan.caption || `${rawPlan.brand || 'Check this out'} — try it today! #SmallBusiness #Reels`),
      aspectRatio,
      durationSec,
      isDialogue,
      cast,
      appDemo,
      scenes
    };
  }

  async function generateWithFreeLlm({ prompt, durationSec, aspectRatio, voice, signal }) {
    const seed = Math.floor(Math.random() * 999999);
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const sysPrompt = buildSystemPrompt(durationSec, voice, seed);
    const userMsg = `Variation #${seed}. Length: ${durationSec}s (${sceneCount} scenes, ${aspectRatio}). Default solo voice: ${voice}.\n\nUser prompt: ${prompt}`;

    // 1. Browser-direct free LLM (visitor's own IP!)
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
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userMsg }
            ]
          }),
          signal
        });
        if (!res.ok) continue;
        const data = await res.json();
        const txt = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!txt) continue;
        const parsed = parseJsonLoose(txt);
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length) {
          return normalizePlan(parsed, { prompt, durationSec, aspectRatio, defaultVoice: voice });
        }
      } catch (err) {
        if (err.name === 'AbortError') throw err;
      }
    }

    // 2. Vercel server proxy fallback
    try {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'script', prompt, durationSec, aspectRatio, voice, seed }),
        signal
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.plan && Array.isArray(data.plan.scenes) && data.plan.scenes.length) {
          return normalizePlan(data.plan, { prompt, durationSec, aspectRatio, defaultVoice: voice });
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }

    return null;
  }

  function buildLocalFallback({ prompt, durationSec, aspectRatio, voice }) {
    const raw = String(prompt || '').trim();
    const isDialogue = /\b(2\s*(?:ppl|people|friends|guys|girls|men|women|coworkers|buddies)|two\s*(?:people|friends|guys|girls|men|women|coworkers)|talking|chatting|conversation|dialogue|interview|skit|podcast)\b/i.test(raw);
    const twoGuys = /\b(2|two)\s*(guys|men|bros|dudes|boys)\b/i.test(raw);
    const twoWomen = /\b(2|two)\s*(girls|women|ladies|sisters)\b/i.test(raw);

    const stripped = raw
      .replace(/^.*?\b(?:talking|chatting|conversation|discussing|speaking|scene)\s+(?:at\s+[^,]+?\s+)?(?:about|regarding|on)\s+/i, '')
      .replace(/^(?:make|create|generate|write)\s+(?:a|an|me\s+a)?\s*(?:\d+\s*(?:sec|second|min|minute)s?\s+)?(?:video\s+)?(?:ad|commercial|scene)\s+(?:for|about|with)?\s*/i, '')
      .trim();

    const skip = new Set(['Make', 'Create', 'Two', 'My', 'Our', 'The', 'This', 'That', 'Scene', 'Video', 'App', 'A', 'An']);
    const brandMatch = stripped.match(/\b([A-Z][A-Za-z0-9'&-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&-]+){0,2})\b/);
    const brand = brandMatch && !skip.has(brandMatch[1].split(' ')[0]) ? brandMatch[1] : 'Our App';

    const doesMatch = stripped.match(/\b(?:that|which|where|it)\s+([^.!?]{8,110})/i);
    const doesText = doesMatch ? doesMatch[1].trim() : stripped.slice(0, 90);
    const setting = detectSetting(raw);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const cast = isDialogue
      ? (twoGuys
          ? [{ name: 'Marcus', voice: 'andrew' }, { name: 'Devon', voice: 'brian' }]
          : twoWomen
          ? [{ name: 'Chloe', voice: 'ava' }, { name: 'Hannah', voice: 'emma' }]
          : [{ name: 'Chloe', voice: 'ava' }, { name: 'Marcus', voice: 'andrew' }])
      : [{ name: voice === 'andrew' ? 'Marcus' : 'Chloe', voice }];

    const demoSteps = [
      `Open ${brand} in seconds`,
      doesText.slice(0, 36),
      'Instant ready-to-use results'
    ];

    let scenes;
    if (isDialogue) {
      const pool = [
        { beat: 'Hook', speakerIdx: 0, emotion: 'curious', shot: 'two-shot', demoStepIdx: 0, narration: pick([`Wait, how did you finish that so fast?`, `Hold on — what app are you using right now?`, `Okay, seriously, how did you pull that off?`]) },
        { beat: 'Explain', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 1, narration: `It's called ${brand}. It literally ${doesText}.` },
        { beat: 'Reaction', speakerIdx: 0, emotion: 'surprised', shot: 'speaker-closeup', demoStepIdx: 1, narration: `Wait, really? You don't have to do all of that by hand anymore?` },
        { beat: 'Walkthrough', speakerIdx: 1, emotion: 'excited', shot: 'phone-demo', demoStepIdx: 2, narration: `Not at all! You just put in what you want, and ${brand} handles the whole thing automatically.` },
        { beat: 'Benefit', speakerIdx: 0, emotion: 'happy', shot: 'two-shot', demoStepIdx: 2, narration: `That saves so much time every single week. Send me the link right now!` },
        { beat: 'CTA', speakerIdx: 1, emotion: 'excited', shot: 'cta-finale', demoStepIdx: 2, narration: `Go try ${brand} for yourself today — tap the link below!` }
      ];
      scenes = durationSec === 10
        ? [pool[0], pool[1], pool[5]]
        : durationSec === 30
        ? pool
        : [...pool.slice(0, 5), { beat: 'Details', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: `There's zero learning curve, so anyone can jump in and get results on their first try.` }, { beat: 'Trust', speakerIdx: 0, emotion: 'excited', shot: 'two-shot', demoStepIdx: 2, narration: `I'm already sold. Every business owner needs to try ${brand}.` }, pool[5]];
    } else {
      const pool = [
        { beat: 'Hook', speakerIdx: 0, emotion: 'excited', shot: 'speaker-closeup', demoStepIdx: 0, narration: pick([`Here is a much faster way to get this done with ${brand}.`, `Let me show you how ${brand} saves you hours every week.`]) },
        { beat: 'Demo', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 1, narration: `${brand} makes everything simple because it ${doesText}.` },
        { beat: 'Ease', speakerIdx: 0, emotion: 'curious', shot: 'speaker-closeup', demoStepIdx: 1, narration: `Instead of spending hours figuring out complicated tools, you get clean results right away.` },
        { beat: 'Features', speakerIdx: 0, emotion: 'excited', shot: 'phone-demo', demoStepIdx: 2, narration: `Just open ${brand}, enter what you need, and watch everything come together in seconds.` },
        { beat: 'Results', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 2, narration: `People love how effortless ${brand} feels from their very first try.` },
        { beat: 'Why Switch', speakerIdx: 0, emotion: 'excited', shot: 'phone-demo', demoStepIdx: 0, narration: `Whether you are just getting started or scaling up, ${brand} keeps everything fast and simple.` },
        { beat: 'Trust', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 2, narration: `See why so many people are switching to ${brand} every single day.` },
        { beat: 'CTA', speakerIdx: 0, emotion: 'excited', shot: 'cta-finale', demoStepIdx: 2, narration: `Try ${brand} today — tap the link below to get started!` }
      ];
      scenes = durationSec === 10
        ? [pool[0], pool[1], pool[7]]
        : durationSec === 30
        ? [pool[0], pool[1], pool[2], pool[3], pool[4], pool[7]]
        : pool;
    }

    const perSec = Number((durationSec / scenes.length).toFixed(1));
    return normalizePlan(
      {
        brand,
        setting,
        accentColor: '#6366f1',
        cta: 'Try It Now',
        offerBadge: '',
        caption: `${brand} — ${doesText}.\n\n#SmallBusiness #Reels #TikTok`,
        isDialogue,
        cast,
        appDemo: { demoTitle: brand, steps: demoSteps },
        scenes: scenes.map((s) => ({ ...s, duration: perSec }))
      },
      { prompt: raw, durationSec, aspectRatio, defaultVoice: voice }
    );
  }

  async function createCommercialPlan(opts) {
    const aiPlan = await generateWithFreeLlm(opts);
    if (aiPlan) return { plan: aiPlan, source: 'ai' };
    return { plan: buildLocalFallback(opts), source: 'local' };
  }

  QuickCreate.StoryEngine = {
    createCommercialPlan,
    buildLocalFallback,
    normalizePlan
  };
})(window);
