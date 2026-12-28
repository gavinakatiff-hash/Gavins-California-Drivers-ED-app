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
    'INDUSTRY-VETERAN BREAKDOWN: Open with Speaker A recognizing a level of execution rarely seen in this space, and have Speaker B — speaking from years of firsthand experience — explain the exact standards that separate this business from typical alternatives.',
    'SEASONED INSIDER COMPARISON: Open by calling out the shortcut most providers in this industry quietly take, have Speaker A ask how this option genuinely avoids it, and have Speaker B lay out clear, educated proof.',
    'EXPERIENCED BUYER EVALUATION: Compare what seasoned people in this field look for (durability, craftsmanship, efficiency, transparent value) against what average competitors deliver — making this business the clear benchmark.',
    'TECHNICAL PROOF WITHOUT JARGON: Open with an informed observation about why most options in this category underdeliver over time, then walk through 2 concrete, domain-specific reasons this business outperforms them.',
    'LONG-TERM EXPERIENCE PERSPECTIVE: Frame the conversation like two knowledgeable peers who have tested plenty of competitors over the years and finally found the one built the right way.',
    'INFORMED SKEPTIC TO ADVOCATE: Open with a grounded, credible result, voice the exact intelligent concern a seasoned buyer would ask (cost, consistency, or reliability), and answer it with specific operational proof.'
  ];

  const SOLO_ANGLES = [
    'VETERAN INSIDER PERSPECTIVE: Speak directly to the camera with calm, educated authority ("After years in this space, you learn quickly what actually matters...") and break down why this business outperforms standard options.',
    'THE INDUSTRY SHORTCUT CALLOUT: Calmly point out the hidden compromise most competitors make in this exact field, then explain the specific craft, process, or design choice that makes this business noticeably superior.',
    'SIDE-BY-SIDE EXPERT EVALUATION: Compare the typical alternative against this business using concrete, measurable criteria (time, quality, longevity, upfront value) like a trusted advisor guiding a smart decision.',
    'EXPERIENCED SKEPTIC WON OVER: Share that after seeing dozens of options over the years you rarely get impressed — then walk through the exact domain-specific details that earned your recommendation.',
    'INFORMED ADVISOR WALKTHROUGH: Speak clearly and articulately to the viewer ("If you know what to look for in this space...") highlighting 2 tangible advantages that separate this from everything else on the market.'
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
      'AUTHORITY, EXPERTISE & COMPARATIVE PERSUASION RULES:',
      '1. SOUND EDUCATED & EXPERIENCED IN THIS EXACT SPACE (MANDATORY): Write as someone who has worked in or studied this industry for years — calm, articulate, observant, and genuinely knowledgeable. Weave in 1-2 accurate, domain-specific insights relevant to the prompt\'s topic (e.g. real craft, materials, workflow efficiency, consistency, maintenance, formulation, or process details) explained clearly in plain spoken English so the viewer immediately trusts their expertise.',
      '2. PROVE WHY THIS BEATS THE ALTERNATIVE (MANDATORY): Clearly explain WHY this business outperforms what people normally settle for in this space (standard competitors cutting corners, slow waiting times, inflated markups, clunky legacy tools, inconsistent quality) using concrete, logical proof — NEVER empty hype or cheesy sales clichés.',
      povRule,
      '4. HOOK ANGLE: ' + angle,
      '5. ZERO SLANG, HYPE OR WEAK FILLER: NEVER use juvenile slang or empty buzzwords ("say less", "bro", "dude", "unreal", "no brainer", "blew me away", "on another level", "game-changer", "revolutionary", "world-class", "cutting-edge", "honestly so easy", "stop scrolling"). Sound poised, intelligent, conversational, and trustworthy — like a seasoned specialist sharing hard-earned advice.',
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
      '{"brand":"' + (quotedBrand ? quotedBrand.replace(/"/g, '\\"') : 'Exact Brand/App Name') + '","setting":"gondola|car|beach|airplane|restaurant|salon|garage|space|library|cafe|gym|office|bakery|outdoor|home|street|studio","customBackground":"2-4 word place ONLY if prompt specifies a location outside the 17 built-ins else empty string","musicVibe":"upbeat|lofi|hiphop|acoustic|tropical|cinematic|none","accentColor":"#hex","cta":"2-4 word action CTA","offerBadge":"short promo or trust badge","caption":"persuasive social caption + 4 hashtags","isDialogue":' + (isDialogueHint ? 'true' : 'false') + ',"cast":[{"name":"First Name","voice":"ava|emma|jenny|aria|michelle|guy|brian|christopher|eric|steffan"}],"appDemo":{"demoTitle":"Punchy proof title","steps":["Specific benefit 1","Specific benefit 2","Specific benefit 3"]},"scenes":[{"beat":"short beat","speakerIdx":0,"emotion":"happy|curious|surprised|excited|thinking","shot":"' + (isDialogueHint ? 'two-shot' : 'speaker-closeup') + '|phone-demo|cta-finale","demoStepIdx":0,"duration":' + perSceneSec + ',"narration":"Exact natural spoken English line"}]}'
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

    return {
      prompt,
      brand: finalBrand,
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

    // Seasoned industry-expert comparative persuasion copy (educated, calm authority, zero slang!)
    const CAT_COPY = {
      food: {
        cta: 'Order Fresh Today',
        badge: offerBadge || 'Small-Batch Craft',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Small-batch fresh every morning', 'Beats mass-produced chains', 'Whole ingredients, zero shortcuts'],
        dHook: [`You can tell immediately when a kitchen actually respects its ingredients instead of cutting corners.`, `After years of trying local spots, it's rare to find one with this level of consistency and flavor.`],
        dObj: [`Most places claim small batch quality, though, so what actually separates them from standard chains?`, `Usually when food looks this refined, either the portions shrink or the prices get out of hand.`],
        dProof: [`Most commercial chains rely on frozen dough and preservatives, whereas they prepare everything fresh in small batches every morning.`, `You notice the texture and balance right away because they don't substitute cheaper ingredients just to widen margins.`],
        dPayoff: [`That kind of discipline in the kitchen is hard to find these days, I'll make a point to stop by.`, `Knowing how it's actually made makes choosing them over the usual chain an easy decision.`],
        sHook: [`After years of paying attention to how food is actually made, you can taste the difference between real craft and mass production right away.`],
        sProof: [`While most chains rely on frozen shortcuts and reheating, ${hasBrand ? brand : 'this kitchen'} prepares everything fresh from scratch with whole ingredients and consistent execution.`]
      },
      service: {
        cta: 'Book in 60 Sec',
        badge: offerBadge || 'Veteran Standards',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Outperforms traditional shops', 'Transparent upfront pricing', 'Dependable, detail-first pros'],
        dHook: [`Notice how clean that finish is? That's the difference between rushed volume work and someone who actually knows their craft.`, `I've hired plenty of service crews over the years, and almost none of them deliver this level of consistency.`],
        dObj: [`In this industry, though, reliable crews usually mean a three week wait or surprise add on fees.`, `How do they keep the turnaround that fast without cutting corners on the actual workmanship?`],
        dProof: [`Most companies overbook and rush through checklists, whereas their process is streamlined, pricing is upfront, and they verify every detail.`, `They respect your schedule, show up prepared with the right equipment, and deliver work that holds up long after they leave.`],
        dPayoff: [`Working with professionals who actually stand behind their work saves a lot of frustration, I'll book them next.`, `Clear pricing and consistent craftsmanship beats gambling on whoever happens to be available.`],
        sHook: [`If you've dealt with service providers for years, you know the hardest part isn't finding a low quote, it's finding consistent craftsmanship.`],
        sProof: [`Unlike traditional companies that overbook and tack on hidden fees, they keep scheduling straightforward, quote transparently, and treat every detail properly.`]
      },
      fitness: {
        cta: 'Start Training Today',
        badge: offerBadge || 'Evidence-Based Results',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Structured vs. random routines', 'Built for real adherence', 'Measurable weekly progression'],
        dHook: [`Anyone who's trained for years knows consistency beats intensity, and your progression lately looks noticeably sharper.`, `Most people plateau because they bounce between random workouts instead of tracking real progression.`],
        dObj: [`Most fitness apps just repackage generic routines that ignore recovery and real world schedules.`, `What actually makes this more effective than the standard tracking apps people already use?`],
        dProof: [`Instead of throwing high volume fluff at you, it structures your sessions around measurable progression and adapts to your actual schedule.`, `That eliminates wasted sets and guesswork, which is why adherence stays high and results compound week after week.`],
        dPayoff: [`Structured progression without the guesswork is what actually produces long term results, I'm going to switch over.`, `That makes far more sense than piecing routines together on my own.`],
        sHook: [`After years of training, one pattern is clear: most people don't lack effort, they lack a structured system built for real schedules.`],
        sProof: [`Unlike cookie cutter apps that recycle generic routines, this focuses on measurable progression and realistic consistency so your work actually compounds.`]
      },
      edu: {
        cta: 'Start Learning Free',
        badge: offerBadge || 'Focused Mastery',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Targets high-weight exam topics', 'Active recall over rereading', 'Walk in fully prepared'],
        dHook: [`Passing on the first attempt comes down to how you study, not how many hours you stare at a thick handbook.`, `Most people still rely on passive rereading, which research has shown is one of the slowest ways to retain material.`],
        dObj: [`A lot of online prep tools still bury you in outdated questions that barely reflect the real exam.`, `What makes their approach more reliable than standard study guides?`],
        dProof: [`Instead of making you wade through filler, it uses targeted active recall and drills the exact weak areas that show up on exam day.`, `You retain the material in a fraction of the time because every five minute session reinforces what actually gets tested.`],
        dPayoff: [`Focusing directly on high priority concepts is a far smarter way to prepare, I'll start using that today.`, `That's a huge improvement over memorizing pages of dry text.`],
        sHook: [`If you've ever prepared for a high stakes exam, you know passive rereading wastes hours while barely moving your score.`],
        sProof: [`Unlike outdated handbooks packed with filler, this isolates the concepts you miss and uses focused recall so you walk in genuinely prepared.`]
      },
      app: {
        cta: 'Try It Free',
        badge: offerBadge || 'Streamlined Workflow',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Minutes instead of hours', 'Eliminates bloated software', 'Predictable pro-grade output'],
        dHook: [`Look how cleanly that workflow came together, most teams still burn half a day stitching that together across three tools.`, `After testing dozens of platforms in this space, it's rare to see one actually remove friction instead of adding menus.`],
        dObj: [`Usually software that promises fast output either locks you into steep subscriptions or sacrifices control and polish.`, `How does it hold up compared to the established tools most people default to?`],
        dProof: [`Legacy platforms were built with layers of manual steps and bloated pricing, whereas this automates the heavy lifting cleanly from the start.`, `You get consistent, professional output in minutes while cutting out hours of repetitive busywork every week.`],
        dPayoff: [`Cutting that much manual overhead out of the workflow pays for itself immediately, I'll move over to it.`, `Simpler execution with stronger results makes the older tools hard to justify.`],
        sHook: [`After years of working with software in this space, you realize most tools create just as much busywork as they solve.`],
        sProof: [`Unlike legacy platforms that hide basic features behind steep subscriptions and steep learning curves, this streamlines the workflow and delivers polished results in minutes.`]
      },
      general: {
        cta: 'Learn More',
        badge: offerBadge || 'Higher Standards',
        steps: [hasDoes ? doesText.slice(0, 34) : 'Outperforms standard options', 'Built on real craftsmanship', 'Transparent, lasting value'],
        dHook: [`When you spend enough time evaluating options in this space, you can spot genuine craftsmanship within seconds.`, `Most mainstream brands rely on name recognition while quietly lowering their standards over time.`],
        dObj: [`That's always the concern though: is the difference actually measurable, or is it just smarter marketing?`, `What specifically sets them apart from the established alternatives everyone defaults to?`],
        dProof: [`Once you compare them side by side, the gap is obvious: better execution, cleaner follow through, and honest pricing without hidden markups.`, `They focused on solving the exact weak points competitors ignore, which is why long term customers rarely switch back.`],
        dPayoff: [`That kind of attention to fundamentals is what separates a lasting choice from a short term compromise.`, `Comparing the actual execution makes the decision straightforward, I'm going to take a closer look.`],
        sHook: [`After years of seeing what holds up and what falls short in this space, the difference always comes down to the fundamentals.`],
        sProof: [`While standard competitors cut corners to protect margins, ${hasBrand ? brand : 'this option'} delivers noticeably stronger execution, dependable turnaround, and transparent value.`]
      }
    };

    const cc = CAT_COPY[category] || CAT_COPY.general;
    const demoSteps = cc.steps;

    let scenes;
    if (isDialogue) {
      const explain = hasDoes
        ? (hasBrand
            ? pick([`That's why I moved to ${brand}. It ${doesText}, and the consistency outperforms every alternative I've tested.`, `It's ${brand}. It ${doesText}, without the compromises you usually run into in this space.`])
            : pick([`It ${doesText}, and the consistency outperforms every alternative I've tested.`, `It ${doesText}, without the compromises you usually run into in this space.`]))
        : (hasBrand
            ? pick([`I switched to ${brand} after comparing several options, and their execution stands clearly above the rest.`, `It's ${brand}. Once you evaluate their standards side by side, the difference is clear.`])
            : `After comparing several options in this space, their execution stands clearly above the rest.`);
      const pool = [
        { beat: 'Hook', speakerIdx: 0, emotion: 'curious', shot: 'two-shot', demoStepIdx: 0, narration: pick(cc.dHook) },
        { beat: 'Reveal', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: explain },
        { beat: 'Objection', speakerIdx: 0, emotion: 'thinking', shot: 'speaker-closeup', demoStepIdx: 1, narration: pick(cc.dObj) },
        { beat: 'Proof', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 1, narration: pick(cc.dProof) },
        { beat: 'Payoff', speakerIdx: 0, emotion: 'happy', shot: 'two-shot', demoStepIdx: 2, narration: pick(cc.dPayoff) },
        { beat: 'CTA', speakerIdx: 1, emotion: 'happy', shot: 'cta-finale', demoStepIdx: 2, narration: hasBrand ? (offerBadge ? `Take a look at ${brand} below, they're currently offering ${offerBadge}.` : `If you want dependable results, explore ${brand} through the link below and compare it for yourself.`) : `Take a look through the link below and compare the quality for yourself.` }
      ];
      const ctaByFirst = {
        beat: 'CTA', speakerIdx: 0, emotion: 'happy', shot: 'cta-finale', demoStepIdx: 2,
        narration: hasBrand
          ? (offerBadge ? `With ${offerBadge} available, trying ${brand} below is a very smart move.` : `That makes a strong case. I'm going to explore ${brand} through the link below.`)
          : `That makes a strong case. I'm going to explore the link below today.`
      };
      scenes = durationSec === 10
        ? [pool[0], pool[1], ctaByFirst]
        : durationSec === 30
        ? pool
        : [
            pool[0],
            { beat: 'Industry Gap', speakerIdx: 1, emotion: 'thinking', shot: 'two-shot', demoStepIdx: 0, narration: `For years, most options in this market forced you to trade away either quality, speed, or fair pricing.` },
            { beat: 'Inquiry', speakerIdx: 0, emotion: 'curious', shot: 'speaker-closeup', demoStepIdx: 0, narration: `That's been my experience too. What actually made you decide to switch?` },
            { ...pool[1], speakerIdx: 1 },
            pool[2],
            pool[3],
            pool[4],
            { beat: 'Track Record', speakerIdx: 1, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 2, narration: `Every colleague I've pointed toward them has stuck with it because the results stay consistent.` },
            ctaByFirst
          ];
    } else {
      const pool = [
        { beat: 'Hook', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 0, narration: pick(cc.sHook) },
        { beat: 'Reveal', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: hasDoes ? (hasBrand ? `${brand} ${doesText}, built around the standards experienced buyers actually care about.` : `It ${doesText}, built around the standards experienced buyers actually care about.`) : (hasBrand ? `${brand} delivers the consistent execution and reliability that experienced buyers look for.` : `It delivers the consistent execution and reliability that experienced buyers look for.`) },
        { beat: 'Proof', speakerIdx: 0, emotion: 'curious', shot: 'speaker-closeup', demoStepIdx: 1, narration: pick(cc.sProof) },
        { beat: 'Standards', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 1, narration: `There are no unnecessary complications, no hidden trade offs, and no shortcuts in the finished outcome.` },
        { beat: 'Reputation', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 2, narration: `That consistency is why people who know this space well tend to stay with it long term.` },
        { beat: 'Value', speakerIdx: 0, emotion: 'happy', shot: 'phone-demo', demoStepIdx: 0, narration: `You get dependable turnaround, transparent pricing, and execution that holds up under scrutiny.` },
        { beat: 'Payoff', speakerIdx: 0, emotion: 'happy', shot: 'speaker-closeup', demoStepIdx: 2, narration: `Once you work with a solution built this thoughtfully, going back to standard alternatives isn't appealing.` },
        { beat: 'CTA', speakerIdx: 0, emotion: 'happy', shot: 'cta-finale', demoStepIdx: 2, narration: hasBrand ? (offerBadge ? `Explore ${brand} below to take advantage of ${offerBadge} today.` : `Take a look at ${brand} through the link below and compare the standard for yourself.`) : `Take a look through the link below and compare the standard for yourself.` }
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
