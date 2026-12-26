(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["phonetic-spelling-uk"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 100,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const UK = {A:'Adam',B:'Boy',C:'Charles',D:'David',E:'Edward',F:'Frank',G:'George',H:'Henry',I:'Ida',J:'John',K:'King',L:'Lincoln',M:'Mary',N:'Nora',O:'Ocean',P:'Paul',Q:'Queen',R:'Robert',S:'Sam',T:'Tom',U:'Union',V:'Victor',W:'William',X:'X-ray',Y:'Young',Z:'Zebra'};
  const NATO = {A:'Alfa',B:'Bravo',C:'Charlie',D:'Delta',E:'Echo',F:'Foxtrot',G:'Golf',H:'Hotel',I:'India',J:'Juliett',K:'Kilo',L:'Lima',M:'Mike',N:'November',O:'Oscar',P:'Papa',Q:'Quebec',R:'Romeo',S:'Sierra',T:'Tango',U:'Uniform',V:'Victor',W:'Whiskey',X:'X-ray',Y:'Yankee',Z:'Zulu'};
  const RAF = {A:'Able',B:'Baker',C:'Charlie',D:'Dog',E:'Easy',F:'Fox',G:'George',H:'How',I:'Item',J:'Jig',K:'King',L:'Love',M:'Mike',N:'Nan',O:'Oboe',P:'Peter',Q:'Queen',R:'Roger',S:'Sugar',T:'Tare',U:'Uncle',V:'Victor',W:'William',X:'X-ray',Y:'Yoke',Z:'Zebra'};
  const DIG = {'0':'Zero','1':'One','2':'Two','3':'Three','4':'Four','5':'Five','6':'Six','7':'Seven','8':'Eight','9':'Nine','-':'Dash','.':'Point'};
  function run(input, mode = 'British / Police (Adam-Boy-Charles)') {
    assertInput(input);
    const tbl = mode.startsWith('NATO') ? NATO : mode.startsWith('RAF') ? RAF : UK;
    return input.replace(/\r\n?/g, '\n').split('\n').map(l =>
      Array.from(l.toUpperCase()).map(c => tbl[c] || DIG[c] || (c === ' ' ? '/' : c)).join(' ')
    ).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "MMT-2026",
      modes: ["British / Police (Adam-Boy-Charles)","NATO / ICAO (Alfa-Bravo-Charlie)","RAF 1943 (Able-Baker-Charlie)"],
      code: false,
      placeholder: "Type a code, postcode, or name to spell phonetically…",
      limitText: 'Up to 100,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
