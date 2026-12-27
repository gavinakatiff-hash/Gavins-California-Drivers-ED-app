(function (global) {
  'use strict';

  const AdForge = (global.AdForge = global.AdForge || {});

  const PALETTE_PRESETS = [
    { name: 'Midnight Indigo', bg: '#0f172a', accent: '#6366f1', text: '#f8fafc', muted: '#cbd5e1' },
    { name: 'Warm Cream', bg: '#f6f1e7', accent: '#c2410c', text: '#1c1917', muted: '#57534e' },
    { name: 'Forest Luxe', bg: '#10241d', accent: '#d4a373', text: '#f8f5f0', muted: '#b7c7be' },
    { name: 'Swiss Crimson', bg: '#f5f5f4', accent: '#dc2626', text: '#09090b', muted: '#52525b' },
    { name: 'Cyber Lime', bg: '#09090b', accent: '#a3e635', text: '#ffffff', muted: '#a1a1aa' },
    { name: 'Rose Editorial', bg: '#26141d', accent: '#f472b6', text: '#fdf2f8', muted: '#fbcfe8' },
    { name: 'Ocean SaaS', bg: '#0b192c', accent: '#38bdf8', text: '#f0f9ff', muted: '#bae6fd' },
    { name: 'Terracotta', bg: '#2c1810', accent: '#f59e0b', text: '#fffbeb', muted: '#fde68a' }
  ];

  const INDUSTRIES = [
    {
      id: 'food',
      keywords: ['coffee', 'cafe', 'bakery', 'croissant', 'sourdough', 'restaurant', 'pizza', 'burger', 'taco', 'tea', 'matcha', 'roastery', 'bistro', 'kitchen', 'dessert', 'chocolate', 'brew', 'drink', 'food', 'bar'],
      defaultLayout: 'artisan',
      defaultTheme: 'artisan',
      defaultMusic: 'warm',
      palette: { bg: '#231712', accent: '#e07a3f', text: '#fbf6ef', muted: '#dcc8b6' },
      painPoints: ['tired of bland, mass-produced options', 'craving something fresh and handcrafted', 'settling for ordinary when real flavor is around the corner'],
      benefits: ['Crafted fresh in small batches', 'Locally sourced bold flavors', 'Ready fast — zero compromise'],
      proof: 'Handcrafted fresh daily and rated 4.9★ by local regulars.',
      audiences: ['Local foodies & coffee lovers', 'Neighborhood commuters & remote workers', 'Weekend brunch & artisan bakery shoppers'],
      music: 'Warm acoustic indie beat, 108 BPM — cozy, crisp foley (pour/crunch sound effects).'
    },
    {
      id: 'beauty',
      keywords: ['skincare', 'serum', 'beauty', 'cosmetic', 'glow', 'botanic', 'organic', 'hair', 'salon', 'spa', 'fragrance', 'perfume', 'lotion', 'makeup', 'wellness', 'skin'],
      defaultLayout: 'editorial',
      defaultTheme: 'editorial',
      defaultMusic: 'lofi',
      palette: { bg: '#f4eee6', accent: '#8c5a3c', text: '#1f1a17', muted: '#6b5e55' },
      painPoints: ['cluttered 10-step routines that irritate your skin', 'harsh formulas that promise glow and deliver dryness', 'guessing which ingredients actually work'],
      benefits: ['Clean botanical ingredients', 'Gentle for sensitive skin', 'Visible radiance in days'],
      proof: 'Dermatologist-tested, clean botanical formula loved by 12,000+ customers.',
      audiences: ['Clean-beauty & skincare enthusiasts (22–45)', 'Sensitive-skin shoppers', 'Self-care & minimalist lifestyle buyers'],
      music: 'Airy lo-fi ambient synth, 92 BPM — soft, editorial pacing.'
    },
    {
      id: 'saas',
      keywords: ['saas', 'app', 'software', 'ai', 'platform', 'tool', 'crm', 'automation', 'startup', 'teams', 'workflow', 'analytics', 'cloud', 'productivity', 'dashboard', 'code', 'api', 'b2b'],
      defaultLayout: 'gradient',
      defaultTheme: 'tech',
      defaultMusic: 'tech',
      palette: { bg: '#0c1222', accent: '#6366f1', text: '#f8fafc', muted: '#94a3b8' },
      painPoints: ['wasting hours on manual busywork and scattered tools', 'missed deadlines caused by messy handoffs', 'paying for bloated software your team barely uses'],
      benefits: ['Launch in minutes, zero setup', 'Automate repetitive workflows', 'Save hours every single week'],
      proof: 'Trusted by fast-moving teams to ship faster and cut busywork every week.',
      audiences: ['Founders, product & ops leaders', 'Tech-forward SMB & startup teams', 'Productivity & SaaS decision-makers'],
      music: 'Clean modern electronic pulse, 124 BPM — crisp UI click accents.'
    },
    {
      id: 'fitness',
      keywords: ['fitness', 'gym', 'pilates', 'yoga', 'hiit', 'workout', 'training', 'coach', 'run', 'athletic', 'strength', 'studio', 'crossfit', 'boxing', 'nutrition', 'protein'],
      defaultLayout: 'neon',
      defaultTheme: 'neon',
      defaultMusic: 'upbeat',
      palette: { bg: '#090b0f', accent: '#a3e635', text: '#ffffff', muted: '#a1a1aa' },
      painPoints: ['crowded gyms with zero coaching or accountability', 'workouts that feel like a chore instead of a breakthrough', 'waiting for Monday to finally feel energized again'],
      benefits: ['Expert small-group coaching', 'High-energy 45-min sessions', 'Real results you feel fast'],
      proof: 'Small-group coaching, electric atmosphere, and measurable results in 14 days.',
      audiences: ['Busy professionals seeking efficient workouts', 'Boutique fitness & wellness enthusiasts', 'Local residents within 5 miles'],
      music: 'High-energy upbeat pop/house beat, 120 BPM — punchy cuts on the beat.'
    },
    {
      id: 'home_service',
      keywords: ['plumbing', 'plumber', 'hvac', 'roof', 'electric', 'cleaning', 'landscaping', 'repair', 'contractor', 'handyman', 'dental', 'dentist', 'clinic', 'law', 'auto', 'detailing', 'pest', 'moving'],
      defaultLayout: 'swiss',
      defaultTheme: 'kinetic',
      defaultMusic: 'warm',
      palette: { bg: '#f8fafc', accent: '#ea580c', text: '#0f172a', muted: '#475569' },
      painPoints: ['waiting days for a callback when you need help right now', 'surprise invoices and unreliable no-show crews', 'stressing over a fix that should be effortless'],
      benefits: ['Fast same-day local dispatch', 'Upfront transparent pricing', 'Licensed 5-star local pros'],
      proof: 'Licensed, insured, upfront pricing & 5-star local service guarantee.',
      audiences: ['Local homeowners & property managers', 'High-intent emergency searchers', 'Neighborhood families (28–65)'],
      music: 'Confident upbeat indie groove, 108 BPM — clear, trustworthy pacing.'
    },
    {
      id: 'ecommerce',
      keywords: ['shop', 'store', 'brand', 'sneaker', 'fashion', 'clothing', 'apparel', 'watch', 'bag', 'jewelry', 'furniture', 'decor', 'gadget', 'candle', 'pet', 'dog', 'cat', 'gift'],
      defaultLayout: 'split',
      defaultTheme: 'kinetic',
      defaultMusic: 'upbeat',
      palette: { bg: '#131316', accent: '#f43f5e', text: '#fafafa', muted: '#a1a1aa' },
      painPoints: ['overpriced trends that fall apart after one season', 'scrolling forever to find something with real character', 'settling for generic products everyone else already owns'],
      benefits: ['Signature modern craftsmanship', 'Fast shipping & easy returns', 'Built to turn heads daily'],
      proof: 'Designed to stand out, backed by fast shipping and hassle-free returns.',
      audiences: ['Style-conscious DTC online shoppers', 'Gift buyers & lookalike customers', 'Category enthusiasts on Instagram & TikTok'],
      music: 'Stylish upbeat pop/funk groove, 120 BPM — quick product close-up transitions.'
    }
  ];

  const DEFAULT_INDUSTRY = {
    id: 'general',
    defaultLayout: 'swiss',
    defaultTheme: 'kinetic',
    defaultMusic: 'upbeat',
    palette: { bg: '#0f172a', accent: '#6366f1', text: '#f8fafc', muted: '#cbd5e1' },
    painPoints: ['settling for slow, outdated alternatives', 'wasting time and money on options that underdeliver', 'looking for a partner that actually delivers results'],
    benefits: ['Built around real customer results', 'Fast, simple & reliable', 'Backed by 5-star reviews'],
    proof: 'Built for real results and trusted by happy customers every day.',
    audiences: ['High-intent local & online buyers', 'Value-driven customers looking for quality', 'Lookalike audiences based on top customers'],
    music: 'Modern energetic pop track, 120 BPM — crisp transitions.'
  };

  function clampText(str, max) {
    if (!str) return '';
    const clean = str.replace(/\s+/g, ' ').trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max - 1);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > max * 0.55 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-–]+$/, '') + '…';
  }

  function titleCase(str) {
    return str
      .split(/\s+/)
      .map((w) => (w.length > 2 || /^[A-Z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
      .join(' ');
  }

  function slugifyDomain(name) {
    const clean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean ? `${clean}.com` : 'yourbrand.com';
  }

  function detectIndustry(prompt) {
    const lower = prompt.toLowerCase();
    let best = DEFAULT_INDUSTRY;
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
    // Look for "for BrandName," or "Promote BrandName," or "called BrandName"
    const patterns = [
      /(?:for|promote|promoting|launch(?:ing)?(?:\s+ad)?\s+for|about|called|named)\s+([A-Z][A-Za-z0-9'&.-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&.-]+){0,3})/,
      /["“]([A-Za-z0-9'&.\s-]{2,32})["”]/,
      /^([A-Z][A-Za-z0-9'&-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&-]+){0,2})\s*(?:[-–—,:]|\bis\b)/
    ];

    const stopWords = new Set(['Make', 'Create', 'Build', 'Write', 'Generate', 'Launch', 'Promote', 'Summer', 'Winter', 'Spring', 'Fall', 'Holiday', 'Black', 'Friday', 'Ad', 'Campaign', 'An', 'A', 'The', 'My', 'Our']);

    for (const regex of patterns) {
      const m = prompt.match(regex);
      if (m && m[1]) {
        const candidate = m[1].replace(/[,.!?;:]+$/, '').trim();
        const words = candidate.split(/\s+/);
        if (words.length >= 1 && !stopWords.has(words[0])) {
          return candidate.slice(0, 32);
        }
      }
    }

    // Fallback: look for capitalized multi-word phrase anywhere after first word
    const capMatch = prompt.slice(1).match(/\b([A-Z][a-zA-Z0-9]+(?:\s*(?:&|\+)\s*[A-Z][a-zA-Z0-9]+|\s+[A-Z][a-zA-Z0-9]+){0,2})\b/);
    if (capMatch && !stopWords.has(capMatch[1].split(' ')[0])) {
      return capMatch[1].slice(0, 32);
    }

    return 'Your Brand';
  }

  function extractOffer(prompt) {
    const patterns = [
      /(\d+%\s*off(?:\s+(?:your|their|first))?(?:\s+[a-zA-Z0-9-]+){0,3})/i,
      /(\$\d+(?:\.\d{2})?\s*off(?:\s+(?:your|their|first))?(?:\s+[a-zA-Z0-9-]+){0,3})/i,
      /(buy\s+\d+\s+get\s+\d+\s+free)/i,
      /(free\s+(?:\d+-day\s+)?(?:trial|shipping|consultation|estimate|delivery|sample|pass))/i,
      /(unlimited\s+[a-zA-Z0-9-\s]{2,26}\s+for\s+\$\d+)/i,
      /(starting\s+at\s+\$\d+(?:\s*\/\s*[a-z]+)?)/i,
      /(only\s+\$\d+(?:\s*\/\s*[a-z]+)?)/i,
      /(24\/7\s+same-day\s+[a-zA-Z0-9-\s]{2,20})/i
    ];
    for (const p of patterns) {
      const m = prompt.match(p);
      if (m && m[1]) {
        const cleaned = m[1]
          .replace(/\b(for|with|and|to|at|in|on|of|the)\s*$/i, '')
          .replace(/[.,;]+$/, '')
          .trim();
        return clampText(titleCase(cleaned), 40);
      }
    }
    return '';
  }

  function extractLocation(prompt) {
    const m = prompt.match(/\bin\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
    if (m && m[1] && !/^(The|Your|Our|Just|Minutes|Days|Weeks)$/i.test(m[1])) {
      return m[1];
    }
    return '';
  }

  function extractProductSummary(prompt, brand) {
    let text = prompt
      .replace(/^(make|create|write|build|generate|promote|launch)(\s+an|\s+a)?\s+(summer|winter|spring|fall|new|launch)?\s*(ad|campaign)?\s*(for)?\s*/i, '')
      .trim();

    if (brand && brand !== 'Your Brand') {
      const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const afterBrand = text.match(new RegExp(escaped + '\\s*(?:,|is|-|—)?\\s*(?:(?:an|a|the)\\b\\s*)?([^.!?\\n]{8,160})', 'i'));
      if (afterBrand && afterBrand[1]) {
        const raw = afterBrand[1].replace(/[,.]+$/, '').trim();
        const beforeOffer = raw.replace(/\b(offering|with|featuring)\b.*$/i, '').replace(/[,.]+$/, '').trim();
        if (beforeOffer.length >= 16) {
          return clampText(beforeOffer, 84);
        }
        const stripped = raw.replace(/^(?:in\s+[A-Z][a-zA-Z]+\s+)?offering\s+/i, '').replace(/\bwith\s+\$\d+.*$/i, '').trim();
        return clampText(stripped, 84);
      }
    }

    const firstSentence = text.split(/[.!?\n]/)[0].trim();
    return clampText(firstSentence, 78);
  }

  function extractAudience(prompt, industry, brand) {
    const brandLower = (brand || '').toLowerCase();
    const regex = /\bfor\s+((?:busy\s+|local\s+|small\s+|modern\s+|sensitive\s+|new\s+)?[a-zA-Z0-9\s-]{4,36}?)(?:[.,;!]|\s+who|\s+offering|\s+with|$)/gi;
    let m;
    while ((m = regex.exec(prompt)) !== null) {
      const candidate = m[1].trim();
      const lower = candidate.toLowerCase();
      if (
        !/^(your|the|first|only|\$|\d|an?\b)/i.test(candidate) &&
        (!brandLower || !lower.includes(brandLower)) &&
        !lower.includes('ad ') &&
        candidate.length >= 5
      ) {
        return candidate;
      }
    }
    return industry.audiences[0];
  }

  function getCtaByGoal(goal, offer) {
    const map = {
      sales: offer ? 'Claim Offer Now' : 'Shop Now',
      leads: 'Get Free Quote',
      awareness: 'Discover More',
      local: 'Visit Us Today',
      launch: 'Get Early Access'
    };
    return map[goal] || 'Get Started';
  }

  function chooseTheme(styleChoice, industry, tone) {
    if (styleChoice && styleChoice !== 'auto') return styleChoice;
    if (tone === 'luxury') return 'editorial';
    if (tone === 'bold') return industry.id === 'fitness' ? 'neon' : 'kinetic';
    if (tone === 'warm') return 'artisan';
    if (tone === 'playful') return 'tech';
    return industry.defaultTheme || 'kinetic';
  }

  function chooseMusic(industry, tone) {
    if (tone === 'luxury') return 'lofi';
    if (tone === 'bold' || tone === 'playful') return 'upbeat';
    if (tone === 'warm') return 'warm';
    return industry.defaultMusic || 'upbeat';
  }

  function choosePalette(industry, tone) {
    if (tone === 'luxury') return { bg: '#10241d', accent: '#d4a373', text: '#f8f5f0', muted: '#b7c7be' };
    if (tone === 'playful') return { bg: '#18102b', accent: '#f472b6', text: '#fff7fb', muted: '#e9d5ff' };
    if (tone === 'pro') return { bg: '#0f172a', accent: '#38bdf8', text: '#f8fafc', muted: '#cbd5e1' };
    return { ...industry.palette };
  }

  function buildHashtags(brand, industry, location) {
    const cleanBrand = brand.replace(/[^a-zA-Z0-9]/g, '');
    const tags = [];
    if (cleanBrand && cleanBrand !== 'YourBrand') tags.push('#' + cleanBrand);
    const byIndustry = {
      food: ['#Handcrafted', '#FoodieFinds', '#LocalFlavor', '#FreshDaily'],
      beauty: ['#CleanBeauty', '#SkincareRoutine', '#GlowUp', '#SelfCare'],
      saas: ['#Productivity', '#SaaS', '#WorkSmarter', '#StartupTools'],
      fitness: ['#FitnessGoals', '#TrainSmart', '#StudioVibes', '#Movement'],
      home_service: ['#LocalPros', '#HomeCare', '#TrustedService', '#SameDay'],
      ecommerce: ['#NewDrop', '#ShopSmall', '#DailyEssentials', '#DesignLovers'],
      general: ['#SmallBusiness', '#SpecialOffer', '#UpgradeToday', '#Featured']
    };
    tags.push(...(byIndustry[industry.id] || byIndustry.general));
    if (location) tags.push('#' + location.replace(/\s+/g, '') + 'Local');
    return tags.slice(0, 6);
  }

  function generateCampaign(options) {
    const prompt = (options.prompt || '').trim();
    const goal = options.goal || 'sales';
    const tone = options.tone || 'bold';
    const style = options.style || 'auto';

    const industry = detectIndustry(prompt);
    const brand = extractBrand(prompt);
    const offer = extractOffer(prompt);
    const location = extractLocation(prompt);
    const product = extractProductSummary(prompt, brand) || 'a standout experience built around you';
    const audience = extractAudience(prompt, industry, brand);
    const url = slugifyDomain(brand);
    const theme = chooseTheme(style, industry, tone);
    const musicVibe = chooseMusic(industry, tone);
    const palette = choosePalette(industry, tone);
    const cta = getCtaByGoal(goal, offer);
    const hashtags = buildHashtags(brand, industry, location);
    const locPhrase = location && !product.toLowerCase().includes(location.toLowerCase()) ? ` in ${location}` : '';
    const benefits = offer
      ? [offer, ...industry.benefits.slice(0, 2)]
      : industry.benefits.slice(0, 3);

    // Build 3 distinct A/B Creative Concepts
    const concepts = [
      {
        id: 'direct-offer',
        label: 'Direct Offer',
        tag: 'Conversion',
        badge: offer ? offer.toUpperCase() : (location ? `NOW IN ${location.toUpperCase()}` : 'LIMITED-TIME OFFER'),
        headline: offer
          ? clampText(`${brand}: ${offer}`, 52)
          : clampText(`Meet ${brand}. Built to Stand Out.`, 52),
        subhead: clampText(
          `${product.charAt(0).toUpperCase() + product.slice(1)}${locPhrase}.${product.toLowerCase().includes(audience.toLowerCase()) ? '' : ` Designed for ${audience.toLowerCase()}.`}`,
          115
        ),
        cta: cta,
        theme: theme,
        musicVibe: musicVibe,
        benefits: benefits,
        proofQuote: industry.proof,
        palette: { ...palette },
        hook: offer
          ? `Don't scroll past ${offer} from ${brand}.`
          : `Ready for an upgrade? Meet ${brand}${locPhrase}.`
      },
      {
        id: 'problem-solution',
        label: 'Problem → Solution',
        tag: 'Thumb-Stopper',
        badge: tone === 'luxury' ? 'THE NEW STANDARD' : 'STOP SETTLING',
        headline: clampText(
          tone === 'playful'
            ? `Life's Too Short for Average.`
            : `Upgrade How You Experience ${titleCase(industry.id === 'saas' ? 'Work' : industry.id === 'food' ? 'Flavor' : industry.id === 'beauty' ? 'Skincare' : industry.id === 'fitness' ? 'Training' : 'Everyday Quality')}.`,
          52
        ),
        subhead: clampText(
          `Tired of ${industry.painPoints[0]}? ${brand} brings you ${product}${offer ? ` — with ${offer}` : ''}.`,
          118
        ),
        cta: goal === 'sales' ? 'Try It Risk-Free' : cta,
        theme: theme === 'kinetic' ? 'neon' : 'kinetic',
        musicVibe: musicVibe === 'lofi' ? 'warm' : 'upbeat',
        benefits: benefits,
        proofQuote: industry.proof,
        palette: PALETTE_PRESETS[(PALETTE_PRESETS.findIndex((p) => p.bg === palette.bg) + 3) % PALETTE_PRESETS.length] || PALETTE_PRESETS[0],
        hook: `Still dealing with ${industry.painPoints[0]}? There's a way better move.`
      },
      {
        id: 'social-proof',
        label: 'Social Proof',
        tag: 'Trust Builder',
        badge: '★★★★★ TOP RATED',
        headline: clampText(
          location
            ? `Why ${location} Can't Stop Talking About ${brand}`
            : `Why Everyone Is Switching to ${brand}`,
          54
        ),
        subhead: clampText(
          `${industry.proof} ${offer ? `Claim ${offer} today.` : `See what makes ${brand} different.`}`,
          118
        ),
        cta: goal === 'local' ? 'Book Your Spot' : 'See Why',
        theme: theme === 'editorial' ? 'tech' : 'editorial',
        musicVibe: musicVibe === 'upbeat' ? 'lofi' : 'tech',
        benefits: benefits,
        proofQuote: industry.proof,
        palette: PALETTE_PRESETS[(PALETTE_PRESETS.findIndex((p) => p.bg === palette.bg) + 5) % PALETTE_PRESETS.length] || PALETTE_PRESETS[2],
        hook: `Everyone keeps asking how ${brand} delivers this fast — here's why.`
      }
    ];

    // Generate platform-tailored copy & video scripts per concept
    const enrichedConcepts = concepts.map((concept, idx) => {
      const metaPrimary = [
        concept.hook,
        '',
        `${brand} brings you ${product}${locPhrase}. ${industry.proof}`,
        offer ? `✨ Special offer: ${offer}.` : `✨ Built specifically for ${audience.toLowerCase()}.`,
        '',
        `👉 Tap "${concept.cta}" to get started at ${url}.`
      ].join('\n');

      const gH1 = clampText(`${brand}${locPhrase}`, 30);
      const gH2 = clampText(offer || concept.cta + ' Today', 30);
      const gH3 = clampText(idx === 1 ? 'Fast, Trusted & Rated 5★' : `Made For ${titleCase(audience.split(/[\s,&]+/)[0])}`, 30);
      const gD1 = clampText(`${brand}: ${product}. ${offer ? offer + '.' : 'Experience the difference today.'}`, 90);
      const gD2 = clampText(`${industry.proof} ${concept.cta} at ${url}.`, 90);

      const linkedinCopy = [
        `${concept.hook}`,
        '',
        `Most ${audience.toLowerCase()} run into the same friction: ${industry.painPoints[idx % industry.painPoints.length]}.`,
        `That's why we built ${brand} — ${product}${locPhrase}.`,
        offer ? `\nRight now we're opening ${offer} for new customers.` : '',
        `\nExplore what's possible → ${url}`
      ].filter(Boolean).join('\n');

      const xPost = clampText(
        `${concept.hook} ${brand} = ${product}.${offer ? ' ' + offer + '.' : ''} ${concept.cta} → ${url} ${hashtags.slice(0, 2).join(' ')}`,
        275
      );

      const video15 = [
        {
          time: '0–3s',
          duration: 3,
          beat: 'Scroll-Stopping Hook',
          visual: `Fast punch-in shot showing ${product} in action with bold kinetic title card.`,
          overlay: clampText(concept.headline, 40),
          voiceover: `"${concept.hook}"`
        },
        {
          time: '3–7s',
          duration: 4,
          beat: 'The Pain Point',
          visual: `Quick relatable B-roll contrasting the old frustrating way vs. ${brand}.`,
          overlay: clampText(`No more ${industry.painPoints[0]}`, 44),
          voiceover: `"You shouldn't have to deal with ${industry.painPoints[0]}."`
        },
        {
          time: '7–12s',
          duration: 5,
          beat: 'The Hero Reveal',
          visual: `Crisp close-up reveal of ${brand}, highlighting texture, detail, and real customer reaction.`,
          overlay: clampText(offer || `${brand} — ${industry.proof.split(',')[0]}`, 44),
          voiceover: `"Meet ${brand}: ${product}. ${industry.proof}"`
        },
        {
          time: '12–15s',
          duration: 3,
          beat: 'Offer & Call to Action',
          visual: `Clean branded end-card with offer pill, logo, and pointing arrow toward link button.`,
          overlay: `${concept.cta} · ${url}`,
          voiceover: `"${offer ? `Grab ${offer} right now — ` : ''}Tap below to ${concept.cta.toLowerCase()}."`
        }
      ];

      const video30 = [
        {
          time: '0–3s',
          duration: 3,
          beat: 'Pattern Interrupt Hook',
          visual: `Dynamic handheld opener right in the action. Immediate eye contact or product reveal.`,
          overlay: clampText(concept.headline, 40),
          voiceover: `"${concept.hook}"`
        },
        {
          time: '3–9s',
          duration: 6,
          beat: 'Relatable Problem',
          visual: `Split-screen or quick cuts illustrating everyday frustration before switching.`,
          overlay: clampText(`Tired of ${industry.painPoints[0]}?`, 42),
          voiceover: `"If you're tired of ${industry.painPoints[0]}, you're not alone. Most options overpromise and underdeliver."`
        },
        {
          time: '9–18s',
          duration: 9,
          beat: 'Solution & Demo',
          visual: `3 crisp 3-second showcase shots of ${brand} delivering value step by step.`,
          overlay: clampText(`${brand}: Built Better`, 38),
          voiceover: `"That's why ${brand} does things differently. We deliver ${product}${locPhrase} — effortlessly."`
        },
        {
          time: '18–24s',
          duration: 6,
          beat: 'Proof & Objection Bust',
          visual: `5-star customer review overlay popping onto screen over happy customer B-roll.`,
          overlay: '★★★★★ Loved by Customers',
          voiceover: `"${industry.proof}"`
        },
        {
          time: '24–30s',
          duration: 6,
          beat: 'Urgent Offer & CTA',
          visual: `Branded end frame with pulsing CTA button, offer badge, and clean website URL.`,
          overlay: `${offer ? offer + ' · ' : ''}${concept.cta}`,
          voiceover: `"${offer ? `For a limited time, get ${offer}. ` : ''}Hit the link below and ${concept.cta.toLowerCase()} at ${url}."`
        }
      ];

      return {
        ...concept,
        brand,
        url,
        copy: {
          meta: {
            primaryText: metaPrimary,
            headline: clampText(concept.headline, 40),
            description: clampText(offer || industry.proof, 55),
            cta: concept.cta,
            hashtags
          },
          google: {
            headlines: [gH1, gH2, gH3],
            descriptions: [gD1, gD2],
            displayUrl: `${url}/${goal}`
          },
          linkedin: {
            intro: linkedinCopy,
            headline: clampText(`${brand} — ${concept.headline}`, 70),
            cta: concept.cta
          },
          x: {
            post: xPost
          },
          targeting: {
            audiences: industry.audiences,
            location: location || 'Geo-target top metro areas or nationwide online',
            budgetTip: goal === 'local'
              ? 'Start at $15–$30/day within a 5–10 mile radius; allocate 70% to Meta Feed/Reels and 30% to Google Local Search.'
              : 'Test all 3 creative angles at $20–$50/day total for 5 days, then scale the winning CTR angle.'
          }
        },
        video: {
          musicNote: industry.music,
          scripts: {
            15: video15,
            30: video30
          }
        }
      };
    });

    return {
      id: 'cmp_' + Date.now(),
      createdAt: new Date().toISOString(),
      source: 'Smart Engine',
      prompt,
      goal,
      tone,
      brand,
      url,
      industry: industry.id,
      concepts: enrichedConcepts
    };
  }

  AdForge.PALETTE_PRESETS = PALETTE_PRESETS;
  AdForge.Engine = {
    generateCampaign,
    clampText
  };
})(window);
