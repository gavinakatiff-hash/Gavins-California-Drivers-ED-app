(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});

  const INDUSTRIES = [
    {
      id: 'coffee',
      keywords: ['coffee', 'cafe', 'espresso', 'latte', 'cold brew', 'roastery', 'barista', 'matcha', 'tea', 'boba'],
      stockTag: 'coffee barista',
      personRole: 'smiling friendly barista',
      customerScene: 'happy young professionals sipping iced coffee at a sunny cafe table',
      craftScene: 'barista pouring rich espresso and cold brew over crystal clear ice, close up',
      painPoint: 'tired of watered-down chain coffee that slows down your morning',
      proof: 'Loved by local coffee lovers every single morning',
      palette: { bg: '#1b130e', accent: '#f59e0b', text: '#fffbeb' }
    },
    {
      id: 'bakery',
      keywords: ['bakery', 'croissant', 'sourdough', 'pastry', 'bread', 'cake', 'cookie', 'donut', 'restaurant', 'pizza', 'burger', 'taco', 'food', 'bistro'],
      stockTag: 'bakery chef',
      personRole: 'warm smiling neighborhood baker in an apron',
      customerScene: 'happy friends smiling and enjoying fresh warm pastries together at a sunlit table',
      craftScene: 'baker pulling golden flaky croissants fresh out of a warm oven',
      painPoint: 'tired of stale, mass-produced food with zero flavor',
      proof: 'Baked fresh every morning and rated five stars by the neighborhood',
      palette: { bg: '#211510', accent: '#ea580c', text: '#fff7ed' }
    },
    {
      id: 'beauty',
      keywords: ['skincare', 'serum', 'beauty', 'glow', 'botanic', 'organic', 'hair', 'salon', 'spa', 'cosmetic', 'lotion', 'skin', 'makeup', 'wellness'],
      stockTag: 'skincare woman',
      personRole: 'radiant smiling woman in a bright sunlit bathroom',
      customerScene: 'confident woman touching her glowing healthy skin in natural morning sunlight',
      craftScene: 'close up of a smiling woman gently applying golden botanical glow serum',
      painPoint: 'frustrated with harsh routines that irritate your skin and never deliver real glow',
      proof: 'Clean, gentle, dermatologist-loved results you can see in days',
      palette: { bg: '#1f1815', accent: '#d97706', text: '#faf5f0' }
    },
    {
      id: 'fitness',
      keywords: ['fitness', 'gym', 'pilates', 'yoga', 'hiit', 'workout', 'training', 'coach', 'studio', 'athletic', 'boxing', 'crossfit', 'run'],
      stockTag: 'fitness gym',
      personRole: 'energetic smiling fitness coach in a sleek modern studio',
      customerScene: 'diverse smiling group of people high-fiving after an energizing boutique workout',
      craftScene: 'athletic trainer motivating smiling class members during a dynamic workout',
      painPoint: 'stuck in crowded gyms with zero coaching and workouts that feel like a chore',
      proof: 'Small-group energy, real coaching, and results you feel in week one',
      palette: { bg: '#0c0f14', accent: '#84cc16', text: '#ffffff' }
    },
    {
      id: 'tech',
      keywords: ['app', 'saas', 'software', 'ai', 'startup', 'platform', 'tool', 'crm', 'automation', 'teams', 'workflow', 'productivity', 'agency', 'marketing'],
      stockTag: 'startup team',
      personRole: 'confident smiling founder presenting in a modern glass office',
      customerScene: 'happy startup team smiling and collaborating around a laptop in a bright studio',
      craftScene: 'smiling entrepreneur checking clean dashboard results on a laptop with relief',
      painPoint: 'wasting hours every single week on manual busywork and messy tools',
      proof: 'Trusted by fast-moving teams to save hours every single week',
      palette: { bg: '#0b1020', accent: '#6366f1', text: '#f8fafc' }
    },
    {
      id: 'service',
      keywords: ['plumbing', 'plumber', 'hvac', 'roof', 'electric', 'cleaning', 'landscaping', 'repair', 'contractor', 'handyman', 'dental', 'dentist', 'clinic', 'auto', 'detailing', 'real estate', 'law'],
      stockTag: 'friendly technician',
      personRole: 'trustworthy smiling uniformed local service professional',
      customerScene: 'relieved happy homeowner smiling and shaking hands with a friendly technician',
      craftScene: 'skilled local professional inspecting and fixing equipment with precision and care',
      painPoint: 'waiting days for a callback and stressing over surprise bills when you need help fast',
      proof: 'Licensed five-star local pros with fast same-day service and upfront pricing',
      palette: { bg: '#0f172a', accent: '#f97316', text: '#f8fafc' }
    },
    {
      id: 'retail',
      keywords: ['shop', 'store', 'brand', 'fashion', 'clothing', 'sneaker', 'watch', 'bag', 'jewelry', 'furniture', 'candle', 'pet', 'dog', 'cat', 'gift', 'ecommerce'],
      stockTag: 'happy shopper',
      personRole: 'stylish smiling brand founder holding their signature product',
      customerScene: 'excited smiling customer unboxing a beautifully packaged product at home',
      craftScene: 'lifestyle portrait of a smiling person proudly wearing and using the product outdoors',
      painPoint: 'scrolling past generic products that look the same and fall apart fast',
      proof: 'Crafted to stand out with fast shipping and five-star customer reviews',
      palette: { bg: '#131318', accent: '#ec4899', text: '#fafafa' }
    }
  ];

  const DEFAULT_IND = {
    id: 'general',
    stockTag: 'smiling entrepreneur',
    personRole: 'friendly confident business owner smiling directly at the camera',
    customerScene: 'happy diverse customers smiling and enjoying a great local business experience',
    craftScene: 'smiling team delivering exceptional service in a bright modern space',
    painPoint: 'settling for slow, ordinary options that waste your time and money',
    proof: 'Trusted by happy customers every single day for real quality and results',
    palette: { bg: '#0f172a', accent: '#6366f1', text: '#f8fafc' }
  };

  function clampText(str, max) {
    const clean = String(str || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max - 1);
    const sp = cut.lastIndexOf(' ');
    return (sp > max * 0.55 ? cut.slice(0, sp) : cut).replace(/[.,;:\-–]+$/, '') + '…';
  }

  function detectIndustry(prompt) {
    const lower = prompt.toLowerCase();
    let best = DEFAULT_IND;
    let bestScore = 0;
    for (const ind of INDUSTRIES) {
      let score = 0;
      for (const kw of ind.keywords) {
        if (lower.includes(kw)) score += kw.length > 4 ? 2 : 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = ind;
      }
    }
    return best;
  }

  function extractBrand(prompt) {
    const stopWords = new Set(['Make', 'Create', 'Build', 'Write', 'Generate', 'Launch', 'Promote', 'Video', 'Ad', 'A', 'An', 'The', 'My', 'Our', 'For', 'Friendly', 'Smiling', 'Warm', 'Energetic', 'Cozy', 'Sunny']);
    const patterns = [
      /\b(?:[Pp]romote|[Pp]romoting|[Ii]ntroducing|[Cc]alled|[Nn]amed|[Aa]t|[Ff]or)\s+([A-Z][A-Za-z0-9'&.-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&.-]+){0,2})/,
      /["“]([A-Za-z0-9'&.\s-]{2,28})["”]/
    ];
    for (const rx of patterns) {
      const m = prompt.match(rx);
      if (m && m[1]) {
        const cand = m[1].replace(/[,.!?;:]+$/, '').trim();
        if (!stopWords.has(cand.split(/\s+/)[0])) return cand.slice(0, 30);
      }
    }
    return 'Your Business';
  }

  function extractOffer(prompt) {
    const patterns = [
      /(\d+%\s*off(?:\s+(?:your|their|first))?(?:\s+[a-zA-Z0-9-]+){0,3})/i,
      /(\$\d+(?:\.\d{2})?\s*off(?:\s+(?:your|their|first))?(?:\s+[a-zA-Z0-9-]+){0,3})/i,
      /(buy\s+\d+\s*,?\s*get\s+\d+\s+free)/i,
      /(free\s+(?:\d+-day\s+)?(?:trial|shipping|consultation|estimate|delivery|sample|pass))/i,
      /(two\s+unlimited\s+weeks\s+for\s+(?:just\s+)?\$\d+|unlimited\s+[a-zA-Z0-9-\s]{2,22}\s+for\s+(?:just\s+)?\$\d+)/i,
      /(just\s+\$\d+|only\s+\$\d+|starting\s+at\s+\$\d+)/i
    ];
    for (const p of patterns) {
      const m = prompt.match(p);
      if (m && m[1]) {
        return m[1].replace(/\b(for|with|and|to|at|in|on|of|the)\s*$/i, '').replace(/[.,;]+$/, '').trim();
      }
    }
    return '';
  }

  function extractLocation(prompt) {
    const m = prompt.match(/\bin\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
    if (m && m[1] && !/^(The|Your|Our|A|An|Just|Minutes|Days|Weeks|Every|Sunlit|Sleek|Modern)$/i.test(m[1])) {
      return m[1];
    }
    return '';
  }

  function extractCoreSubject(prompt) {
    // Strip meta instructions like "Make a 30 second ad for..." while keeping ALL business/product/people specifics!
    let clean = String(prompt || '')
      .replace(/^(make|create|generate|write|build)\s+(a|an|me\s+a)?\s*(\d+\s*(?:sec|second|min|minute)s?\s+)?(video\s+)?(ad|commercial)\s+(for|about)?\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    return clean || prompt.trim();
  }

  function extractKeywords(prompt, industry) {
    const stop = new Set(['about', 'their', 'first', 'today', 'video', 'commercial', 'create', 'make', 'promote', 'saying', 'camera', 'every', 'start', 'before', 'weeks', 'people', 'business', 'offer', 'offering']);
    const words = prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !stop.has(w));
    return [...new Set([...words.slice(0, 3), industry.stockTag])].join(' ');
  }

  function buildCommercialPlan({ prompt, durationSec, aspectRatio }) {
    const cleanPrompt = String(prompt || '').trim();
    const subject = extractCoreSubject(cleanPrompt);
    const industry = detectIndustry(cleanPrompt);
    const brand = extractBrand(cleanPrompt);
    const offer = extractOffer(cleanPrompt);
    const location = extractLocation(cleanPrompt);
    const keywords = extractKeywords(cleanPrompt, industry);
    const hasBrand = brand !== 'Your Business';
    const brandRef = hasBrand ? brand : 'us';
    const brandTitle = hasBrand ? brand : 'Featured Offer';
    const locBit = location ? ` in ${location}` : '';
    const offerLine = offer ? `Right now, claim ${offer}.` : `Come experience the difference today.`;
    const offerBadge = offer ? offer.toUpperCase() : (location ? `NOW IN ${location.toUpperCase()}` : 'SPECIAL OFFER');

    // Photo style suffix that guarantees photorealistic real people strictly following the user's prompt
    const photoStyle = 'photorealistic commercial photography, real authentic people, warm natural cinematic lighting, shallow depth of field, 35mm DSLR lens, crisp high detail, no text or watermarks';

    // Build exact scene list calibrated to 10s (3 scenes), 30s (5 scenes), or 60s (8 scenes)
    let scenes = [];

    if (durationSec <= 12) {
      // 10 SECOND COMMERCIAL — 3 punchy scenes (~3.3s each)
      scenes = [
        {
          beat: 'Hook',
          duration: 3.3,
          headline: hasBrand ? `Meet ${brand}` : clampText(subject, 38),
          narration: hasBrand
            ? `Looking for something better? Meet ${brand}${locBit}!`
            : `Ready for an upgrade? Check this out!`,
          imagePrompt: `Close-up portrait of a ${industry.personRole} directly related to: ${subject}, warm welcoming expression looking toward camera, ${photoStyle}`,
          keywords,
          motion: 'zoom-in'
        },
        {
          beat: 'In Action',
          duration: 3.4,
          headline: clampText(subject, 44),
          narration: clampText(subject, 105) + '.',
          imagePrompt: `Real smiling people enjoying and showcasing ${subject}, authentic candid lifestyle action shot, ${photoStyle}`,
          keywords,
          motion: 'pan-right'
        },
        {
          beat: 'Offer & CTA',
          duration: 3.3,
          headline: offer || `Try ${brandTitle} Today`,
          narration: `${offerLine} Tap the link now!`,
          imagePrompt: `${industry.customerScene}, celebrating and smiling with ${subject}, bright golden hour commercial look, ${photoStyle}`,
          keywords,
          motion: 'zoom-out',
          isCta: true
        }
      ];
    } else if (durationSec <= 35) {
      // 30 SECOND COMMERCIAL — 5 full scenes (~6s each)
      scenes = [
        {
          beat: 'Hook',
          duration: 5.5,
          headline: hasBrand ? `Why Everyone Loves ${brand}` : 'Stop Settling For Ordinary',
          narration: `Stop scrolling for a second! If you are ${industry.painPoint}, you need to see ${brandRef}${locBit}.`,
          imagePrompt: `Eye-catching candid commercial shot of a ${industry.personRole} enthusiastically introducing ${subject}, natural lighting, ${photoStyle}`,
          keywords,
          motion: 'zoom-in'
        },
        {
          beat: 'The Story',
          duration: 6.0,
          headline: clampText(subject, 46),
          narration: `Here is what makes it special: ${clampText(subject, 125)}.`,
          imagePrompt: `Authentic medium shot of real people in the middle of ${subject}, natural movement, genuine smiles, ${photoStyle}`,
          keywords,
          motion: 'pan-right'
        },
        {
          beat: 'Craft & Quality',
          duration: 6.0,
          headline: 'Made With Real Care',
          narration: `Every detail is built around real people and real quality, so you feel the difference from the very first moment.`,
          imagePrompt: `${industry.craftScene}, tailored specifically to ${subject}, crisp cinematic lighting, ${photoStyle}`,
          keywords,
          motion: 'pan-left'
        },
        {
          beat: 'Real Results',
          duration: 6.0,
          headline: '★★★★★ Customer Favorite',
          narration: `${industry.proof}. Once people try ${brandRef}, they keep coming back and telling their friends.`,
          imagePrompt: `${industry.customerScene}, genuinely smiling and delighted with ${subject}, warm lifestyle portrait, ${photoStyle}`,
          keywords,
          motion: 'zoom-in',
          showStars: true
        },
        {
          beat: 'Offer & CTA',
          duration: 6.5,
          headline: offer || `Get Started With ${brandTitle}`,
          narration: `${offerLine} Don't wait — tap the link below and try ${brandRef} today!`,
          imagePrompt: `Joyful confident ${industry.personRole} smiling warmly at the camera holding or presenting ${subject}, bright inviting commercial finale, ${photoStyle}`,
          keywords,
          motion: 'zoom-out',
          isCta: true
        }
      ];
    } else {
      // 1 MINUTE (60 SECOND) COMMERCIAL — 8 storytelling scenes (~7.5s each)
      scenes = [
        {
          beat: 'Opening Hook',
          duration: 7.0,
          headline: hasBrand ? `Meet ${brand}${locBit}` : 'Time For A Real Upgrade',
          narration: `Have you ever felt ${industry.painPoint}? Most people put up with average every single day without realizing there is a much better way.`,
          imagePrompt: `Cinematic wide lifestyle shot of a relatable person looking thoughtfully ahead before discovering ${subject}, natural daylight, ${photoStyle}`,
          keywords,
          motion: 'zoom-in'
        },
        {
          beat: 'Introducing The Brand',
          duration: 7.5,
          headline: brandTitle,
          narration: `That is exactly why ${brandRef} exists. ${clampText(subject, 130)}.`,
          imagePrompt: `Warm welcoming portrait of a ${industry.personRole} smiling proudly while introducing ${subject}, natural sunlight, ${photoStyle}`,
          keywords,
          motion: 'pan-right'
        },
        {
          beat: 'Behind The Craft',
          duration: 7.5,
          headline: 'Crafted For Real People',
          narration: `From start to finish, our focus is simple: deliver unforgettable quality, thoughtful attention to detail, and an experience you actually look forward to.`,
          imagePrompt: `${industry.craftScene}, focused specifically on ${subject}, crisp detailed commercial shot, ${photoStyle}`,
          keywords,
          motion: 'zoom-in'
        },
        {
          beat: 'In Everyday Life',
          duration: 7.5,
          headline: 'Effortless Every Day',
          narration: `Whether it is a busy weekday or a relaxed weekend, ${brandRef} fits seamlessly into your routine and makes every moment noticeably better.`,
          imagePrompt: `Candid everyday lifestyle shot of real people happily using and enjoying ${subject}, authentic smiles, golden hour lighting, ${photoStyle}`,
          keywords,
          motion: 'pan-left'
        },
        {
          beat: 'The Difference',
          duration: 7.5,
          headline: 'No Shortcuts. Just Quality.',
          narration: `No gimmicks, no compromises, and no cutting corners. Just honest craftsmanship and friendly people who genuinely care about getting it right for you.`,
          imagePrompt: `Close-up of smiling team members working together with care on ${subject}, warm authentic documentary commercial lighting, ${photoStyle}`,
          keywords,
          motion: 'zoom-out'
        },
        {
          beat: 'Community Love',
          duration: 7.5,
          headline: '★★★★★ Loved By Customers',
          narration: `${industry.proof}. People who try ${brandRef}${locBit} say they wish they had found it sooner.`,
          imagePrompt: `${industry.customerScene}, laughing and sharing a great moment around ${subject}, vibrant lifestyle photography, ${photoStyle}`,
          keywords,
          motion: 'pan-right',
          showStars: true
        },
        {
          beat: 'Your Invitation',
          duration: 7.5,
          headline: offer || 'Try It For Yourself',
          narration: `Now it is your turn to see what everyone is talking about. ${offerLine}`,
          imagePrompt: `Smiling person handing over or welcoming the viewer to experience ${subject}, inviting point-of-view commercial shot, ${photoStyle}`,
          keywords,
          motion: 'zoom-in'
        },
        {
          beat: 'Final Call to Action',
          duration: 8.0,
          headline: offer || `Visit ${brandTitle} Today`,
          narration: `Tap the link below right now, claim your spot with ${brandRef}${locBit}, and see the difference for yourself today!`,
          imagePrompt: `Joyful ${industry.personRole} smiling warmly at the camera in a bright inviting setting for ${subject}, memorable closing commercial frame, ${photoStyle}`,
          keywords,
          motion: 'zoom-out',
          isCta: true
        }
      ];
    }

    const totalSec = scenes.reduce((acc, s) => acc + s.duration, 0);
    const hashtags = [
      hasBrand ? '#' + brand.replace(/[^a-zA-Z0-9]/g, '') : null,
      location ? '#' + location.replace(/[^a-zA-Z0-9]/g, '') : null,
      '#SmallBusiness',
      '#Reels',
      '#TikTok'
    ].filter(Boolean).slice(0, 5);

    const caption = `${cleanPrompt}\n\n👉 ${offer ? offer + ' — tap the link in bio!' : 'Tap the link in bio to check it out today!'}\n${hashtags.join(' ')}`;

    return {
      prompt: cleanPrompt,
      brand: brandTitle,
      offer,
      offerBadge,
      cta: offer ? 'Claim Offer Now' : 'Learn More',
      aspectRatio,
      durationSec: Math.round(totalSec),
      palette: industry.palette,
      caption,
      scenes
    };
  }

  QuickCreate.Director = {
    buildCommercialPlan
  };
})(window);
