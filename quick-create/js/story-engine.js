(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});
  const POLLINATIONS_DIRECT = 'https://text.pollinations.ai/openai';

  const FEMALE_VOICES = new Set(['ava', 'emma', 'jenny', 'aria', 'michelle']);
  const MALE_VOICES = new Set(['guy', 'brian', 'christopher', 'eric', 'steffan']);
  const VALID_VOICES = new Set([...FEMALE_VOICES, ...MALE_VOICES]);
  const VALID_SETTINGS = new Set([
    'cafe', 'gym', 'office', 'bakery', 'outdoor', 'park-bench', 'studio', 'home', 'street',
    'gondola', 'car', 'beach', 'airplane', 'restaurant', 'salon', 'garage', 'space', 'library',
    'custom'
  ]);
  const VALID_MUSIC_VIBES = new Set(['upbeat', 'lofi', 'hiphop', 'acoustic', 'tropical', 'cinematic', 'none']);
  const MUSIC_VIBES = [
    { id: 'upbeat',    label: 'Beat: Upbeat Pop' },
    { id: 'lofi',      label: 'Beat: Chill Lo-Fi' },
    { id: 'hiphop',    label: 'Beat: Hip-Hop / Trap' },
    { id: 'acoustic',  label: 'Beat: Indie Acoustic' },
    { id: 'tropical',  label: 'Beat: Tropical Chill' },
    { id: 'cinematic', label: 'Beat: Electronic Pulse' },
    { id: 'none',      label: 'Beat: No Music' }
  ];
  const VALID_SHOTS = new Set(['two-shot', 'speaker-closeup', 'phone-demo', 'cta-finale']);
  const VALID_EMOTIONS = new Set(['happy', 'curious', 'surprised', 'excited', 'thinking']);

  const VOICE_CATALOG = [
    { id: 'ava', label: 'Eleanor — Warm & Calm (F)', gender: 'female', defaultName: 'Chloe' },
    { id: 'emma', label: 'June — Soothing & Smooth (F)', gender: 'female', defaultName: 'Hannah' },
    { id: 'jenny', label: 'Daisy — Soft & Natural (F)', gender: 'female', defaultName: 'Maya' },
    { id: 'aria', label: 'Victoria — Deep Resonant (F)', gender: 'female', defaultName: 'Zoe' },
    { id: 'michelle', label: 'Serena — Gentle & Velvety (F)', gender: 'female', defaultName: 'Claire' },
    { id: 'guy', label: 'Matthew — Warm Baritone (M)', gender: 'male', defaultName: 'Marcus' },
    { id: 'brian', label: 'Nolan — Calm & Steady (M)', gender: 'male', defaultName: 'Devon' },
    { id: 'christopher', label: 'Otis — Deep Bass (M)', gender: 'male', defaultName: 'Jordan' },
    { id: 'eric', label: 'Reid — Deep & Confident (M)', gender: 'male', defaultName: 'Noah' },
    { id: 'steffan', label: 'Wade — Smooth & Warm (M)', gender: 'male', defaultName: 'Leo' }
  ];

  const HAIR_STYLES = [
    { id: 'long', label: 'Long Layered Waves' },
    { id: 'bob', label: 'Layered Bob' },
    { id: 'ponytail', label: 'High Ponytail' },
    { id: 'bun', label: 'Top Bun' },
    { id: 'wavy', label: 'Wavy Mid-Length' },
    { id: 'curly', label: 'Curly / Afro' },
    { id: 'short', label: 'Classic Short' },
    { id: 'fade', label: 'Taper Fade' },
    { id: 'quiff', label: 'Textured Quiff' },
    { id: 'sidepart', label: 'Clean Side Part' },
    { id: 'messy', label: 'Messy Textured Fringe' },
    { id: 'slickback', label: 'Slick Back' },
    { id: 'buzz', label: 'Buzz Cut' }
  ];

  const OUTFIT_STYLES = [
    { id: 'jacket', label: 'Jacket & Tee' },
    { id: 'hoodie', label: 'Cozy Hoodie' },
    { id: 'blazer', label: 'Sharp Blazer' },
    { id: 'sweater', label: 'Crewneck Sweater' },
    { id: 'tshirt', label: 'Casual T-Shirt' },
    { id: 'polo', label: 'Collared Polo' }
  ];

  const BOTTOM_STYLES = [
    { id: 'jeans', label: 'Classic Jeans' },
    { id: 'shorts', label: 'Casual Shorts' },
    { id: 'athletic-shorts', label: 'Athletic / Gym Shorts' },
    { id: 'swim-trunks', label: 'Swim Trunks / Boardshorts' },
    { id: 'cargo-shorts', label: 'Cargo Shorts' },
    { id: 'ski-pants', label: 'Ski / Snow Pants' },
    { id: 'chinos', label: 'Chino Pants' },
    { id: 'joggers', label: 'Joggers / Sweatpants' },
    { id: 'slacks', label: 'Dress Pants' },
    { id: 'skirt', label: 'Skirt' }
  ];

  const ACCESSORIES = [
    { id: 'none', label: 'No Glasses' },
    { id: 'glasses', label: 'Classic Glasses' },
    { id: 'round', label: 'Round Glasses' },
    { id: 'sunglasses', label: 'Sunglasses' }
  ];

  const SKIN_SWATCHES = ['#fde0c8', '#f1c29b', '#e2ad84', '#c68658', '#9c6137', '#6b3e26'];
  const HAIR_SWATCHES = ['#1a1715', '#3b2417', '#6f3e21', '#b78338', '#993d26', '#cbd5e1'];
  const OUTFIT_SWATCHES = ['#6366f1', '#ec4899', '#0ea5e9', '#10b981', '#334155', '#d97706', '#9f1239', '#e2e8f0'];
  const BOTTOM_SWATCHES = ['#284266', '#1e293b', '#a89070', '#64748b', '#0ea5e9', '#dc2626', '#15803d', '#f1f5f9'];

  const DIALOGUE_ANGLES = [
    'BEFORE-YOU-PAY-AGAIN HOOK: Open Scene 1 stopping the viewer right before they waste money or time on the usual option ("Wait — before you spend another dollar on...", "Why is anyone still paying for...") so they immediately lean in for the smarter alternative.',
    'CAUGHT-THE-DIFFERENCE HOOK: Open Scene 1 reacting naturally to a real, visible result ("Hold on, how did you finish that in five minutes when it usually takes all afternoon?") — zero fluff, pure curiosity.',
    'HONEST REGRET / WISH-I-KNEW HOOK: Open Scene 1 admitting a real costly mistake ("I wasted months and way too much money on the usual brands before I caught this one difference...") making the viewer immediately curious what they missed.',
    'QUIET INDUSTRY TRUTH HOOK: Open Scene 1 exposing the exact shortcut competitors rely on ("Most places charge you full price while cutting the one corner that actually makes it last...") so the viewer wants to know who actually does it right.',
    'WAIT-HOW-IS-THAT-POSSIBLE HOOK: Open Scene 1 with genuine, grounded disbelief at the speed, price, or quality ("Wait, you got that quality without the crazy waitlist or markup? How?") pulling straight into Scene 2.',
    '5-SECOND BUYER WARNING HOOK: Open Scene 1 like a knowledgeable friend warning you right before you buy ("If you\'re about to buy from a big chain, give me five seconds — this will save you a ton of regret.").'
  ];

  const SOLO_ANGLES = [
    'BEFORE-YOU-SPEND-ANOTHER-DOLLAR (SOLO): Open Scene 1 stopping the viewer mid-scroll with real personal stakes ("Before you spend another dollar on the usual option, look at the one thing most companies hope you never check...").',
    'STOP-WASTING-TIME-AND-MONEY (SOLO): Open Scene 1 calling out the exact exhausting habit tied to this topic ("If you\'re still losing hours every week doing this the hard way, let me show you why I finally stopped...").',
    'WISH-I-KNEW-SOONER CONFESSION (SOLO): Open Scene 1 with honest, relatable credibility ("I wasted way too much money on big-name brands before I realized why this actually holds up twice as long...").',
    'INSIDER WARNING TO A FRIEND (SOLO): Open Scene 1 speaking like a seasoned pro pulling the viewer aside ("Most people pick the wrong option here because they look at the label instead of the one detail that actually matters...").',
    'SIDE-BY-SIDE PROOF CHALLENGE (SOLO): Open Scene 1 creating an instant visual test ("Put what you normally use next to this for ten seconds and you\'ll see right away why I never went back...").'
  ];

  const DIALOGUE_PROMPT_RE = /\b(2\s*(?:ppl|people|friends|guys|girls|men|women|coworkers|buddies)|two\s*(?:people|friends|guys|girls|men|women|coworkers)|talking|chatting|conversation|dialogue|interview|skit|podcast)\b/i;

  // Rich default looks per voice so characters automatically start with distinct hair & outfits
  const CHARACTER_STYLES = {
    ava:         { skin: '#f1c29b', hair: '#2c1e18', hairStyle: 'long',     outfit: 'jacket',  shirt: '#6366f1', accent: '#a5b4fc', accessory: 'none' },
    emma:        { skin: '#e8b08a', hair: '#7c3f1d', hairStyle: 'ponytail', outfit: 'sweater', shirt: '#ec4899', accent: '#fbcfe8', accessory: 'none' },
    jenny:       { skin: '#fde0c8', hair: '#b78338', hairStyle: 'bob',      outfit: 'blazer',  shirt: '#334155', accent: '#c7d2fe', accessory: 'glasses' },
    aria:        { skin: '#c68658', hair: '#1a1715', hairStyle: 'curly',    outfit: 'hoodie',  shirt: '#9f1239', accent: '#fda4af', accessory: 'none' },
    michelle:    { skin: '#9c6137', hair: '#1a1715', hairStyle: 'bun',      outfit: 'blazer',  shirt: '#10b981', accent: '#a7f3d0', accessory: 'round' },
    guy:         { skin: '#d99b72', hair: '#1e1b18', hairStyle: 'quiff',    outfit: 'hoodie',  shirt: '#0ea5e9', accent: '#bae6fd', accessory: 'none' },
    brian:       { skin: '#8d5524', hair: '#161412', hairStyle: 'fade',     outfit: 'jacket',  shirt: '#10b981', accent: '#a7f3d0', accessory: 'none' },
    christopher: { skin: '#e2ad84', hair: '#3b2417', hairStyle: 'sidepart', outfit: 'blazer',  shirt: '#334155', accent: '#cbd5e1', accessory: 'glasses' },
    eric:        { skin: '#f1c29b', hair: '#6f3e21', hairStyle: 'messy',    outfit: 'polo',    shirt: '#d97706', accent: '#fde68a', accessory: 'none' },
    steffan:     { skin: '#c68658', hair: '#1a1715', hairStyle: 'slickback',outfit: 'tshirt',  shirt: '#6366f1', accent: '#a5b4fc', accessory: 'none' }
  };

  function normalizeVoiceId(v, fallback = 'ava') {
    const k = String(v || '').toLowerCase().trim();
    if (k === 'andrew') return 'guy';
    if (VALID_VOICES.has(k)) return k;
    return VALID_VOICES.has(fallback) ? fallback : 'ava';
  }

  // Detect when the user's prompt asks for a specific custom location outside the built-ins
  const BUILTIN_PLACE_RE = /\b(coffee\s*shop|cafe|office|coworking|gym|fitness|bakery|park\s*bench|bench|park|living\s*room|driveway|podcast\s*studio|studio|ski\s*gondola|gondola|chairlift|car|truck|suv|beach|airplane|plane|restaurant|bistro|diner|barbershop|salon|garage|workshop|space\s*station|spaceship|library|bookstore)\b/i;
  const NON_PLACE_RE = /\b(second|seconds|minute|minutes|moment|row|general|detail|short|brief|public|private|person|real\s*life|action|time|budget|phone|pocket|hand|hands|app|ad|ads|video|commercial|prompt|quote|quotes|background|way|end|start|first|last|fraction|style|tone|voice|charge|front|back|mind|place|world|life|line|stock|demand|touch|sync|turn|need|return|advance|fact|case|beat|music|song|track|vibe)\b/i;

  function extractCustomBackground(prompt) {
    const raw = String(prompt || '').trim();
    // Explicit "background of/is/in X" or "set in/on/at X"
    const explicit = raw.match(/\b(?:background\s+(?:of|is|in|at|on|showing|with)|set\s+(?:in|on|at|inside)|setting\s+(?:is|in|at|on))\s+(?:a|an|the)?\s*([a-z][a-z\s-]{2,34}?)(?=\s+(?:talking|chatting|about|for|with|and|that|which|where|while|promoting)\b|[.,!?;"]|$)/i);
    if (explicit) {
      const cand = explicit[1].trim();
      if (cand.length >= 3 && !BUILTIN_PLACE_RE.test(cand) && !NON_PLACE_RE.test(cand)) return cand;
    }
    // Natural location phrasing: "in a bowling alley", "on a yacht", "at a rooftop pool"
    const locRe = /\b(?:inside|riding\s+(?:in|on)?|on\s+board|at|in|on)\s+(?:a|an|the)\s+([a-z][a-z\s-]{2,30}?)(?=\s+(?:talking|chatting|discussing|about|for|with|and|that|which|where|while|promoting|showing|explaining|holding)\b|[.,!?;"]|$)/gi;
    let m;
    while ((m = locRe.exec(raw)) !== null) {
      const cand = m[1].trim();
      const words = cand.split(/\s+/).filter(Boolean);
      if (cand.length >= 3 && words.length <= 4 && !BUILTIN_PLACE_RE.test(cand) && !NON_PLACE_RE.test(cand)) {
        return cand;
      }
    }
    return '';
  }

  function detectSetting(prompt) {
    const l = String(prompt || '').toLowerCase();
    // Specific 2D illustrated interiors first so "in a ski gondola" or "inside a car" always wins cleanly!
    if (/\b(ski\s*gondola|gondola|chairlift|ski\s*lift|skiing|snowboard|ski\s*resort)\b/.test(l)) return 'gondola';
    if (/\b(park\s*bench|(?:sit|sitting|seated)\s+(?:on\s+(?:a|the)\s+)?bench|on\s+(?:a|the)\s+bench|bench\s+in\s+(?:a|the)\s+park)\b/.test(l)) return 'park-bench';
    if (/\b((?:in|inside)\s+(?:a|an|the|his|her|my|their|our)\s+(?:car|truck|suv|jeep|van|tesla|vehicle|sedan)|driving\s+(?:a\s+)?(?:car|truck|around|down)|road\s*trip|commut(?:e|ing)|driver'?s?\s+seat)\b/.test(l)) return 'car';
    if (/\b(beach|ocean|surf|tropical|island|yacht|boardwalk|sunset\s*coast)\b/.test(l)) return 'beach';
    if (/\b(airplane|plane|flight|private\s*jet|airport\s*lounge)\b/.test(l)) return 'airplane';
    if (/\b(barber|barbershop|hair\s*salon|salon|spa|boutique|nail\s*studio)\b/.test(l)) return 'salon';
    if (/\b(space\s*station|spaceship|rocket|astronaut|mars|outer\s*space)\b/.test(l)) return 'space';
    if (/\b(library|bookstore|classroom|lecture\s*hall|study\s*hall)\b/.test(l)) return 'library';
    if (/\b(auto\s*shop|mechanic|workshop|repair\s*shop|in\s+(?:a|the|his|my)\s+garage)\b/.test(l)) return 'garage';
    if (/\b(coffee|cafe|latte|barista|cold brew|espresso|tea|matcha)\b/.test(l)) return 'cafe';
    if (/\b(gym|workout|fitness|pilates|yoga|hiit|lift|reps|protein|trainer|coach)\b/.test(l)) return 'gym';
    if (/\b(bakery|croissant|bread|cake|pastry|cookie)\b/.test(l)) return 'bakery';
    if (/\b(restaurant|bistro|diner|steakhouse|sushi|pizza|burger|taco|bar|pub|lounge|chef|food)\b/.test(l)) return 'restaurant';
    if (/\b(driveway|car\s*wash|auto|detailing|lawn|yard|landscap|roof|house|porch|street|neighborhood|pressure wash|delivery|mover)\b/.test(l)) return 'street';
    if (/\b(home|living room|couch|sofa|apartment|family|parent|teen|dmv|permit|study|clean|maid|pet|dog|cat)\b/.test(l)) return 'home';
    if (/\b(park|outside|outdoor|walk|run|travel|hike|nature)\b/.test(l)) return 'outdoor';
    if (/\b(office|work|coworker|desk|meeting|startup|team|saas|laptop|app|software|website)\b/.test(l)) return 'office';
    return 'studio';
  }

  const SETTING_PROMPT_PHRASES = {
    gondola: 'in a ski gondola',
    'park-bench': 'sitting on a park bench',
    car: 'inside a car',
    beach: 'on a tropical beach',
    airplane: 'on an airplane',
    restaurant: 'at a restaurant',
    salon: 'at a barbershop',
    garage: 'in a garage',
    space: 'in a space station',
    library: 'in a cozy library',
    cafe: 'at a coffee shop',
    office: 'in a modern office',
    home: 'in a living room',
    street: 'in a neighborhood driveway',
    gym: 'at a gym',
    bakery: 'at a bakery',
    outdoor: 'in a sunny park',
    studio: 'in a podcast studio'
  };

  function getSettingPhrase(setting, customPlace) {
    if (setting && setting !== 'custom' && SETTING_PROMPT_PHRASES[setting]) {
      return SETTING_PROMPT_PHRASES[setting];
    }
    const q = String(customPlace || '').trim();
    if (!q) return 'in a studio';
    if (/^(?:in|on|at|inside|sitting\s+on|riding\s+in)\b/i.test(q)) return q;
    const art = /^[aeiou]/i.test(q) ? 'an' : 'a';
    return `in ${art} ${q}`;
  }

  // Matches any location clause in the prompt (including "on a ski mountain", "in a ski gondola", "at a coffee shop", etc.)
  const ANY_PLACE_CLAUSE_RE = /\b(?:(?:sitting|standing|riding|driving|hanging\s+out|filming|set)\s+)?(?:inside|in|on|at)\s+(?:a|an|the|this|my|his|her|their|our)\s+(?:(?:sunny|snowy|tropical|cozy|modern|busy|local|neighborhood|artisan|podcast|ski|fitness|auto|outer)\s+){0,2}(?:ski\s*(?:gondola|mountain|lift|slope|slopes|resort)|gondola|chairlift|mountain|slopes|park\s*bench|bench|park|beach|ocean|car|truck|suv|vehicle|airplane|plane|flight|restaurant|bistro|diner|bar|barbershop|salon|garage|workshop|space\s*station|spaceship|library|bookstore|coffee\s*shop|cafe|office|living\s*room|couch|sofa|home|driveway|gym|bakery|studio)\b/gi;

  function updatePromptLocation(promptText, newSetting, customPlace, prevCustomPlace) {
    const raw = String(promptText || '').trim();
    const newPhrase = getSettingPhrase(newSetting, customPlace);
    if (!raw) return newPhrase;

    let updated = raw;
    let replaced = false;

    // 1. Replace any explicit "background of/is X" clause
    const bgClauseRe = /\b(background\s+(?:of|is|in|at|on|showing|with)\s+)(?:a|an|the)?\s*[a-z][a-z\s-]{2,34}?(?=\s+(?:talking|chatting|about|for|with|and|that|which|where|while|promoting)\b|[.,!?;"]|$)/gi;
    if (bgClauseRe.test(updated)) {
      updated = updated.replace(bgClauseRe, newPhrase);
      replaced = true;
    }

    // 2. Replace previous custom place if user switched from one custom scene to another
    if (prevCustomPlace && prevCustomPlace.trim().length >= 3) {
      const escPrev = escapeRegex(prevCustomPlace.trim());
      const prevRe = new RegExp('\\b(?:(?:sitting|standing|riding|set)\\s+)?(?:inside|in|on|at)\\s+(?:a|an|the|this)?\\s*' + escPrev + '\\b', 'gi');
      if (prevRe.test(updated)) {
        updated = updated.replace(prevRe, newPhrase);
        replaced = true;
      }
    }

    // 3. Replace any known built-in location phrase ("on a ski mountain", "in a ski gondola", "at a coffee shop", etc.)
    if (ANY_PLACE_CLAUSE_RE.test(updated)) {
      ANY_PLACE_CLAUSE_RE.lastIndex = 0;
      updated = updated.replace(ANY_PLACE_CLAUSE_RE, newPhrase);
      replaced = true;
    }

    if (!replaced) {
      updated = updated.replace(/\s*[.]$/, '') + ', ' + newPhrase;
    }
    return updated.replace(/\s+/g, ' ').trim();
  }

  // Also scrub/adapt stray old-location mentions inside generated script narration or social captions!
  function adaptTextForNewLocation(text, newSetting, customPlace, prevCustomPlace) {
    const raw = String(text || '');
    if (!raw) return raw;
    const newPhrase = getSettingPhrase(newSetting, customPlace);
    let out = raw;
    if (prevCustomPlace && prevCustomPlace.trim().length >= 3) {
      const escPrev = escapeRegex(prevCustomPlace.trim());
      out = out.replace(new RegExp('\\b(?:inside|in|on|at)\\s+(?:a|an|the|this)?\\s*' + escPrev + '\\b', 'gi'), newPhrase);
    }
    ANY_PLACE_CLAUSE_RE.lastIndex = 0;
    out = out.replace(ANY_PLACE_CLAUSE_RE, newPhrase);
    return out;
  }

  // ---- Automatic Location-Matched Character Wardrobes ----
  // Dresses each cast member appropriately for the chosen location (ski gondola -> ski jacket, ski pants, goggles & helmet;
  // beach -> T-shirt, shorts/swim trunks & sunglasses; gym -> athletic shorts & tank/tee, etc.) while keeping skin, hair & voice intact!
  const SETTING_WARDROBES = {
    gondola: [
      { outfit: 'jacket', customOutfit: 'red ski jacket', shirt: '#dc2626', bottoms: 'ski-pants', bottomColor: '#1e293b', customBottoms: 'ski pants', customHair: 'black ski helmet', accessory: 'none', customFacewear: 'ski goggles' },
      { outfit: 'jacket', customOutfit: 'blue and white ski windbreaker', shirt: '#0ea5e9', bottoms: 'ski-pants', bottomColor: '#334155', customBottoms: 'ski pants', customHair: 'white ski helmet', accessory: 'none', customFacewear: 'ski goggles' }
    ],
    beach: [
      { outfit: 'tshirt', customOutfit: '', shirt: '#0ea5e9', bottoms: 'swim-trunks', bottomColor: '#f59e0b', customBottoms: '', customHair: '', accessory: 'sunglasses', customFacewear: '' },
      { outfit: 'tshirt', customOutfit: 'hawaiian shirt', shirt: '#14b8a6', bottoms: 'shorts', bottomColor: '#a89070', customBottoms: '', customHair: '', accessory: 'sunglasses', customFacewear: '' }
    ],
    gym: [
      { outfit: 'tshirt', customOutfit: 'tank top', shirt: '#10b981', bottoms: 'athletic-shorts', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'none', customFacewear: 'airpods' },
      { outfit: 'tshirt', customOutfit: '', shirt: '#334155', bottoms: 'athletic-shorts', bottomColor: '#0f172a', customBottoms: '', customHair: 'headband', accessory: 'none', customFacewear: '' }
    ],
    office: [
      { outfit: 'blazer', customOutfit: '', shirt: '#334155', bottoms: 'slacks', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'glasses', customFacewear: '' },
      { outfit: 'polo', customOutfit: 'button up', shirt: '#0ea5e9', bottoms: 'chinos', bottomColor: '#334155', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    bakery: [
      { outfit: 'sweater', customOutfit: 'chef apron', shirt: '#9f1239', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' },
      { outfit: 'sweater', customOutfit: '', shirt: '#d97706', bottoms: 'jeans', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    restaurant: [
      { outfit: 'blazer', customOutfit: '', shirt: '#1e293b', bottoms: 'slacks', bottomColor: '#0f172a', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' },
      { outfit: 'sweater', customOutfit: '', shirt: '#9f1239', bottoms: 'slacks', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    space: [
      { outfit: 'jacket', customOutfit: 'astronaut spacesuit', shirt: '#f8fafc', bottoms: 'ski-pants', bottomColor: '#e2e8f0', customBottoms: '', customHair: '', accessory: 'none', customFacewear: 'visor' },
      { outfit: 'jacket', customOutfit: 'astronaut spacesuit', shirt: '#e2e8f0', bottoms: 'ski-pants', bottomColor: '#cbd5e1', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    garage: [
      { outfit: 'jacket', customOutfit: 'red flannel', shirt: '#b91c1c', bottoms: 'jeans', bottomColor: '#1e3a8a', customBottoms: '', customHair: 'navy baseball cap', accessory: 'none', customFacewear: '' },
      { outfit: 'tshirt', customOutfit: '', shirt: '#334155', bottoms: 'cargo-shorts', bottomColor: '#475569', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    'park-bench': [
      { outfit: 'jacket', customOutfit: '', shirt: '#10b981', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'sunglasses', customFacewear: '' },
      { outfit: 'hoodie', customOutfit: '', shirt: '#6366f1', bottoms: 'shorts', bottomColor: '#a89070', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    outdoor: [
      { outfit: 'tshirt', customOutfit: '', shirt: '#10b981', bottoms: 'shorts', bottomColor: '#a89070', customBottoms: '', customHair: '', accessory: 'sunglasses', customFacewear: '' },
      { outfit: 'hoodie', customOutfit: '', shirt: '#0ea5e9', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    street: [
      { outfit: 'polo', customOutfit: '', shirt: '#0ea5e9', bottoms: 'shorts', bottomColor: '#a89070', customBottoms: '', customHair: 'navy baseball cap', accessory: 'none', customFacewear: '' },
      { outfit: 'tshirt', customOutfit: '', shirt: '#334155', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    home: [
      { outfit: 'hoodie', customOutfit: '', shirt: '#6366f1', bottoms: 'joggers', bottomColor: '#475569', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' },
      { outfit: 'sweater', customOutfit: '', shirt: '#ec4899', bottoms: 'joggers', bottomColor: '#334155', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    cafe: [
      { outfit: 'sweater', customOutfit: '', shirt: '#d97706', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' },
      { outfit: 'jacket', customOutfit: '', shirt: '#334155', bottoms: 'chinos', bottomColor: '#a89070', customBottoms: '', customHair: '', accessory: 'glasses', customFacewear: '' }
    ],
    car: [
      { outfit: 'jacket', customOutfit: '', shirt: '#334155', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'sunglasses', customFacewear: '' },
      { outfit: 'hoodie', customOutfit: '', shirt: '#0ea5e9', bottoms: 'jeans', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    airplane: [
      { outfit: 'hoodie', customOutfit: '', shirt: '#334155', bottoms: 'joggers', bottomColor: '#475569', customBottoms: '', customHair: '', accessory: 'none', customFacewear: 'headphones' },
      { outfit: 'sweater', customOutfit: '', shirt: '#0ea5e9', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ],
    studio: [
      { outfit: 'hoodie', customOutfit: '', shirt: '#6366f1', bottoms: 'jeans', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'none', customFacewear: 'headphones' },
      { outfit: 'jacket', customOutfit: '', shirt: '#10b981', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: 'headphones' }
    ],
    library: [
      { outfit: 'sweater', customOutfit: 'cardigan', shirt: '#7c3f1d', bottoms: 'chinos', bottomColor: '#a89070', customBottoms: '', customHair: '', accessory: 'round', customFacewear: '' },
      { outfit: 'sweater', customOutfit: '', shirt: '#1e3a8a', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'glasses', customFacewear: '' }
    ],
    salon: [
      { outfit: 'tshirt', customOutfit: '', shirt: '#18181b', bottoms: 'jeans', bottomColor: '#1e293b', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' },
      { outfit: 'jacket', customOutfit: '', shirt: '#6366f1', bottoms: 'jeans', bottomColor: '#284266', customBottoms: '', customHair: '', accessory: 'none', customFacewear: '' }
    ]
  };

  function resolveWardrobeKey(setting, customBackground) {
    if (setting && setting !== 'custom' && SETTING_WARDROBES[setting]) return setting;
    const q = String(customBackground || '').toLowerCase();
    if (/\b(ski|gondola|snow|alps|mountain|chairlift|lodge|winter)\b/.test(q)) return 'gondola';
    if (/\b(beach|ocean|surf|pool|island|tropical|yacht|boat|resort)\b/.test(q)) return 'beach';
    if (/\b(gym|workout|fitness|track|court|basketball|sports)\b/.test(q)) return 'gym';
    if (/\b(space|spaceship|rocket|mars|moon|astronaut)\b/.test(q)) return 'space';
    if (/\b(office|boardroom|conference|work)\b/.test(q)) return 'office';
    if (/\b(kitchen|bakery|chef)\b/.test(q)) return 'bakery';
    if (/\b(garage|mechanic|workshop)\b/.test(q)) return 'garage';
    if (/\b(plane|airplane|jet|flight)\b/.test(q)) return 'airplane';
    if (/\b(library|school|classroom|college)\b/.test(q)) return 'library';
    if (/\b(restaurant|bar|bistro|dinner)\b/.test(q)) return 'restaurant';
    if (/\b(park|bench|trail|hike|camping)\b/.test(q)) return 'outdoor';
    return '';
  }

  function applySettingWardrobe(cast, setting, customBackground) {
    if (!Array.isArray(cast) || !cast.length) return;
    const key = resolveWardrobeKey(setting, customBackground);
    const list = SETTING_WARDROBES[key];
    if (!list) return;
    cast.forEach((member, idx) => {
      const look = list[idx % list.length];
      Object.assign(member, look);
      // For beach, give female characters casual shorts instead of boardshorts if using slot 0
      if (key === 'beach' && member.gender === 'female' && member.bottoms === 'swim-trunks') {
        member.bottoms = 'shorts';
        member.bottomColor = '#f1f5f9';
        member.shirt = '#f472b6';
      }
    });
  }

  function detectMusicVibe(prompt, setting) {
    const l = String(prompt || '').toLowerCase();
    // 1. Respect explicit music / beat requests in the user's prompt first!
    if (/\b(no\s+music|without\s+music|voices?\s+only|mute\s+music|silent\s+background)\b/.test(l)) return 'none';
    if (/\b(hip[- ]?hop|trap|rap\s*beat|808|boom[- ]?bap|drill|hard\s+beat|hype\s+beat)\b/.test(l)) return 'hiphop';
    if (/\b(lo[- ]?fi|chill\s*(?:beat|music|vibe)?|jazzy?|mellow|relaxed|calm\s*(?:beat|music)|study\s*beat)\b/.test(l)) return 'lofi';
    if (/\b(acoustic|guitar|indie|folk|country|warm\s*(?:beat|music)|cozy\s*(?:beat|music))\b/.test(l)) return 'acoustic';
    if (/\b(tropical|island|summer\s*(?:beat|music|vibe)|reggae|marimba|vacation\s*(?:beat|music))\b/.test(l)) return 'tropical';
    if (/\b(electronic|edm|synth|cyber|cinematic|epic|house\s*beat|techno|phonk|driving\s*beat|futuristic\s*music)\b/.test(l)) return 'cinematic';
    if (/\b(upbeat|pop\s*(?:beat|music)|energetic|fun\s*(?:beat|music)|happy\s*(?:beat|music)|catchy\s*(?:beat|music))\b/.test(l)) return 'upbeat';

    // 2. Otherwise match the vibe naturally to the setting & business
    if (setting === 'cafe' || setting === 'library' || setting === 'home') return 'lofi';
    if (setting === 'gym' || setting === 'garage') return 'hiphop';
    if (setting === 'gondola' || setting === 'park-bench' || setting === 'bakery' || setting === 'outdoor' || setting === 'street') return 'acoustic';
    if (setting === 'beach' || setting === 'restaurant') return 'tropical';
    if (setting === 'car' || setting === 'space' || setting === 'airplane' || setting === 'office') return 'cinematic';
    return 'upbeat';
  }

  // Extract exact brand/company name when the user puts it in quotes (e.g. "Acme Co", 'Quick Create')
  const META_QUOTED_RE = /\b(two|2|people|ppl|friends|guys|girls|talking|chatting|scene|video|commercial|ad|funny|casual|professional|natural|robotic|seconds?|minutes?|prompt|dialogue|script)\b/i;

  function extractQuotedBrand(prompt) {
    const raw = String(prompt || '');
    // Double quotes or smart quotes first (most reliable)
    const doubleRe = /["\u201C]([^"\u201D]{2,42})["\u201D]/g;
    let m;
    while ((m = doubleRe.exec(raw)) !== null) {
      const candidate = m[1].trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
      const wordCount = candidate.split(/\s+/).filter(Boolean).length;
      if (candidate.length >= 2 && wordCount <= 5 && !META_QUOTED_RE.test(candidate)) {
        return candidate;
      }
    }
    // Single quotes only when surrounded by non-word boundaries (ignores contractions like don't / Gavin's)
    const singleRe = /(?:^|[\s(])['\u2018]([^'\u2019]{2,36})['\u2019](?=[\s,.;:!?)"]|$)/g;
    while ((m = singleRe.exec(raw)) !== null) {
      const candidate = m[1].trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, '');
      const wordCount = candidate.split(/\s+/).filter(Boolean).length;
      if (candidate.length >= 2 && wordCount <= 4 && !META_QUOTED_RE.test(candidate)) {
        return candidate;
      }
    }
    return '';
  }

  function extractBrandFromPrompt(prompt) {
    const quoted = extractQuotedBrand(prompt);
    if (quoted) return quoted;

    const raw = String(prompt || '').trim();
    // Explicit "called X" / "named X" / "company X" / "brand X" / "app X"
    const namedRe = /\b(?:called|named|company(?:\s+called|\s+named)?|brand(?:\s+called|\s+named)?|business(?:\s+called|\s+named)?|app(?:\s+called|\s+named)?)\s+([A-Z][A-Za-z0-9'&.-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&.-]+){0,3})/;
    const namedMatch = raw.match(namedRe);
    const skip = new Set([
      'Make', 'Create', 'Generate', 'Write', 'Have', 'Keep', 'Show', 'Promote', 'Tell',
      'Two', 'One', 'Three', 'People', 'Friends', 'Guys', 'Girls', 'Coworkers', 'Men', 'Women',
      'My', 'Our', 'Your', 'Their', 'The', 'This', 'That', 'These', 'Those', 'It', 'They', 'We', 'You', 'I',
      'Scene', 'Video', 'Ad', 'Commercial', 'App', 'Company', 'Business', 'Brand', 'Product', 'Service', 'Website', 'Tool',
      'A', 'An', 'In', 'On', 'At', 'For', 'With', 'About', 'And', 'But', 'Or', 'So', 'Just', 'Really', 'Please', 'Could', 'Would', 'Should', 'Also', 'When', 'Where', 'What', 'Why', 'How'
    ]);
    if (namedMatch) {
      const cand = namedMatch[1].trim();
      if (!skip.has(cand.split(/\s+/)[0])) return cand;
    }

    const stripped = raw
      .replace(/^.*?\b(?:talking|chatting|conversation|discussing|speaking|scene)\s+(?:at\s+[^,]+?\s+)?(?:about|regarding|on)\s+/i, '')
      .replace(/^(?:make|create|generate|write|promote)\s+(?:a|an|me\s+a)?\s*(?:\d+\s*(?:sec|second|min|minute)s?\s+)?(?:video\s+)?(?:ad|commercial|scene)\s+(?:for|about|with)?\s*/i, '')
      .trim();

    const capRe = /\b([A-Z][A-Za-z0-9'&-]+(?:\s+(?:&|and)?\s*[A-Z][A-Za-z0-9'&-]+){0,2})\b/g;
    let cm;
    while ((cm = capRe.exec(stripped)) !== null) {
      const cand = cm[1].trim();
      if (!skip.has(cand.split(/\s+/)[0])) return cand;
    }
    return '';
  }

  // Strictly extract ONLY a real product-action clause (never meta-prompt instructions!)
  const META_CLAUSE_RE = /\b(make a video|make an ad|this video|this ad|the video|the ad|commercial|scene|scenes|character|characters|voice|voices|robotic|foreign|accent|talking|chatting|conversation|dialogue|script|people|ppl|friends|guys|girls|coworkers|\d+\s*(?:sec|second|min|minute)s?|longer|shorter|faster|slower|pause|pauses|hair|outfit|outfits|sound|sounds|look like|looks like|make sure|should be|have it|keep it|don't make|sitting|standing)\b/i;

  // Convert prompt-side first-person ("helps me make my ad") into natural viewer-facing second-person ("helps you make your ad")
  function convertPromptPerspective(clause) {
    return String(clause || '')
      .replace(/\bmy\b/gi, (m) => (m[0] === 'M' ? 'Your' : 'your'))
      .replace(/\bmine\b/gi, (m) => (m[0] === 'M' ? 'Yours' : 'yours'))
      .replace(/\bmyself\b/gi, 'yourself')
      .replace(/\b(helps?|lets?|allows?|saves?|gives?|teaches?|shows?|guides?|trains?|coaches?|keeps?|gets?|brings?|for|to)\s+me\b/gi, '$1 you')
      .replace(/\bI'm\b/g, "you're")
      .replace(/\bI've\b/g, "you've")
      .replace(/\bI\s+(need|want|use|get|save|make|build|create|run|have)\b/g, 'you $1');
  }

  function extractProductPitch(prompt) {
    const raw = String(prompt || '').trim();
    const actionRe = /\b(?:that|which)\s+((?:comes?|brings?|helps?|lets?|allows?|makes?|turns?|tracks?|builds?|finds?|delivers?|bakes?|sells?|connects?|saves?|teaches?|generates?|creates?|fixes?|cleans?|washes?|details?|repairs?|upgrades?|transforms?|boosts?|cuts?|removes?|books?|plans?|organizes?|automates?|gives?|offers?|provides?|serves?|roasts?|designs?|prints?|ships?|manages?|counts?|guides?|preps?|prepares?|matches?|monitors?|protects?|trains?|coaches?|handles?|simplifies?|speeds?)\b[^.!?;]{6,110})/i;
    const m = raw.match(actionRe);
    if (!m) return '';
    // Cut off before any trailing meta-instruction or promo clause, and trim cleanly on a word boundary
    let clause = m[1]
      .replace(/\s*,?\s*\b(?:and\s+)?(?:make sure|have it|keep it|make it|so it|don't|do not|with \d|with two)\b.*$/i, '')
      .trim()
      .replace(/[,;:\s]+$/, '');
    if (clause.length > 82) {
      clause = clause.slice(0, 82).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '');
    }
    if (clause.length < 10 || META_CLAUSE_RE.test(clause)) return '';
    return convertPromptPerspective(clause);
  }

  function detectBusinessCategory(prompt) {
    const l = String(prompt || '').toLowerCase();
    if (/\b(bakery|croissant|bread|cake|coffee|cafe|latte|espresso|restaurant|pizza|burger|taco|sushi|catering|food|cookie|matcha|tea)\b/.test(l)) return 'food';
    if (/\b(detailing|car wash|auto|mechanic|lawn|landscap|clean|maid|plumb|roof|hvac|pressure wash|handyman|barber|salon|spa|massage|dental|mover|driveway|yard)\b/.test(l)) return 'service';
    if (/\b(gym|workout|fitness|pilates|yoga|hiit|lift|reps|protein|trainer|coach|nutrition|weight|run|marathon)\b/.test(l)) return 'fitness';
    if (/\b(dmv|permit|driver|drivers ed|tutor|course|class|school|exam|sat|study|learn|test prep|lesson)\b/.test(l)) return 'edu';
    if (/\b(app|software|saas|ai|tool|platform|website|automation|dashboard|plugin|tracker|generator)\b/.test(l)) return 'app';
    return 'general';
  }

  function extractOfferBadge(prompt) {
    const raw = String(prompt || '');
    const patterns = [
      /\b(buy\s+\d+\s+get\s+\d+\s+free)\b/i,
      /\b(\d+%\s*off(?:\s+\w+){0,2})\b/i,
      /\b(free\s+(?:trial|quote|estimate|delivery|shipping|consultation|demo))\b/i,
      /\b(100%\s*free|totally\s*free|free\s+to\s+try)\b/i,
      /\b(same[- ]day\s+(?:service|delivery|booking))\b/i,
      /\b(money[- ]back\s+guarantee|no\s+contracts?)\b/i
    ];
    for (const re of patterns) {
      const m = raw.match(re);
      if (m) return m[1].trim();
    }
    return '';
  }

  function buildSystemPrompt(durationSec, defaultVoice, seed, quotedBrand, isDialogueHint) {
    const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
    const wordTarget = durationSec === 10 ? '26-34' : durationSec === 30 ? '74-94' : '148-178';
    const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
    const angleList = isDialogueHint ? DIALOGUE_ANGLES : SOLO_ANGLES;
    const angle = angleList[seed % angleList.length];

    const structureGuide = isDialogueHint
      ? (durationSec === 10
          ? '3-SCENE DIALOGUE ARC: Scene 1 = Stop-scroll hook about a vivid result or pain -> Scene 2 = Concrete proof of what makes this business standout -> Scene 3 = Genuine personal endorsement + low-friction CTA.'
          : durationSec === 30
          ? '6-SCENE DIALOGUE ARC: Scene 1 = Stop-scroll result/pain hook -> Scene 2 = Specific reveal of what the business actually does -> Scene 3 = Realistic customer skepticism/objection (cost / effort / quality doubt) -> Scene 4 = Concrete proof that crushes the doubt -> Scene 5 = Undeniable emotional/practical payoff -> Scene 6 = Confident friend-level endorsement + compelling CTA.'
          : '9-SCENE DIALOGUE ARC: Scene 1 = Stop-scroll hook -> Scene 2 = Relatable frustration of the old way -> Scene 3 = Specific reveal of the business -> Scene 4 = Concrete walkthrough of how smooth/high-quality it is -> Scene 5 = Realistic customer objection -> Scene 6 = Proof knockdown -> Scene 7 = Standout bonus detail/quality -> Scene 8 = Trust & social proof -> Scene 9 = Confident personal endorsement + clear CTA.')
      : (durationSec === 10
          ? '3-SCENE SOLO DIRECT-TO-CAMERA ARC: Scene 1 = First-person hook directly to the viewer ("you") -> Scene 2 = Concrete proof of what this business delivers -> Scene 3 = Personal endorsement + clear CTA to the viewer.'
          : durationSec === 30
          ? '6-SCENE SOLO DIRECT-TO-CAMERA ARC: Scene 1 = Stop-scroll hook talking directly to "you" -> Scene 2 = Reveal the business and what it actually does -> Scene 3 = Voice the viewer\'s doubt yourself ("Now I know what you might be thinking...") -> Scene 4 = Crush that doubt with concrete proof -> Scene 5 = Real-world payoff you feel right away -> Scene 6 = Confident personal recommendation + clear CTA.'
          : '9-SCENE SOLO DIRECT-TO-CAMERA ARC: Scene 1 = Hook directly to "you" -> Scene 2 = Frustration of the old way -> Scene 3 = Introduce the business -> Scene 4 = Concrete walkthrough -> Scene 5 = Address the viewer\'s #1 doubt rhetorically -> Scene 6 = Proof knockdown -> Scene 7 = Standout quality detail -> Scene 8 = Why everyone you tell switches -> Scene 9 = Confident endorsement + clear CTA.');

    const povRule = isDialogueHint
      ? '2. PROVEN CONVERSION ARC & CONTINUITY: ' + structureGuide + ' CRITICAL: Keep strict conversational continuity — never have a speaker react to a feature or brand the other speaker has not introduced yet!'
      : '2. STRICT SOLO FIRST-PERSON POV: ' + structureGuide + ' CRITICAL: There is ONLY ONE speaker talking straight to the camera ("I" / "we" talking directly to "you"). NEVER speak in third person ("he", "she", "this guy", "someone", or referring to yourself by name). NEVER reply as if a second invisible person asked a question (no "Not at all!", "Hands down yes!", "Send me the link!").';

    return [
      'You are a top-tier direct-response strategist writing for an educated, seasoned industry veteran who has spent years in this exact field.',
      'Turn the user request into a deeply credible, persuasive, 100% prompt-faithful American English commercial script in STRICT JSON (no markdown fences).',
      '',
      'AUTHORITY, SCROLL-STOPPING 3-5 SECOND HOOK & COMPARATIVE PERSUASION RULES:',
      '1. IRRESISTIBLE, HIGH-CONVICTION FIRST 3-5 SECONDS (SCENE 1 IS EVERYTHING): Make Scene 1 genuinely impossible to scroll past! Hook the viewer within the FIRST 4 WORDS using REAL PERSONAL STAKES (wasted money, lost hours, or a specific costly mistake tied directly to THIS exact business/product — NEVER generic phrasing like "in this space" or slow warm-ups like "After years of...", "Have you ever...", "Hey guys"). Keep Scene 1 punchy (10-16 words, ~3.5-4.5s) and leave an open curiosity loop that forces them to keep watching Scene 2 to see the answer! Set "hookHeadline" to 3-5 bold, curiosity-triggering uppercase words (max 32 chars, e.g. "BEFORE YOU OVERPAY AGAIN", "STOP DOING THIS THE HARD WAY", "WHAT BIG BRANDS WON\'T TELL YOU").',
      '2. SOUND EDUCATED & EXPERIENCED IN THIS EXACT SPACE (MANDATORY): Write as someone who has worked in or studied this industry for years — calm, articulate, observant, and genuinely knowledgeable. Weave in 1-2 accurate, domain-specific insights relevant to the prompt\'s topic (e.g. real craft, materials, workflow efficiency, consistency, maintenance, formulation, or process details) explained clearly in plain spoken English so the viewer immediately trusts their expertise.',
      '3. PROVE WHY THIS BEATS THE ALTERNATIVE NATURALLY (MANDATORY): Clearly explain WHY this business is a much smarter choice than what people normally settle for (competitors cutting corners, slow waiting rooms, overpriced subscriptions, stale chain stores) using concrete, everyday reasoning.',
      '4. NATURAL, HUMAN PERSUASION — ZERO ROBOTIC BUZZWORDS (CRITICAL): Sound like a real, articulate, experienced human speaking naturally out loud — NEVER like a corporate brochure or a script with pasted-in sales phrases! NEVER drop stiff, unnatural clichés like "effortlessly outclasses", "decisively outperforms", "unbeatable value", "far superior craftsmanship", "engineered to be", or "remarkably affordable". Instead, weave confidence and stronger value organically into smooth, everyday spoken sentences (for example, explaining clearly why you get way more quality for your money than with big-name competitors, without sounding scripted or cheap). Read every line mentally out loud: if a real person wouldn\'t actually say it in conversation, rewrite it.',
      povRule,
      '5. HOOK ANGLE: ' + angle,
      '6. ZERO JUVENILE SLANG OR EMPTY FILLER: Avoid both stiff corporate-speak AND juvenile slang ("say less", "bro", "dude", "stop scrolling", "honestly so easy"). Aim for the sweet spot: smart, warm, persuasive, natural American conversation.',
      '6. NEVER ECHO PROMPT DIRECTIONS: Never repeat meta-instructions aloud (no "2 people talking", "make sure it...", "in a coffee shop", "sound natural"). Talk ONLY about the real product/business.',
      '7. EXACT BRAND NAME: ' + (quotedBrand
        ? 'The user explicitly specified the exact company/product name "' + quotedBrand + '". You MUST set "brand" to "' + quotedBrand + '" verbatim and use that EXACT name whenever mentioned — NEVER rename, spell differently, or invent another company name.'
        : 'Use the EXACT company/app/product name from the prompt as "brand" — NEVER rename, alter, or invent a different brand name.'),
      '8. CAST & DIALOGUE: ' + (isDialogueHint
        ? 'Set isDialogue=true and create 2 characters in "cast" with distinct voices (female: ava/emma/jenny/aria/michelle; male: guy/brian/christopher/eric/steffan — e.g. "2 guys" -> guy & brian; "2 women" -> ava & emma; default 2 people -> ava & guy). Alternate speakerIdx (0 and 1) naturally across scenes!'
        : 'Set isDialogue=false, put ONLY 1 character in "cast" using voice "' + normalizeVoiceId(defaultVoice) + '", and set speakerIdx=0 for EVERY scene.'),
      '9. ON-SCREEN PROOF CARD ("appDemo" & "offerBadge"): Fill "appDemo" with 3 crisp, substantive comparative advantages showing expert-level value (max 34 chars each — e.g., "Zero shortcuts on materials", "Transparent upfront pricing", "Built for repeatable results") and a sharp "demoTitle" (max 24 chars). Set "offerBadge" to the prompt\'s promo if given, or a credible trust badge like "Built to Higher Standards" / "Proven Performance" / "Free to Try".',
      '10. CAMERA SHOTS: Mix shots naturally: ' + (isDialogueHint ? '"two-shot" (both talking), "speaker-closeup", "phone-demo" (live on-screen proof card), and "cta-finale" (final scene ONLY).' : '"speaker-closeup" (direct to camera), "phone-demo" (beside live on-screen proof card), and "cta-finale" (final scene ONLY).'),
      '11. PACING: Return EXACTLY ' + sceneCount + ' scenes totaling ' + durationSec + 's (~' + perSceneSec + 's each), ' + wordTarget + ' total spoken words.',
      '12. ARTICULATE, PRONUNCIATION-SAFE SPEECH: Use natural contractions (it\'s, you\'re, I\'ve, don\'t) and well-paced, confident sentences that sound educated yet warm and human. Spell out awkward symbols/abbreviations as spoken words ("twenty four seven", "five star", "sixty seconds", "versus") so the voice never stumbles. Avoid choppy fragments, ellipses (...), slashes, or excessive commas. Keep each scene to 1-2 flowing sentences (6-19 words).',
      '13. NEVER SAY CHARACTER NAMES OUT LOUD AND NEVER PUT "Name:" OR "Host:" PREFIXES IN NARRATION. Put ONLY spoken words in "narration" — no "Marcus: ...", no "Voiceover: ...", no "Hey Chloe", no "Right, Sam?". Names belong ONLY in the cast array.',
      '14. Say the brand name 1 to 2 times naturally in the whole script (never spam it). Speak to the viewer in natural second person ("your") on recommendations and CTAs — ALWAYS say "Start your ad today" / "Book your spot", NEVER "Start my ad" or "Book my spot", and always spell "ad" (advertisement) with one "d". Plain spoken text only: no emojis, no hashtags, no ALL CAPS (except acronyms like DMV, AI), no em dashes, no stage directions or parentheses.',
      '',
      'JSON SCHEMA:',
      '{"brand":"' + (quotedBrand ? quotedBrand.replace(/"/g, '\\"') : 'Exact Brand/App Name') + '","hookHeadline":"3-5 punchy uppercase words for first 3s","setting":"gondola|car|beach|airplane|restaurant|salon|garage|space|library|cafe|gym|office|bakery|outdoor|home|street|studio","customBackground":"2-4 word place ONLY if prompt specifies a location outside the 17 built-ins else empty string","musicVibe":"upbeat|lofi|hiphop|acoustic|tropical|cinematic|none","accentColor":"#hex","cta":"2-4 word action CTA","offerBadge":"short promo or trust badge","caption":"persuasive social caption + 4 hashtags","isDialogue":' + (isDialogueHint ? 'true' : 'false') + ',"cast":[{"name":"First Name","voice":"ava|emma|jenny|aria|michelle|guy|brian|christopher|eric|steffan"}],"appDemo":{"demoTitle":"Punchy proof title","steps":["Specific benefit 1","Specific benefit 2","Specific benefit 3"]},"scenes":[{"beat":"short beat","speakerIdx":0,"emotion":"happy|curious|surprised|excited|thinking","shot":"' + (isDialogueHint ? 'two-shot' : 'speaker-closeup') + '|phone-demo|cta-finale","demoStepIdx":0,"duration":' + perSceneSec + ',"narration":"Exact natural spoken English line"}]}'
    ].join('\n');
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Make every spoken line sound fluent & human for the TTS voice:
  //  - strips script-style speaker/narrator prefixes ("Marcus: ...", "Voiceover: ...", "Host: ...", "Person 1: ...")
  //  - strips ALL vocative character names (including own name & repeated partner names)
  //  - in solo mode, fixes accidental third-person self-narration ("He switched..." / "Marcus found...")
  //    and removes phantom replies to an invisible second speaker ("Not at all, ...", "Hands down yes, ...")
  //  - fixes imperative CTA pronoun slips ("Start my ad" -> "Start your ad") & "add"->"ad" typos
  function sanitizeSpokenLine(text, names, brand, opts) {
    const isSolo = Boolean(opts && opts.isSolo);
    let s = String(text || '').trim();

    // 1. Strip script-format leading speaker/narrator/stage prefixes
    s = s.replace(/^(?:(?:speaker|person|scene)\s*\d+|voiceover|narrator|host|announcer|on\s+screen|cut\s+to|[A-Z][a-z]{1,15}(?:\s+[A-Z][a-z]{1,15})?)\s*:\s*/i, '');

    s = s
      .replace(/\([^)]*\)|\[[^\]]*\]|\*[^*]*\*/g, ' ')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/#\w+/g, '')
      .replace(/\s*[\u2014\u2013]\s*|\s+-\s+/g, ', ')
      .replace(/&/g, ' and ')
      .replace(/["\u201C\u201D]/g, '')
      .replace(/\u2026|\.{2,}/g, ',')
      .replace(/\s*;\s*/g, ', ')
      .replace(/!{2,}/g, '!')
      .replace(/\?{2,}/g, '?');

    const brandLower = String(brand || '').toLowerCase();
    const safeNames = Array.from(new Set(
      (names || [])
        .map((n) => String(n || '').trim())
        .filter((n) => n.length > 1 && (!brandLower || !new RegExp('\\b' + escapeRegex(n.toLowerCase()) + '\\b').test(brandLower)))
    ));

    // In solo mode, convert accidental third-person self-narration into natural first-person ("I")!
    if (isSolo) {
      const thirdVerbs = {
        switches: 'switch', switched: 'switched', uses: 'use', used: 'used',
        loves: 'love', loved: 'loved', tries: 'try', tried: 'tried',
        finds: 'find', found: 'found', gets: 'get', got: 'got',
        wants: 'want', wanted: 'wanted', needs: 'need', needed: 'needed',
        saves: 'save', saved: 'saved', keeps: 'keep', kept: 'kept',
        starts: 'start', started: 'started', books: 'book', booked: 'booked',
        has: 'have', had: 'had', was: 'was', is: 'am',
        couldn: 'couldn', didn: 'didn', doesn: 'don', won: 'won', can: 'can'
      };
      const verbList = Object.keys(thirdVerbs).join('|');
      const subjectNames = safeNames.length ? '|(?:' + safeNames.map(escapeRegex).join('|') + ')' : '';
      const thirdRe = new RegExp('(^|[.!?]\\s+)(?:he|she' + subjectNames + ')\\s+(?:just\\s+|finally\\s+|recently\\s+|honestly\\s+|always\\s+)?(' + verbList + ')\\b', 'gi');
      s = s.replace(thirdRe, (m, lead, verb) => {
        const advMatch = m.match(/\b(just|finally|recently|honestly|always)\b/i);
        const mapped = thirdVerbs[verb.toLowerCase()] || verb;
        return lead + 'I ' + (advMatch ? advMatch[1].toLowerCase() + ' ' : '') + mapped;
      });
      // Fix "He's been..." / "She's been..." / "He's using..." at start of sentence in solo mode
      s = s.replace(/(^|[.!?]\s+)(?:he|she)'s\s+(been|using|loving|switching|booking|trying|saving|getting|finally|so|really)\b/gi,
        (m, lead, next) => lead + (next.toLowerCase() === 'been' ? "I've been" : "I'm " + next));
      // Fix "his/her" following a converted solo "I ..." sentence when clearly self-referential ("I switched... and got his car" -> "my car")
      s = s.replace(/(\bI\b[^.!?]{0,48}\b(?:got|switched|booked|upgraded|cleaned|saved|passed|finished|fixed|love|loved|used)\s+)(?:his|her)\b/gi, '$1my');
      // Strip phantom replies to an invisible partner at the start of a solo line
      s = s.replace(/^(?:not at all|not even close|hands down yes|yeah|yep|totally|right|wait|hold on|say less|send me the link)[,!?.]\s+/i, '');
    }

    const starters = 'hey|hi|oh|okay|ok|so|yo|look|listen|well|wow|wait|hold on|come on|seriously|really|dude|man|honestly|right|yeah|no|trust me|believe me|tell me|see|guess what|you know|i mean|actually';

    safeNames.forEach((name) => {
      const n = escapeRegex(name);
      // Script prefix mid-text after sentence end ("... Chloe: ...")
      s = s.replace(new RegExp('(^|[.!?]\\s+)' + n + '\\s*:\\s*', 'gi'), '$1');
      // Start of sentence: "Hey Marcus, ..." / "Wait, Chloe! ..." / "Marcus, ..." / "Wait Marcus how..."
      s = s.replace(new RegExp('(^|[.!?]\\s+)((?:' + starters + ')[,!?]?\\s+)?' + n + '(?:\\s*([,!.?:])\\s*|\\s+)([A-Za-z]?)', 'gi'),
        (m, lead, inter, punct, next) => {
          // Don't strip if name is used as a grammatical subject followed by a verb ("Marcus is my coworker")
          if (!inter && !punct) return m;
          if (!inter) return lead + next;
          const word = inter.replace(/[\s,!?]+$/, '');
          const exclaimable = /^(hey|hi|oh|wow|yo|no|yeah|right|okay|ok|wait|seriously|really)$/i.test(word);
          if (!punct || punct === ',' || (punct === '!' && !exclaimable)) {
            return lead + word + ', ' + (next ? next.toLowerCase() : '');
          }
          return lead + word + punct + (next ? ' ' + next : '');
        });
      // Mid-sentence comma-wrapped vocative: "Wait, Marcus, really?" / "I mean, Chloe, it's..."
      s = s.replace(new RegExp(',\\s*' + n + '\\s*,', 'gi'), ',');
      // End-of-clause / end-of-sentence with comma: "..., Marcus." / "..., Chloe?" / "..., Sam!"
      s = s.replace(new RegExp(',\\s*' + n + '(?=\\s*[.!?,]|\\s*$)', 'gi'), '');
      // Conversational tail without comma: "Thanks Marcus" / "Right Chloe?" / "Seriously Marcus!" / "Really Ava?"
      s = s.replace(new RegExp('\\b(thanks|thank you|right|okay|ok|hey|yeah|no|exactly|totally|seriously|really|wait|dude|man|look|listen|honestly|please)\\s+' + n + '\\b', 'gi'), '$1');
      // Trailing standalone name right before final punctuation ("You gotta see this Marcus!")
      s = s.replace(new RegExp('\\s+' + n + '(?=\\s*[.!?]\\s*$|\\s*$)', 'gi'), '');
    });

    s = s
      .replace(/\s+([,.!?])/g, '$1')
      .replace(/,\s*([.!?])/g, '$1')
      .replace(/([,.!?])(?=[A-Za-z])/g, '$1 ')
      .replace(/^[\s,.!?:]+/, '')
      .replace(/,{2,}/g, ',')
      .replace(/,\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Fix imperative viewer-directed pronoun slips copied from user prompts ("Start my ad today" -> "Start your ad today")
    // Note: never touches first-person statements like "I'm booking my..." or "I need to start my..."
    s = s.replace(/(^|[.!?]\s+|\band\s+)(go\s+|just\s+|come\s+|seriously,\s*)?(start|book|get|try|build|create|launch|grow|make|order|claim|upgrade|clean|fix|schedule|grab|unlock|pass|scale|level up)\s+my\b/gi,
      (m, lead, adv, verb) => lead + (adv || '') + verb + ' your');

    // Fix common ad/add spelling slip ("your add today" -> "your ad today")
    s = s.replace(/\b(your|my|an|the|first|next|video|business|free|custom|animated)\s+add\b/gi, '$1 ad');
    s = s.replace(/\b(your|my|video|business|free|custom|animated)\s+adds\b/gi, '$1 ads');

    // Fix screaming ALL-CAPS words (keep real acronyms up to 4 letters like DMV, AI, SAT)
    s = s.replace(/\b[A-Z]{5,}\b/g, (w) => w.toLowerCase());
    // Capitalize the start of every sentence
    s = s.replace(/(^|[.!?]\s+)([a-z])/g, (m, lead, ch) => lead + ch.toUpperCase());

    if (s) s = s.charAt(0).toUpperCase() + s.slice(1);
    if (s && !/[.!?]$/.test(s)) s += '.';
    return s;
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

    // Normalize cast (1 or 2 characters with distinct visual palettes & voices)
    const normDefault = normalizeVoiceId(defaultVoice, 'ava');
    let cast = Array.isArray(rawPlan.cast) && rawPlan.cast.length ? rawPlan.cast.slice(0, isDialogue ? 2 : 1) : [];
    if (isDialogue && cast.length < 2) {
      cast = [
        { name: 'Chloe', voice: 'ava' },
        { name: 'Marcus', voice: 'guy' }
      ];
    } else if (!cast.length) {
      const found = VOICE_CATALOG.find((x) => x.id === normDefault);
      cast = [{ name: found ? found.defaultName : 'Chloe', voice: normDefault }];
    }

    const usedVoices = new Set();
    cast = cast.map((member, idx) => {
      const fallbackV = idx === 0
        ? normDefault
        : (MALE_VOICES.has(normDefault) ? 'brian' : 'guy');
      let v = normalizeVoiceId(member.voice, fallbackV);
      if (usedVoices.has(v)) {
        v = FEMALE_VOICES.has(v) ? (v === 'ava' ? 'emma' : 'ava') : (v === 'guy' ? 'brian' : 'guy');
      }
      usedVoices.add(v);
      const style = CHARACTER_STYLES[v] || CHARACTER_STYLES.ava;
      const found = VOICE_CATALOG.find((x) => x.id === v);
      return {
        name: String(member.name || (found ? found.defaultName : (idx === 0 ? 'Chloe' : 'Marcus'))).slice(0, 16),
        voice: v,
        gender: FEMALE_VOICES.has(v) ? 'female' : 'male',
        ...style
      };
    });

    const aiCustomBg = String(rawPlan.customBackground || '').trim().slice(0, 48);
    const detectedSetting = detectSetting(prompt);
    const detectedCustomBg = extractCustomBackground(prompt);
    const customBackground = (aiCustomBg && !BUILTIN_PLACE_RE.test(aiCustomBg)) ? aiCustomBg : detectedCustomBg;
    // If prompt specifically mentions gondola/car/beach/airplane/etc., prioritize that exact 2D illustrated setting!
    const SPECIAL_SETTINGS = new Set(['gondola', 'park-bench', 'car', 'beach', 'airplane', 'restaurant', 'salon', 'garage', 'space', 'library']);
    const setting = customBackground
      ? 'custom'
      : SPECIAL_SETTINGS.has(detectedSetting)
      ? detectedSetting
      : (VALID_SETTINGS.has(rawPlan.setting) && rawPlan.setting !== 'custom' ? rawPlan.setting : detectedSetting);

    // Automatically dress characters to match the location (ski gondola -> ski gear, beach -> shorts & tee, etc.)
    applySettingWardrobe(cast, setting, customBackground);

    // Explicit music request in prompt always wins; otherwise use AI suggestion or smart setting-matched beat!
    const promptMusicMatch = /\b(no\s+music|without\s+music|voices?\s+only|hip[- ]?hop|trap|808|boom[- ]?bap|lo[- ]?fi|chill|jazzy?|acoustic|guitar|indie|tropical|reggae|electronic|edm|synth|cinematic|house\s*beat|upbeat|pop\s*(?:beat|music))\b/i.test(String(prompt || ''));
    const detectedMusic = detectMusicVibe(prompt, setting);
    const aiMusic = String(rawPlan.musicVibe || '').toLowerCase().trim();
    const musicVibe = promptMusicMatch
      ? detectedMusic
      : (VALID_MUSIC_VIBES.has(aiMusic) && aiMusic !== 'none' ? aiMusic : detectedMusic);

    // Enforce exact quoted brand name if the user explicitly put their company name in quotes!
    const quotedBrand = extractQuotedBrand(prompt);
    const rawBrand = String(rawPlan.brand || '').trim();
    const finalBrand = (quotedBrand || rawBrand || 'Featured').slice(0, 32);
    const wrongBrandRe = (quotedBrand && rawBrand && rawBrand.toLowerCase() !== quotedBrand.toLowerCase() && rawBrand.length >= 2)
      ? new RegExp('\\b' + escapeRegex(rawBrand) + '\\b', 'gi')
      : null;
    const fixBrand = (str) => (wrongBrandRe ? String(str || '').replace(wrongBrandRe, quotedBrand) : String(str || ''));

    const appDemo = {
      demoTitle: fixBrand((rawPlan.appDemo && rawPlan.appDemo.demoTitle) || finalBrand || 'Live Demo').slice(0, 26),
      steps: Array.isArray(rawPlan.appDemo && rawPlan.appDemo.steps) && rawPlan.appDemo.steps.length
        ? rawPlan.appDemo.steps.slice(0, 3).map((x) => fixBrand(x).slice(0, 40))
        : ['Get started in seconds', 'Smart automated workflow', 'Ready whenever you are']
    };

    // Scrub all cast names + voice names (excluding words in brand) so characters never say their own name or spam names
    const scrubNames = [
      ...cast.map((c) => c.name),
      ...cast.map((c) => c.voice),
      ...VOICE_CATALOG.map((v) => v.defaultName)
    ];

    const rawList = Array.isArray(rawPlan.scenes) ? rawPlan.scenes.filter(Boolean).slice(0, sceneCount) : [];
    // Detect 1-indexed speakerIdx ([1, 2] instead of [0, 1]) so speakers NEVER get swapped!
    const rawIdxs = rawList.map((s) => Number(s.speakerIdx)).filter((n) => Number.isFinite(n));
    const isOneIndexed = rawIdxs.includes(2) && !rawIdxs.includes(0);

    const rawScenes = rawList
      .map((s, idx) => {
        const rawText = String(s.narration || '').trim();
        // If AI prefixed narration with "CastName: ...", align speakerIdx to that named speaker before stripping!
        let resolvedIdx = Number(s.speakerIdx);
        if (isOneIndexed && Number.isFinite(resolvedIdx)) resolvedIdx -= 1;
        if (!Number.isFinite(resolvedIdx) && s.speaker) {
          const matchByField = cast.findIndex((c) => c.name.toLowerCase() === String(s.speaker).trim().toLowerCase());
          if (matchByField !== -1) resolvedIdx = matchByField;
        }
        const prefixMatch = rawText.match(/^([A-Za-z]{2,16})\s*:\s*/);
        if (prefixMatch && isDialogue) {
          const prefIdx = cast.findIndex((c) => c.name.toLowerCase() === prefixMatch[1].toLowerCase());
          if (prefIdx !== -1) resolvedIdx = prefIdx;
        }
        if (!Number.isFinite(resolvedIdx)) resolvedIdx = isDialogue ? (idx % 2) : 0;

        return {
          ...s,
          speakerIdx: resolvedIdx,
          narration: sanitizeSpokenLine(fixBrand(rawText), scrubNames, finalBrand, { isSolo: !isDialogue })
        };
      })
      .filter((s) => s && String(s.narration || '').trim().length > 1);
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

    const hookHeadline = fixBrand(rawPlan.hookHeadline || '').replace(/["#]/g, '').trim().slice(0, 34).toUpperCase();

    return {
      prompt,
      brand: finalBrand,
      hookHeadline,
      setting,
      customBackground,
      musicVibe,
      accent,
      cta: String(rawPlan.cta || 'Try It Now').slice(0, 26),
      offerBadge: String(rawPlan.offerBadge || '').slice(0, 36),
      caption: fixBrand(rawPlan.caption || `${finalBrand} — try it today! #SmallBusiness #Reels`),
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
    const quotedBrand = extractQuotedBrand(prompt);
    const isDialogueHint = DIALOGUE_PROMPT_RE.test(String(prompt || ''));
    const sysPrompt = buildSystemPrompt(durationSec, voice, seed, quotedBrand, isDialogueHint);
    const brandNote = quotedBrand ? `\nExact company/product name (use verbatim): "${quotedBrand}"` : '';
    const modeNote = isDialogueHint ? 'Mode: 2-person conversation (isDialogue=true).' : 'Mode: Solo 1-person direct-to-camera ad (isDialogue=false, FIRST PERSON "I" talking to "you", NEVER third person!).';
    const userMsg = `Variation #${seed}. Length: ${durationSec}s (${sceneCount} scenes, ${aspectRatio}). ${modeNote} Default solo voice: ${voice}.${brandNote}\n\nUser prompt: ${prompt}`;

    // 1. Browser-direct free LLM (openai-fast is the reliable free tier; retry once on transient 503!)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(POLLINATIONS_DIRECT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai-fast',
            seed: seed + attempt,
            temperature: 0.9,
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userMsg }
            ]
          }),
          signal
        });
        if (!res.ok) {
          if (attempt === 0) await new Promise((r) => setTimeout(r, 650));
          continue;
        }
        const data = await res.json();
        const txt = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!txt) continue;
        const parsed = parseJsonLoose(txt);
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length) {
          return normalizePlan(parsed, { prompt, durationSec, aspectRatio, defaultVoice: voice });
        }
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        if (attempt === 0) await new Promise((r) => setTimeout(r, 650));
      }
    }

    // 2. Vercel server proxy fallback
    try {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'script', prompt, durationSec, aspectRatio, voice, seed, quotedBrand, isDialogueHint }),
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
    const isDialogue = DIALOGUE_PROMPT_RE.test(raw);
    const twoGuys = /\b(2|two)\s*(guys|men|bros|dudes|boys)\b/i.test(raw);
    const twoWomen = /\b(2|two)\s*(girls|women|ladies|sisters)\b/i.test(raw);

    const extractedBrand = extractBrandFromPrompt(raw);
    const brand = extractedBrand || 'Our App';
    const hasBrand = Boolean(extractedBrand);

    // Strictly extract ONLY genuine product-action description — NEVER echo meta-prompt instructions!
    const doesText = extractProductPitch(raw);
    const hasDoes = Boolean(doesText);
    const category = detectBusinessCategory(raw);
    const offerBadge = extractOfferBadge(raw);
    const setting = detectSetting(raw);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const normVoice = normalizeVoiceId(voice, 'ava');
    const soloMeta = VOICE_CATALOG.find((x) => x.id === normVoice);
    const cast = isDialogue
      ? (twoGuys
          ? [{ name: 'Marcus', voice: 'guy' }, { name: 'Devon', voice: 'brian' }]
          : twoWomen
          ? [{ name: 'Chloe', voice: 'ava' }, { name: 'Hannah', voice: 'emma' }]
          : [{ name: 'Chloe', voice: 'ava' }, { name: 'Marcus', voice: 'guy' }])
      : [{ name: soloMeta ? soloMeta.defaultName : 'Chloe', voice: normVoice }];

    // Natural, fluid, educated human persuasion with high-stakes 3-5s hooks (ZERO stiff brochure phrasing!)
    const CAT_COPY = {
      food: {
        cta: 'Order Fresh Today',
        badge: offerBadge || 'Fresh Small-Batch Craft',
        hookHeadline: 'BEFORE YOU BUY FROM A CHAIN',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Made fresh from scratch daily', 'Whole ingredients, never frozen', 'Better quality for your money'],
        dHook: [`Before you spend six dollars at a chain shop today, do you know how long that pastry sat in a freezer?`, `Wait, take one bite of this — you'll immediately realize why I stopped buying from every big chain.`],
        dObj: [`A lot of places claim they make things fresh though, so what actually makes this spot worth going out of your way for?`, `Usually when food is this good, either the portions are tiny or you end up paying way too much.`],
        dProof: [`They actually prepare everything from scratch every morning instead of reheating frozen batches, and somehow it still costs less than the big chains.`, `You can taste real ingredients in every bite because they don't cut corners just to boost their margins.`],
        dPayoff: [`Getting real freshness without paying boutique prices makes it an easy choice over any chain.`, `Once you taste food made properly like that, going back to the usual places just isn't worth it.`],
        sHook: [`Before you spend another dollar at a big chain, listen closely: most of what they serve was baked and frozen weeks ago.`],
        sProof: [`Instead of reheating mass produced batches and charging you extra for it, ${hasBrand ? brand : 'this kitchen'} makes everything fresh from scratch with real ingredients at a genuinely fair price.`]
      },
      service: {
        cta: 'Book in 60 Sec',
        badge: offerBadge || 'Trusted Local Pros',
        hookHeadline: 'STOP OVERPAYING RUSHED CREWS',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Done right the first time', 'Upfront pricing, zero surprises', 'Shows up on time every visit'],
        dHook: [`Before you hire another company and lose your whole weekend, look closely at how clean this finish actually is.`, `Wait, how did you get it looking brand new without paying double or sitting on a three week waitlist?`],
        dObj: [`Usually when a crew is that thorough, though, you're stuck on a three week waitlist or hit with surprise fees at the end.`, `How do they stay that consistent without charging twice what everyone else does?`],
        dProof: [`Most companies overbook their day and cut corners to catch up, whereas they give you a clear price up front, show up on time, and finish every detail properly.`, `You're getting way better workmanship for your money than the bigger companies give you, without any of the usual headaches.`],
        dPayoff: [`Finding a team you don't have to double check afterward is worth its weight in gold, I'm calling them next.`, `Honest pricing and work that actually holds up puts them way ahead of everyone else in town.`],
        sHook: [`Before you spend another dime on a company that rushes your appointment, give me five seconds — this will save you a massive headache.`],
        sProof: [`Instead of overbooking and tacking on surprise fees like traditional shops, they quote you clearly up front, show up on schedule, and leave everything looking spotless.`]
      },
      fitness: {
        cta: 'Start Training Today',
        badge: offerBadge || 'Built For Real Progress',
        hookHeadline: 'WHY YOUR WORKOUTS STALLED',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Structured weekly progression', 'Adapts to busy schedules', 'Tracks what actually works'],
        dHook: [`Stop guessing your workouts every week — there's one simple reason your numbers have been stuck for months.`, `Wait, you're working out less than before and still hitting new records every single week? What changed?`],
        dObj: [`Aren't most workout apps just recycled templates that fall apart the second your week gets busy?`, `What makes this actually work better than all the popular training apps people already pay for?`],
        dProof: [`Instead of dumping random workouts on you, it tracks your real progression and adjusts around your schedule so you're never wasting sets.`, `You get way better results in less time, and you aren't paying a fortune every month for features you never touch.`],
        dPayoff: [`Having a clear plan that actually adapts to real life makes staying consistent so much easier.`, `That makes way more sense than guessing my way through workouts every week.`],
        sHook: [`Stop blaming your willpower for stalled workouts — almost every generic fitness plan skips the one thing that actually drives progress.`],
        sProof: [`Instead of throwing random high volume routines at you like most apps, this tracks what's actually moving your numbers and fits smoothly into a busy week.`]
      },
      edu: {
        cta: 'Start Learning Free',
        badge: offerBadge || 'Smarter Exam Prep',
        hookHeadline: 'STOP STUDYING THE WRONG WAY',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Focuses on real exam topics', 'Active recall over rereading', 'Pass faster with confidence'],
        dHook: [`Stop rereading that hundred page handbook — eighty percent of what you're highlighting won't even be on the test.`, `Wait, you passed on your very first try in two days while everyone else is still cramming? How?`],
        dObj: [`Most prep sites still drown you in hundreds of filler questions that don't even match the real exam.`, `What actually makes this better than the regular guides everyone else uses?`],
        dProof: [`It cuts out all the fluff and drills you specifically on the exact concepts you keep missing, so everything actually sticks.`, `You learn twice as fast without burning out on boring chapters, and you walk into test day completely calm.`],
        dPayoff: [`Spending twenty focused minutes instead of hours rereading pages makes way more sense.`, `I wish I'd known about this before I wasted all that time on flashcards.`],
        sHook: [`Before you waste another evening cramming a boring handbook, hear this: eighty percent of what you're reading barely shows up on the real exam.`],
        sProof: [`Instead of burying you in dry walls of text like traditional guides, this zeroes in on your weak spots so you retain what matters in a fraction of the time.`]
      },
      app: {
        cta: 'Try It Free',
        badge: offerBadge || 'Minutes, Not Hours',
        hookHeadline: 'STOP PAYING FOR BLOATED TOOLS',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Finished in minutes, not hours', 'Replaces pricey subscriptions', 'Zero steep learning curve'],
        dHook: [`Stop spending half your afternoon fighting clunky software — watch how fast you can actually get this done.`, `Wait, you finished that entire project in five minutes without paying for three pricey subscriptions?`],
        dObj: [`Tools that promise to save time usually lock the good features behind a huge monthly bill or take weeks to learn.`, `How does it actually stack up against the bigger platforms everyone usually defaults to?`],
        dProof: [`Older platforms pile on clunky menus and steep monthly fees, whereas here you jump straight in and get cleaner work done in a fraction of the time.`, `You're getting way more capability for your money without spending half your afternoon fighting software.`],
        dPayoff: [`Getting hours of my week back while paying less than the big platforms is an easy switch.`, `Once you see how much smoother that runs, going back to older tools just feels slow.`],
        sHook: [`Before you pay another monthly bill for bloated software that eats up your whole afternoon, let me show you what replaced it for me.`],
        sProof: [`Instead of forcing you through clunky menus and bloated subscriptions like legacy platforms, this handles the heavy lifting in minutes and keeps the results sharp.`]
      },
      general: {
        cta: 'See It Yourself',
        badge: offerBadge || 'Built To Last',
        hookHeadline: 'WATCH THIS BEFORE YOU BUY',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Noticeably higher quality', 'Built without hidden shortcuts', 'Far better value for your money'],
        dHook: [`Before you spend another dollar on a big name brand, check this one detail most companies hope you never notice.`, `I wasted hundreds on the usual brands before someone showed me this, and honestly, it's not even close.`],
        dObj: [`That's always what I wonder though: is it genuinely better made, or just smarter advertising?`, `What actually makes them stand out from the familiar options everyone already buys?`],
        dProof: [`Once you compare them side by side, it's not even close. The build quality holds up longer, the follow through is reliable, and you aren't paying an inflated brand markup.`, `They actually fixed the weak spots other companies ignore, which is why people who try them rarely go back.`],
        dPayoff: [`Getting noticeably better quality without paying a ridiculous markup makes choosing them pretty straightforward.`, `When you look at how well it's actually put together, it really is in a different league.`],
        sHook: [`Before you buy from the same big brand everyone defaults to, give me five seconds — I wish someone had shown me this before I wasted my money.`],
        sProof: [`When you compare it side by side with standard competitors, ${hasBrand ? brand : 'this option'} simply gives you better quality, smoother service, and way more value for your money.`]
      }
    };

    const cc = CAT_COPY[category] || CAT_COPY.general;
    const demoSteps = cc.steps;

    let scenes;
    if (isDialogue) {
      const explain = hasDoes
        ? (hasBrand
            ? pick([`That's why I switched to ${brand}. It ${doesText}, and honestly, it's way better than anything else I've tried.`, `It's called ${brand}. It ${doesText}, without the compromises you run into with most competitors.`])
            : pick([`It ${doesText}, and honestly, it's way better than anything else I've tried.`, `It ${doesText}, without the compromises you run into with most competitors.`]))
        : (hasBrand
            ? pick([`I switched to ${brand} after testing a few different options, and it isn't even close how much better they are.`, `It's ${brand}. Once you compare them side by side with the usual brands, the difference speaks for itself.`])
            : `After trying a few different options, it isn't even close how much better this one is.`);
      const pool = [
        { beat: 'Hook', speakerIdx: 0, emotion: 'curious', shot: 'two-shot', demoStepIdx: 0, narration: pick(cc.dHook) },
        { beat: 'Reveal', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: explain },
        { beat: 'Objection', speakerIdx: 0, emotion: 'thinking', shot: 'speaker-closeup', demoStepIdx: 1, narration: pick(cc.dObj) },
        { beat: 'Proof', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 1, narration: pick(cc.dProof) },
        { beat: 'Payoff', speakerIdx: 0, emotion: 'happy', shot: 'two-shot', demoStepIdx: 2, narration: pick(cc.dPayoff) },
        { beat: 'CTA', speakerIdx: 1, emotion: 'happy', shot: 'cta-finale', demoStepIdx: 2, narration: hasBrand ? (offerBadge ? `Check out ${brand} below while they still have ${offerBadge} running.` : `Take a look at ${brand} through the link below and see the difference for yourself.`) : `Take a look through the link below and see the difference for yourself.` }
      ];
      const ctaByFirst = {
        beat: 'CTA', speakerIdx: 0, emotion: 'happy', shot: 'cta-finale', demoStepIdx: 2,
        narration: hasBrand
          ? (offerBadge ? `With ${offerBadge} going on right now, trying ${brand} below is an easy call.` : `That honestly makes a lot of sense. I'm going to check out ${brand} right below.`)
          : `That honestly makes a lot of sense. I'm going to check out the link below.`
      };
      scenes = durationSec === 10
        ? [pool[0], pool[1], ctaByFirst]
        : durationSec === 30
        ? pool
        : [
            pool[0],
            { beat: 'Industry Gap', speakerIdx: 1, emotion: 'thinking', shot: 'two-shot', demoStepIdx: 0, narration: `For years it felt like every option in this space made you trade away either quality, speed, or a fair price.` },
            { beat: 'Inquiry', speakerIdx: 0, emotion: 'curious', shot: 'speaker-closeup', demoStepIdx: 0, narration: `I've run into that exact same problem. So what actually convinced you to switch?` },
            { ...pool[1], speakerIdx: 1 },
            pool[2],
            pool[3],
            pool[4],
            { beat: 'Track Record', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 2, narration: `Everyone I've pointed toward them has stuck with it because the quality never slips.` },
            ctaByFirst
          ];
    } else {
      const pool = [
        { beat: 'Hook', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 0, narration: pick(cc.sHook) },
        { beat: 'Reveal', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: hasDoes ? (hasBrand ? `${brand} ${doesText}, and the quality holds up way better than what most competitors put out.` : `It ${doesText}, and the quality holds up way better than what most competitors put out.`) : (hasBrand ? `${brand} gives you the kind of consistent quality that makes the usual alternatives feel outdated.` : `It gives you the kind of consistent quality that makes the usual alternatives feel outdated.`) },
        { beat: 'Proof', speakerIdx: 0, emotion: 'curious', shot: 'speaker-closeup', demoStepIdx: 1, narration: pick(cc.sProof) },
        { beat: 'Standards', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 1, narration: `There aren't any hidden catch points, no cut corners, and you get the exact same strong results every time.` },
        { beat: 'Reputation', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 2, narration: `That's really why people who know this space well end up sticking with it for the long run.` },
        { beat: 'Value', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: `You get faster turnaround, transparent pricing, and noticeably better value than the bigger names.` },
        { beat: 'Payoff', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 2, narration: `Once you try something done this well, going back to average options just doesn't make sense.` },
        { beat: 'CTA', speakerIdx: 0, emotion: 'happy', shot: 'cta-finale', demoStepIdx: 2, narration: hasBrand ? (offerBadge ? `Check out ${brand} below to grab ${offerBadge} and see the difference for yourself.` : `Take a look at ${brand} through the link below and compare it for yourself today.`) : `Take a look through the link below and compare it for yourself today.` }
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
        hookHeadline: cc.hookHeadline,
        setting,
        musicVibe: detectMusicVibe(raw, setting),
        accentColor: '#6366f1',
        cta: cc.cta,
        offerBadge: cc.badge,
        caption: hasDoes ? `${brand} — ${doesText}. Tap the link to experience the difference!\n\n#SmallBusiness #MustTry #Reels` : `${brand} — standout quality, zero hassle. Tap the link to see why everyone's switching!\n\n#SmallBusiness #MustTry #Reels`,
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
    sanitizeSpokenLine,
    extractQuotedBrand,
    extractBrandFromPrompt,
    extractProductPitch,
    extractCustomBackground,
    detectSetting,
    detectMusicVibe,
    updatePromptLocation,
    adaptTextForNewLocation,
    getSettingPhrase,
    applySettingWardrobe,
    buildLocalFallback,
    normalizePlan,
    normalizeVoiceId,
    VOICE_CATALOG,
    MUSIC_VIBES,
    HAIR_STYLES,
    OUTFIT_STYLES,
    BOTTOM_STYLES,
    ACCESSORIES,
    SKIN_SWATCHES,
    HAIR_SWATCHES,
    OUTFIT_SWATCHES,
    BOTTOM_SWATCHES,
    CHARACTER_STYLES
  };
})(window);
