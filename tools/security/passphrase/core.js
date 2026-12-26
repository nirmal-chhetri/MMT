(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['passphrase'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MIN_WORDS = 3;
  const MAX_WORDS = 12;
  const MAX_COUNT = 20;

  // 256 unique, clean, memorable English words (exact 8.0 bits per word; zero modulo bias on 1 random byte).
  const WORDS = (
    'acorn amber anchor anvil apple apron arbor arrow aspen atlas attic audio badge baker banjo barge basil basin batch beach beard bench berry birch bison blade blaze blend bliss block bloom board boast bonus booth maple boxer brace braid brain brake brand brass brave bread break brick brief brisk broad brook broom brush buddy bugle build bulge bunch cabin cable cacao camel cameo canal candy canoe canon caper cargo carol carry carve cedar cello chain chair chalk champ chant chaos charm chart chase cheap cheek cheer chess chest chick chief chili chime china chirp chord chore cider cigar cinch civic civil claim clamp clang clasp class clean clear cleft clerk click cliff climb cling cloak clock clone close cloth cloud clove clown coach coast cobra cocoa comet comic coral porch couch cough could count court cover craft crane crash crate crave crawl craze creak cream creek creep crest crisp croak crock croft crone crook cross crowd crown crude cruel crumb crush crust crypt cubic cumin cupid curio curly curry curve cycle cynic dairy daisy dance dandy datum dealt death debit debug debut decal decay decor decoy decry defer deity delay delta delve demon denim dense depot depth derby deter detox deuce devil diary digit diner dingo diode dirge disco ditch ditto diver dizzy dodge dogma doing dolly donor donut doubt dough douse dowel dozen draft drain drake drama drank drape drawl drawn dread dream dress dried drift drill drink drive droit droll drone drool droop dross drove drown druid dryad dryer ductal duelist dummy dumpy dunce dusky dusty dutch duvet dwarf dwell dwelt dying eager eagle early earth easel eaten eater ebony eclat edict edify eerie eight eject elbow elder elect elegy elfin elite elope elude elves email embed ember emcee emery empty enact endow enema enemy enjoy ennui ensue enter entry envoy epoch epoxy equal equip erase erect erode error erupt essay ester ether ethic ethos ethyl evade event every evict evoke exact exalt excel exert exile exist expat expel extol extra exult fable facet facto faint fairy faith faker false fancy fanny farce fatal fatty fault fauna favor feast fecal feign fella felon femur fence feral ferry fetal fetch fetid fetus fever fewer fiber fibre ficus field fiend fiery fifth fifty fight filer filet filly filmy filth final finch finer first fishy fixer fizzy fjord flack flail flair flake flaky flame flank flare flash flask fleck fleet flesh flick flier fling flint flirt float flock flood floor flora floss flour flout flown fluff fluid fluke flume flung flunk flush flute'
  ).split(' ').slice(0, 256);

  function defaultRng(buf) {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      return globalThis.crypto.getRandomValues(buf);
    }
    throw new Error('Cryptographic random generator is unavailable in this environment.');
  }

  function randomInt(max, rng) {
    if (max <= 1) return 0;
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    while (true) {
      rng(buf);
      if (buf[0] < limit) return buf[0] % max;
    }
  }

  function calculateEntropy(wordCount, includeNumber = false) {
    const raw = wordCount * Math.log2(WORDS.length) + (includeNumber ? Math.log2(100) : 0);
    const bits = Math.round(raw * 10) / 10;
    let strength = 'Weak';
    if (bits >= 80) strength = 'Very strong';
    else if (bits >= 60) strength = 'Strong';
    else if (bits >= 40) strength = 'Fair';
    return { bits, strength, wordlistSize: WORDS.length };
  }

  function generatePassphrase(options = {}, rng = defaultRng) {
    const words = options.words === undefined ? 5 : Number(options.words);
    if (!Number.isInteger(words) || words < MIN_WORDS || words > MAX_WORDS) {
      throw new Error(`Word count must be an integer between ${MIN_WORDS} and ${MAX_WORDS}.`);
    }
    const sep = options.separator === undefined ? '-' : String(options.separator);
    if (sep.length > 4) throw new Error('Separator must be at most 4 characters.');
    const titleCase = Boolean(options.titleCase);
    const includeNumber = Boolean(options.includeNumber);

    const bytes = new Uint8Array(words);
    rng(bytes);
    const picked = Array.from(bytes, b => {
      const w = WORDS[b];
      return titleCase ? w[0].toUpperCase() + w.slice(1) : w;
    });

    if (includeNumber) {
      const num = String(randomInt(100, rng)).padStart(2, '0');
      const idx = randomInt(picked.length, rng);
      picked[idx] += num;
    }

    const meta = calculateEntropy(words, includeNumber);
    return { passphrase: picked.join(sep), words: picked, ...meta };
  }

  function generatePassphrases(options = {}, rng = defaultRng) {
    const count = options.count === undefined ? 1 : Number(options.count);
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
      throw new Error(`Count must be an integer between 1 and ${MAX_COUNT}.`);
    }
    const items = [];
    let meta = null;
    for (let i = 0; i < count; i++) {
      const res = generatePassphrase(options, rng);
      items.push(res.passphrase);
      meta = { bits: res.bits, strength: res.strength, wordlistSize: res.wordlistSize };
    }
    return { passphrases: items, ...meta };
  }

  return {
    MAX_INPUT_BYTES,
    MIN_WORDS,
    MAX_WORDS,
    MAX_COUNT,
    WORDS,
    calculateEntropy,
    generatePassphrase,
    generatePassphrases
  };
}));
