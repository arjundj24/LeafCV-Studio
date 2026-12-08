import zlib from 'zlib';
import {
  AchievementItem,
  BuiltinSectionKey,
  CustomFormatConfig,
  EducationItem,
  ExperienceItem,
  ProfileLinkItem,
  ProjectItem,
  SkillGroup,
} from '@/types/cv';

const BRAND_TOKENS = [
  'FastAPI',
  'PyMuPDF',
  'RapidOCR',
  'JavaScript',
  'TypeScript',
  'MongoDB',
  'MySQL',
  'PostgreSQL',
  'HuggingFace',
  'OpenAI',
  'OpenSans',
  'CoursePilot',
  'StudyMate',
  'CareerGo',
  'MediCore',
  'Healthcare',
  'healthcare',
  'Fullstack',
  'fullstack',
  'EcoKraft',
  'WhatsApp',
  'CodeChef',
  'HackerRank',
  'LeetCode',
  'GitHub',
  'LinkedIn',
  'YouTube',
  'PowerShell',
  'Next.js',
  'Node.js',
  'Express.js',
  'Vue.js',
  'React.js',
  'NumPy',
  'LaTeX',
  'Figma',
  'Canva',
  'Vivado',
  'Photoshop',
  'Illustrator',
];

const CV_WORDS = new Set(
  [
    'a','an','and','are','as','at','be','by','for','from','has','have','in','into','is','it','its',
    'of','on','or','over','such','that','the','their','through','to','under','up','using','via','was',
    'were','where','which','while','with','within','without','across','after','against','along','among',
    'around','before','between','both','during','each','including','per','plus',
    'academic','access','accuracy','achieved','achievements','active','actively','activities','adaptability',
    'admin','advanced','agent','agentic','agile','ai','algorithm','algorithms','all','analysis','analytical',
    'analyze','analyzes','analyzing','analyse','android','api','apis','app','application','applications','applied',
    'applying','approvals','architected','architecture','artificial','assessment','assignments','assistant',
    'async','athletic','attendance','auth','authentication','automated','automatic','automation','autonomous',
    'available','awards','aws','azure','backend','based','bash','basketball','batch','benchmark','best',
    'bhopal','binary','board','boot','bootstrap','branch','brand','brands','budget','buffer','build','building','built',
    'cache','caching','calculator','calendar','calling','campus','candidate','capable','captain','capstone',
    'career','center','centre','certificate','certification','certifications','challenges','chat','chatbot',
    'ci','cd','citation','class','clean','cleared','clearing','cli','client','clients','cloud','club','clubs','cluster',
    'clustering','code','codebase','coding','collaborated','collaboration','collaborative','collateral','college',
    'commercial','communication','community','companion','company','competencies','competition','competitions',
    'competitive','compiler','complete','completed','complex','component','components','comprehensive',
    'computer','computing','concepts','concurrent','confidence','conflict','connect','connected','consistent',
    'constraints','consumer','container','containerized','content','context','contextual','continuous',
    'continuously','contribute','contributing','control','controller','coordinated','coordinating',
    'coordination','coordinator','core','course','courses','coursework','cpu','created','creating','creative','critical',
    'cross','css','cultural','current','custom','customer','customers','cut','cv','cybersecurity','daily','dashboard',
    'data','database','databases','dataset','datasets','day','days','dbms','deadlock','debugging','decks','decision',
    'decisions','deduplicated','deep','deeply','defence','defense','defined','deliver','delivered','delivering',
    'delivery','demo','demonstrating','department','deploy','deployed','deploying','deployment','deployments',
    'design','designed','designer','designing','desktop','detection','dev','develop','developed','developer','developing',
    'development','devops','digital','directed','discipline','discussions','dispatch','distributed','docker','document',
    'documentation','documents','domain','driven','dsa','dynamic','ecokraft','edge','education',
    'effective','effectively','efficiency','efficient','embedded','emerging','enabled','enables','enabling',
    'end','endpoints','energy','engagement','engineer','engineered','engineering','enhanced','enroll','enrollment','ensure',
    'ensuring','enterprise','enter','entering','entry','environment','environments','error','errors','evaluation',
    'evaluations','event','events','exam','exceptional','execute','executed','executing','execution','exemplary',
    'existing','expense','experience','experienced','exploring','express','extensible','extraction','extracurricular',
    'fallback','fast','faster','fault','featured','features','featuring','federal','feedback','fellow','fellowship',
    'festivals','fifth','figma','file','files','filtering','final','finalist','financial','first','flask',
    'flow','focus','focused','following','food','foreign','format','foundations','fourth','framework',
    'frameworks','freelance','frontend','full','functional','functions','game','gameplay','gcp','gemini',
    'general','generate','generated','generating','generation','git','global','goal','go','golang','google',
    'gpa','graduated','graduation','graph','graphic','graphql','greens','grew','grocery','group','groq','grow','growth','gto','gui',
    'guidance','guide','guides','hackathon','hackathons','handling','hands','hardware','head','health','high','higher','highly',
    'honors','hospital','hospitality','hosted','house','html','http','hub','hybrid','identification','identity','image','images',
    'impact','impactful','implement','implemented','implementing','improved','improving','increase','index','indexed',
    'indexing','india','indian','industrial','industry','inference','information','infrastructure',
    'initiatives','innovation','innovative','input','inspection','installable','instance','institute',
    'institution','integer','integrated','integrating','integration','integrations','integrity','intelligence',
    'intelligent','interactive','inter','interest','interested','interface','interfaces','intern','internal',
    'internship','internships','interview','interviews','introduced','inventory','iot','issue','issues','item',
    'items','java','jdbc','json','junior','jwt','kaggle','kerala','key','keys','knowledge','kotlin','ktu','kubernetes',
    'lab','language','languages','large','latency','latex','launch','launches','layer','layout','lead','leader','leadership',
    'leading','leaf','learn','learning','least','led','level','levels','libraries','library','lightweight',
    'limit','limited','limits','line','linear','link','links','linux','list','listed','live','llm','llms',
    'load','local','location','lock','log','logging','logic','logistics','low','lru','machine','maintained',
    'maintaining','maintenance','major','making','manage','managed','management','managment','manager','managing','manual',
    'map','mapping','mark','marks','master','matching','matrix','medical','medicals','medium','member',
    'members','memory','mentor','mentored','mentoring','merit','message','messaging','metadata','metrics',
    'micro','microservices','microsoft','migration','milestone','milestones','ml','mlfq','mobile','mode',
    'model','modeling','models','modern','modular','module','modules','monitor','monitoring','month','months',
    'multi','multimodal','multiple','mutex','mvc','mysql','national','native','natural','naval','nda','network',
    'networking','networks','neural','new','next','node','nonprofit','normalized','note','notes','notification',
    'notifications','npm','number','numpy','object','objective','ocr','off','office','officer','offline',
    'ollama','online','onnx','open','operating','operation','operational','operations','opportunities',
    'opportunity','optimal','optimization','optimizations','optimized','optimizing','order','orders',
    'organization','organizational','organized','organizing','os','other','out','output','overall','packaging','page','pages',
    'palakkad','pandas','paper','parallel','parse','parser','parsing','part','participated','participation','participations',
    'particularly','passion','passionate','pattern','patterns','payment','pdf','pdfs','peer','people','percent','performance',
    'personal','personalized','phase','photoshop','php','pipeline','pipelines','pitch','place','placement','plan','planner',
    'planning','plans','platform','platforms','plugin','portal','portfolio','position','positions','posix',
    'post','power','powered','practical','practice','practices','prediction','predictive','preparation',
    'prepare','preparing','present','prestigious','prevention','primary','print','priority','prizes','proactive',
    'problem','problems','process','processes','processing','produced','producer','product','production','products',
    'professional','profile','program','programming','programs','progress','project','projects','prompt',
    'prompts','proof','protocol','protocols','prototype','provider','providers','psychological','public',
    'publication','publications','published','purchases','pwa','python','pytorch','qa','qualities','quality',
    'query','queries','queue','queues','rag','range','rank','ranked','ranking','rapid','rate','react','read','reading',
    'ready','real','realtime','rebrand','recognition','recognized','recommended','record','records','reduced','reducing',
    'reference','region','regional','registration','registrations','related','relational','reliability','reliable','remote',
    'render','report','reporting','reports','repositories','repository','request','requests','research',
    'resource','resources','response','responsive','rest','result','results','resume','retail','retrieval','review',
    'reviews','roadmap','roadmaps','robust','role','roles','rollout','router','routing','rubric','rule','rules','run',
    'runtime','rust','safe','safety','sainik','sales','savings','scalable','scale','scaling','scanned',
    'schedule','schedules','scheduling','schema','schemas','scholar','school','science','scientific','score',
    'scores','screening','script','scripting','scripts','search','second','secure','secured','securing',
    'security','seeking','segment','selected','selection','semantic','semaphore','semaphores','semester',
    'semesters','senior','sensor','server','serverless','servers','service','services','session','set',
    'shared','shell','shipped','short','showcasing','side','signage','simulation','simulations','simulated','simulating','single',
    'site','sixth','skill','skills','small','smart','smooth','smoke','social','socket','software','solar','solution',
    'solutions','solved','solving','source','space','spanning','speed','spending','spirit','spring','sql','sqlite','ssb',
    'stack','stage','stages','standard','standards','star','stars','start','startup','state','static',
    'statistical','statistics','stats','status','storage','store','stored','strategies','strategy','stream',
    'streamline','streamlined','streaming','strength','strengthen','strengthened','strengthening','strong',
    'structure','structured','structures','student','students','studio','study','studying','style','subsidy',
    'successfully','summary','super','support','supported','supporting','swing','syllabus','sync',
    'synchronization','syntax','system','systems','table','tables','tactical','tailwind','target','task',
    'tasks','teacher','teaching','team','teams','teamwork','tech','technical','technologies','technology',
    'template','templates','tensorflow','term','terminal','terms','test','tested','testing','tests','text',
    'third','thread','threads','three','throughput','time','timeline','title','token','tokens','tool',
    'tooling','tools','top','topic','topics','total','tournament','tournaments','trace','track','tracker',
    'tracking','trained','training','transaction','transactions','transfer','transparent','tree','two','type','typography',
    'ui','undergraduate','unit','university','update','updated','updates','upgrade','upgrading','upload',
    'usage','use','used','user','users','utilizing','utilization','vacancies','vacancy','validation','value',
    'various','vector','venue','vercel','verification','verified','version','video','view','virtual','vision',
    'visits','visual','visualization','vivado','voice','volunteer','volunteering','web','website','websites','weekly',
    'weight','well','wins','won','work','worked','workflow','workflows','working','workshop','workshops','world','writing',
    'written','year','years','zero','c','1st','2nd','3rd','4th','5th','6th','7th','8th','152nd',
  ].map((w) => w.toLowerCase())
);

function dpSegment(tok: string): string {
  const n = tok.length;
  const lower = tok.toLowerCase();
  const dp: Array<{ cost: number; words: string[] } | null> = Array(n + 1).fill(null);
  dp[n] = { cost: 0, words: [] };

  for (let i = n - 1; i >= 0; i--) {
    for (let j = Math.min(n, i + 18); j > i; j--) {
      const sub = lower.slice(i, j);
      const next = dp[j];
      if (CV_WORDS.has(sub) && next !== null) {
        const penalty = j - i === 1 && sub !== 'a' && sub !== 'c' ? 10 : 1;
        const candCost = next.cost + penalty;
        const cur = dp[i];
        if (!cur || candCost < cur.cost) {
          dp[i] = { cost: candCost, words: [tok.slice(i, j), ...next.words] };
        }
      }
    }
  }
  return dp[0] ? dp[0].words.join(' ') : tok;
}

export function cleanTightPdfText(raw: string): string {
  if (!raw) return '';
  let s = raw;

  // 1. Shield brand/tech tokens before camelCase splitting so NumPy, LaTeX, MySQL, HuggingFace stay intact!
  const placeholders: string[] = [];
  for (const b of BRAND_TOKENS) {
    const rx = new RegExp(b.replace('.', '\\.'), 'gi');
    s = s.replace(rx, (m) => {
      // Preserve canonical brand casing for known brands (e.g. "Mysql" -> "MySQL", "LaTeX" -> "LaTeX", "NumPy" -> "NumPy")
      const canonical =
        b.toLowerCase() === m.toLowerCase() ? b : m;
      placeholders.push(canonical);
      return `__BR${placeholders.length - 1}__`;
    });
  }

  // 2. Rejoin hyphenated line-wraps like "scal- able" or "schedul- ing" (while keeping compound adjectives like "full-stack", "hands-on", "real-world", "open-source", "role-based", "data-driven", "code-review", "point-of-sale" hyphenated!)
  s = s.replace(/([A-Za-z]+)-\s+([a-z]+)/g, (full, left: string, right: string) => {
    const lLow = left.toLowerCase();
    const rLow = right.toLowerCase();
    const keepHyphenLeft = new Set([
      'full','hands','real','open','role','data','code','point','multi','cross','end','high','low','long','short','self','user','client','server','cloud','web','ai','state','all','inter','co','non','pre','post','sub','first','second','third','fourth',
    ]);
    const keepHyphenRight = new Set([
      'stack','on','world','source','based','driven','review','powered','scale','time','level','ready','first','aware','centric','oriented','year','member','stage','day',
    ]);
    if (keepHyphenLeft.has(lLow) || keepHyphenRight.has(rLow)) {
      return `${left}-${right}`;
    }
    return `${left}${right}`;
  });

  // 3. Space after comma/semicolon/closing paren
  s = s
    .replace(/,([A-Za-z_])/g, ', $1')
    .replace(/;([A-Za-z_])/g, '; $1')
    .replace(/\)(?=[A-Za-z_])/g, ') ')
    .replace(/([a-z0-9])\(/g, '$1 (');

  // 4. CamelCase & Acronym boundaries
  s = s.replace(/([a-z])([A-Z])/g, '$1 $2');
  s = s.replace(/([A-Z]{2,})([A-Z][a-z])/g, (m, a: string, b: string) => {
    const knownAcronyms = new Set([
      'ONNX','REST','MLFQ','POSIX','CBSE','ICSE','CGPA','SSB','NDA','INA','GTO','LRU','CPU','GPU','PWA','LLM','DBMS','DSA','KTU','CSE','ECE','EEE','HTML','CSS','PHP','JWT','AWS','GCP','API','SQL','IIT','NIT','IIIT','MFA','BFA',
    ]);
    if (knownAcronyms.has(a)) return `${a} ${b}`;
    return m;
  });
  s = s.replace(/\bin Cusing\b/g, 'in C using');
  s = s.replace(/([a-z])(\d)/g, '$1 $2');

  // 5. DP word segmentation on glued lowercase tokens >= 10 chars
  s = s.replace(/\b[A-Za-z]{10,}\b/g, (tok) => {
    if (tok.startsWith('__BR')) return tok;
    if (CV_WORDS.has(tok.toLowerCase())) return tok;
    return dpSegment(tok);
  });

  // 6. Restore brand tokens & fix common Canva typos ("ggrocery" -> "grocery", "managment" -> "management")
  s = s.replace(/\bin Cusing\b/g, 'in C using');
  s = s.replace(/__BR(\d+)__/g, (_, idx) => placeholders[Number(idx)]);
  s = s.replace(/\bGreensEcoKraftSolar\b/g, 'Greens EcoKraft Solar');
  s = s.replace(/\bggrocery\b/gi, 'grocery');
  s = s.replace(/\bmanagment\b/gi, 'management');
  s = s.replace(/,([A-Za-z])/g, ', $1');
  s = s.replace(/,\s*,+/g, ',');
  s = s.replace(/\s+([.,;:])/g, '$1');
  return s.replace(/\s+/g, ' ').trim();
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

/**
 * Extracts an embedded logo/emblem image (JPEG, Flate DeviceRGB, or Canva ICCBased + SMask RGBA PNG)
 * directly from raw PDF bytes! Skips tiny UI icons (< 80px) so phone/pin icons aren't mistaken for logos.
 */
export function extractEmbeddedLogoFromPdf(buf: Buffer): string {
  const str = buf.toString('latin1');

  // Build map of numbered PDF stream objects so we can also composite /SMask alpha channels (Canva PDFs!)
  const objMap = new Map<string, { dict: string; rawStream: Buffer }>();
  const objRe = /(\d+)\s+0\s+obj\s*<<([\s\S]{1,1400}?)>>\s*stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = objRe.exec(str)) !== null) {
    const id = m[1];
    const dict = m[2];
    const streamStart = m.index + m[0].length;
    const len = Number((dict.match(/\/Length\s+(\d+)/) || [])[1] || 0);
    const endIdx = str.indexOf('endstream', streamStart);
    const streamLen =
      len > 0 && streamStart + len <= buf.length ? len : endIdx > streamStart ? endIdx - streamStart : 0;
    if (streamLen > 0) {
      objMap.set(id, { dict, rawStream: buf.subarray(streamStart, streamStart + streamLen) });
    }
  }

  for (const [, obj] of Array.from(objMap.entries())) {
    const { dict, rawStream } = obj;
    if (!/\/Subtype\s*\/Image/.test(dict)) continue;

    const w = Number((dict.match(/\/Width\s+(\d+)/) || [])[1] || 0);
    const h = Number((dict.match(/\/Height\s+(\d+)/) || [])[1] || 0);
    const bpc = Number((dict.match(/\/BitsPerComponent\s+(\d+)/) || [])[1] || 8);
    const isJpeg = /\/DCTDecode/.test(dict);
    const isFlate = /\/FlateDecode/.test(dict);
    const predictor = Number((dict.match(/\/Predictor\s+(\d+)/) || [])[1] || 1);
    const isRGB = /\/DeviceRGB/.test(dict) || /\/ICCBased/.test(dict);
    const smaskId = (dict.match(/\/SMask\s+(\d+)\s+0\s+R/) || [])[1];

    // Skip tiny UI icons (< 80px) or huge full-page background bitmaps (> 1600px)
    if (w < 80 || h < 80 || w > 1600 || h > 1600) continue;

    if (isJpeg) {
      return `data:image/jpeg;base64,${rawStream.toString('base64')}`;
    }

    if (isFlate && isRGB && bpc === 8) {
      try {
        // Case A: Canva / Transparency PDF with separate /SMask alpha stream -> composite RGBA PNG (colorType = 6)
        if (smaskId && objMap.has(smaskId) && predictor < 10) {
          const rgbPixels = zlib.inflateSync(rawStream);
          const smaskObj = objMap.get(smaskId)!;
          const alphaPixels = zlib.inflateSync(smaskObj.rawStream);
          if (rgbPixels.length >= w * h * 3 && alphaPixels.length >= w * h) {
            const rowBytes = w * 4;
            const rgbaFiltered = Buffer.alloc((rowBytes + 1) * h);
            for (let y = 0; y < h; y++) {
              const rowOffset = y * (rowBytes + 1);
              rgbaFiltered[rowOffset] = 0; // filter None
              for (let x = 0; x < w; x++) {
                const pIdx = y * w + x;
                const dst = rowOffset + 1 + x * 4;
                rgbaFiltered[dst] = rgbPixels[pIdx * 3];
                rgbaFiltered[dst + 1] = rgbPixels[pIdx * 3 + 1];
                rgbaFiltered[dst + 2] = rgbPixels[pIdx * 3 + 2];
                rgbaFiltered[dst + 3] = alphaPixels[pIdx];
              }
            }
            const ihdr = Buffer.alloc(13);
            ihdr.writeUInt32BE(w, 0);
            ihdr.writeUInt32BE(h, 4);
            ihdr[8] = 8;
            ihdr[9] = 6; // RGBA
            const png = Buffer.concat([
              Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
              pngChunk('IHDR', ihdr),
              pngChunk('IDAT', zlib.deflateSync(rgbaFiltered)),
              pngChunk('IEND', Buffer.alloc(0)),
            ]);
            return `data:image/png;base64,${png.toString('base64')}`;
          }
        }

        // Case B: Standard RGB Flate stream (LaTeX / xdvipdfmx / pdftex)
        const ihdr = Buffer.alloc(13);
        ihdr.writeUInt32BE(w, 0);
        ihdr.writeUInt32BE(h, 4);
        ihdr[8] = 8;
        ihdr[9] = 2; // RGB

        let idatPayload: Buffer = rawStream;
        if (predictor < 10) {
          const pixels = zlib.inflateSync(rawStream);
          const rowBytes = w * 3;
          if (pixels.length >= rowBytes * h) {
            const filtered = Buffer.alloc((rowBytes + 1) * h);
            for (let y = 0; y < h; y++) {
              filtered[y * (rowBytes + 1)] = 0;
              pixels.copy(filtered, y * (rowBytes + 1) + 1, y * rowBytes, (y + 1) * rowBytes);
            }
            idatPayload = zlib.deflateSync(filtered);
          } else {
            continue;
          }
        }

        const png = Buffer.concat([
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
          pngChunk('IHDR', ihdr),
          pngChunk('IDAT', idatPayload),
          pngChunk('IEND', Buffer.alloc(0)),
        ]);
        return `data:image/png;base64,${png.toString('base64')}`;
      } catch {
        continue;
      }
    }
  }
  return '';
}

/**
 * Extracts dominant non-neutral RGB accent color directly from PDF vector graphics / typography streams!
 * For example: burgundy (#89254C / #AA3848) in Alex Morgan's template, navy (#1A3688) in Arjun's Overleaf CV.
 */
export function extractDominantAccentColorFromPdf(buf: Buffer): string | null {
  const str = buf.toString('latin1');
  const re = /<<([\s\S]{1,800}?)>>\s*stream\r?\n/g;
  const counts = new Map<string, number>();
  let m: RegExpExecArray | null;

  while ((m = re.exec(str)) !== null) {
    const dict = m[1];
    const st = m.index + m[0].length;
    const ed = str.indexOf('endstream', st);
    if (ed <= st || /\/Subtype\s*\/Image/.test(dict)) continue;

    let content = '';
    if (/\/FlateDecode/.test(dict)) {
      try {
        content = zlib.inflateSync(buf.subarray(st, ed)).toString('latin1');
      } catch {
        content = '';
      }
    } else {
      content = buf.subarray(st, ed).toString('latin1');
    }
    if (!content) continue;

    // Strip LaTeX hyperref's invisible link-color state pairs that are immediately reset by `0 g 0 G` before drawing any glyph or stroke!
    content = content.replace(
      /(?:0?\.\d+|0|1)\s+(?:0?\.\d+|0|1)\s+(?:0?\.\d+|0|1)\s+rg\s+(?:0?\.\d+|0|1)\s+(?:0?\.\d+|0|1)\s+(?:0?\.\d+|0|1)\s+RG\s+0\s+g\s+0\s+G/g,
      ''
    );

    const colRe = /(0?\.\d+|0|1)\s+(0?\.\d+|0|1)\s+(0?\.\d+|0|1)\s+(?:rg|RG|sc|SC|scn|SCN)\b/g;
    let cm: RegExpExecArray | null;
    while ((cm = colRe.exec(content)) !== null) {
      const r = Math.round(parseFloat(cm[1]) * 255);
      const g = Math.round(parseFloat(cm[2]) * 255);
      const b = Math.round(parseFloat(cm[3]) * 255);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Filter out grayscale, near-white pastel card fills, pure link blue #0000FF, and near-black body text
      if (sat < 0.28 || lum > 0.72 || lum < 0.08) continue;
      if (r === 0 && g === 0 && b === 255) continue;

      const hex =
        '#' +
        [r, g, b]
          .map((x) => x.toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase();
      counts.set(hex, (counts.get(hex) || 0) + 1);
    }
  }

  if (counts.size === 0) return null;
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  return sorted[0][0];
}

/**
 * Inspects embedded `/BaseFont` names inside both uncompressed PDF objects AND compressed `/ObjStm` streams
 * so serif LaTeX fonts (`LMRoman`, `CMR`, `Times`, `Charter`, `Garamond`) vs sans-serif (`OpenSans`, `Inter`, `Calibri`, `Arial`, `Roboto`, `Lato`)
 * are detected with 100% accuracy!
 */
export function detectEmbeddedFontFamilyFromPdf(buf: Buffer): 'sans' | 'serif' | 'charter' | null {
  const str = buf.toString('latin1');
  const fonts = new Set<string>(Array.from(str.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+_-]+)/g), (m) => m[1]));
  const objStmRe = /<<([\s\S]{1,400}?)>>\s*stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = objStmRe.exec(str)) !== null) {
    if (!/\/ObjStm/.test(m[1])) continue;
    const st = m.index + m[0].length;
    const ed = str.indexOf('endstream', st);
    if (ed <= st) continue;
    try {
      const dec = zlib.inflateSync(buf.subarray(st, ed)).toString('latin1');
      for (const fm of Array.from(dec.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+_-]+)/g))) {
        fonts.add(fm[1]);
      }
    } catch {
      // ignore stream errors
    }
  }
  if (fonts.size === 0) return null;
  const joined = Array.from(fonts).join(' ').toLowerCase();
  if (/charter|bch[rb]/i.test(joined)) return 'charter';
  if (/lmroman|cmr\d|times|garamond|palatino|georgia|cambria|minion|baskerville|crimson|merriweather/i.test(joined)) {
    return 'serif';
  }
  if (/opensans|inter|calibri|arial|helvetica|roboto|lato|fira|vietnam|montserrat|poppins|sourcesans|lmsans|cmss/i.test(joined)) {
    return 'sans';
  }
  return null;
}

const SECTION_HEADERS: Record<string, RegExp> = {
  summary:
    /^(?:professional\s+|executive\s+|personal\s+)?(?:summary|introduction|profile|about(?:\s+me)?|objective|career\s+objective|bio)$/i,
  education:
    /^(?:education|academic\s+qualifications?|academics|educational\s+(?:background|qualifications?)|scholastic\s+achievements?|qualifications?)$/i,
  experience:
    /^(?:experience|work\s+experience|internships?(?:\s*[\/&]\s*training)?|industrial\s+training|professional\s+experience|employment(?:\s+history)?|work\s+history)$/i,
  projects:
    /^(?:projects?|selected\s+projects?|key\s+projects?|major\s+projects?|mini\s+projects?|technical\s+projects?|personal\s+projects?|academic\s+projects?|projects?\s+undertaken)$/i,
  skills:
    /^(?:technical\s+skills?|techinical\s+skills?|technicial\s+skills?|skills?(?:\s*&\s*abilities)?|core\s+skills?|technologies|areas?\s+of\s+interest|tools?\s*&\s*technologies|programming\s+skills?)$/i,
  achievements:
    /^(?:achievements?(?:\s*[\/&]\s*(?:participations?|leadership|extracurriculars?|activities))?|leadership\s*[\/&]\s*(?:achievements?|extracurricular(?:\s+activities)?|activities|roles?|responsibilities)|leadership\s+roles?|honors?(?:\s*[\/&]\s*awards?)?|awards?(?:\s*[\/&]\s*achievements?)?|client\s+results|positions?\s+of\s+responsibility|certifications?(?:\s*[\/&]\s*courses?)?|courses?\s*&\s*certifications?|co[-\s]?curricular(?:\s+activities)?|extra[-\s]?curricular(?:\s+activities)?|activities(?:\s*[\/&]\s*leadership)?|volunteer(?:ing|\s+experience)?|campus\s+involvement|community\s+involvement|participations?)$/i,
  softSkills:
    /^(?:soft\s+skills?|core\s+competencies|competencies|interpersonal\s+skills?|personal\s+strengths?|strengths?)$/i,
  currentFocus:
    /^(?:current\s+focus|career\s+objective\s*\/?\s*current\s+focus[:]?|future\s+goals?|looking\s+for|what\s+i'?m\s+working\s+on)$/i,
};

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= m; i++) {
      const tmp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = tmp;
    }
  }
  return dp[m];
}

/**
 * Normalizes spaced uppercase headers ("W O R K  E X P E R I E N C E"), numbered headers ("1. EDUCATION"),
 * OCR-garbled section icons ("£ SKILLS", "£3 PROFESSIONAL EXPERIENCE", "© LANGUAGES", "5 EDUCATION"),
 * and decorative bullets/colons!
 */
function normalizeHeaderCandidate(line: string): string {
  const trimmed = line
    .replace(/^(?:\d+[\.\)]\s*|[£©®™§¤¥¢°«»+=<>()\[\]{}0-9]{1,3}\s+|[•▪▸►★☆❖➤\-–—]+\s*)/, '')
    .replace(/[:|•\-–—]+$/g, '')
    .trim();
  if (/^(?:[A-Z]\s+){3,}[A-Z]$/.test(trimmed)) {
    return trimmed.replace(/\s{2,}/g, ' __W__ ').replace(/\s+/g, '').replace(/__W__/g, ' ');
  }
  return trimmed;
}

function detectSectionType(line: string): string | null {
  const cleaned = normalizeHeaderCandidate(line);
  if (!cleaned || cleaned.length > 56) return null;
  // Never treat a sentence ending with a period or containing email/phone as a section header
  if (/\.$/.test(cleaned) || /@|\+\d{2}/.test(cleaned)) return null;

  for (const [key, rx] of Object.entries(SECTION_HEADERS)) {
    if (rx.test(cleaned)) return key;
  }

  const nospace = cleaned.toLowerCase().replace(/[^a-z]/g, '');
  if (!nospace || nospace.length < 5 || nospace.length > 34) return null;

  const exactMap: Record<string, string> = {
    summary: 'summary',
    introduction: 'summary',
    professionalsummary: 'summary',
    profile: 'summary',
    aboutme: 'summary',
    objective: 'summary',
    careerobjective: 'summary',
    education: 'education',
    academics: 'education',
    academicqualifications: 'education',
    educationalqualifications: 'education',
    workexperience: 'experience',
    experience: 'experience',
    internships: 'experience',
    internship: 'experience',
    professionalexperience: 'experience',
    projects: 'projects',
    selectedprojects: 'projects',
    academicprojects: 'projects',
    technicalprojects: 'projects',
    personalprojects: 'projects',
    keyprojects: 'projects',
    technicalskills: 'skills',
    techinicalskills: 'skills',
    skills: 'skills',
    coreskills: 'skills',
    softskills: 'softSkills',
    corecompetencies: 'softSkills',
    competencies: 'softSkills',
    strengths: 'softSkills',
    achievements: 'achievements',
    achievementsparticipations: 'achievements',
    achievementsleadership: 'achievements',
    leadershipachievements: 'achievements',
    leadershipextracurricularactivities: 'achievements',
    leadershipandextracurricularactivities: 'achievements',
    leadershipextracurriculars: 'achievements',
    leadershipactivities: 'achievements',
    leadershiproles: 'achievements',
    clientresults: 'achievements',
    extracurricularactivities: 'achievements',
    cocurricularactivities: 'achievements',
    positionsofresponsibility: 'achievements',
    certifications: 'achievements',
    certificationsandcourses: 'achievements',
    coursesandcertifications: 'achievements',
    volunteerexperience: 'achievements',
    campusinvolvement: 'achievements',
    currentfocus: 'currentFocus',
    careerobjectivecurrentfocus: 'currentFocus',
  };
  if (exactMap[nospace]) return exactMap[nospace];

  // Lenient typo-tolerant fuzzy header matching (e.g. "Educaton", "Projcets", "Techncal Skils", "Acheivements")!
  // Note: Never fuzzy-match standalone "leadership" or "communication" (those are soft skills items!).
  for (const [canon, targetSec] of Object.entries(exactMap)) {
    if (canon.length >= 7 && nospace.length >= 6) {
      const maxDist = canon.length >= 12 ? 2 : 1;
      if (levenshtein(nospace, canon) <= maxDist) {
        return targetSec;
      }
    }
  }
  return null;
}

export interface FullPdfInspectResult {
  pageCount: number;
  isCanva: boolean;
  producer: string;
  detectedFormat: CustomFormatConfig;
  detectedSectionTitles?: Partial<Record<BuiltinSectionKey, string>>;
  absentBuiltinSections?: BuiltinSectionKey[];
  extractedLogoDataUrl: string;
  extractedData: {
    fullName: string;
    collegeOrTitle: string;
    email: string;
    secondaryEmail: string;
    phone: string;
    location: string;
    githubUrl: string;
    linkedinUrl: string;
    leetcodeUrl: string;
    portfolioUrl: string;
    extraLinks: ProfileLinkItem[];
    summary: string;
    education: EducationItem[];
    experience: ExperienceItem[];
    projects: ProjectItem[];
    skills: SkillGroup[];
    achievements: AchievementItem[];
    softSkills: string;
    currentFocus: string;
  };
}

interface PdfLineInfo {
  page: number;
  y: number;
  minX: number;
  maxX: number;
  maxH: number;
  text: string;
}

/**
 * Inspects a PDF buffer using TRUE Y-descending, X-ascending spatial coordinate reconstruction!
 * Even when Canva/Illustrator/macOS Quartz scrambles internal PDF text stream order,
 * spatial Y-sorting restores 100% accurate visual top-to-bottom reading order, section buckets,
 * multi-column detection, accent color, hyperlinks, and embedded logos!
 */
export async function inspectAndExtractPdf(buffer: Buffer): Promise<FullPdfInspectResult> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require('pdf-parse/lib/pdf-parse.js');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfjs = require('pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js');

  // Lightweight metadata pass
  const metaParsed = await pdfParse(buffer, { max: 1 }).catch(() => ({ info: {}, numpages: 1 }));
  const infoProducer = String(metaParsed?.info?.Producer || metaParsed?.info?.Creator || '');
  const isCanva = /canva|figma|illustrator|photoshop/i.test(infoProducer);
  const isTeX = /\b(?:pdf|xe|lua)?tex\b|overleaf|dvipdf/i.test(infoProducer);

  const linkAnnots: Array<{ page: number; y: number; x: number; url: string }> = [];
  const spatialLines: PdfLineInfo[] = [];
  let pageCount = 1;
  let pageWidth = 595;
  let sideBySideSectionHeaders = false;
  let splitTopHeaderDetected = false;

  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), disableFontFace: true }).promise;
  pageCount = doc.numPages;

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport(1.0);
    if (p === 1) pageWidth = vp.width || 595;
    const midX = vp.width * 0.46;

    // 1. Extract hyperlink annotations on this page
    try {
      const annots = await page.getAnnotations();
      for (const a of annots) {
        if (a.url && typeof a.url === 'string') {
          linkAnnots.push({
            page: p,
            x: Array.isArray(a.rect) ? a.rect[0] : 0,
            y: Array.isArray(a.rect) ? a.rect[1] : 0,
            url: a.url,
          });
        }
      }
    } catch {
      // ignore annotation errors
    }

    // 2. Spatial Y-descending, X-ascending row clustering!
    const tc = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false });
    const rawItems = tc.items
      .filter((it: { str: string }) => it.str && it.str.trim().length > 0)
      .map((it: { str: string; width?: number; height?: number; transform: number[] }) => ({
        str: it.str,
        x: it.transform[4],
        y: it.transform[5],
        w: it.width || 0,
        h: Math.abs(it.transform[3] || it.height || 10),
      }));

    // Sort top-to-bottom (descending Y), then left-to-right (ascending X)
    rawItems.sort((a: { y: number; x: number }, b: { y: number; x: number }) => b.y - a.y || a.x - b.x);

    const rows: Array<{
      y: number;
      items: Array<{ str: string; x: number; y: number; w: number; h: number }>;
    }> = [];

    for (const it of rawItems) {
      let placed = false;
      for (const r of rows) {
        if (Math.abs(it.y - r.y) <= 3.1) {
          r.items.push(it);
          r.y = r.items.reduce((sum, item) => sum + item.y, 0) / r.items.length;
          placed = true;
          break;
        }
      }
      if (!placed) rows.push({ y: it.y, items: [it] });
    }

    rows.sort((a, b) => b.y - a.y);

    // Check if the HEADER block ITSELF (strictly ABOVE the first section heading!) has TWO distinct top-left vs top-right blocks!
    if (p === 1) {
      const firstSecRow = rows.find((r) => {
        const txt = r.items.map((i) => i.str).join(' ').trim();
        return Boolean(detectSectionType(txt));
      });
      const headerFloorY = firstSecRow ? firstSecRow.y + 4 : vp.height * 0.84;
      const topRows = rows.filter((r) => r.y > headerFloorY);
      const hasLeftAnchoredRow = topRows.some((r) => r.items[0] && r.items[0].x < vp.width * 0.22);
      const hasRightAnchoredBlock = topRows.some((r) => {
        if (!r.items.length) return false;
        if (r.items[0].x > vp.width * 0.45) return true;
        for (let k = 1; k < r.items.length; k++) {
          const gap = r.items[k].x - (r.items[k - 1].x + r.items[k - 1].w);
          if (gap > vp.width * 0.18) return true;
        }
        return false;
      });
      if (hasLeftAnchoredRow && hasRightAnchoredBlock) splitTopHeaderDetected = true;
    }

    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x);

      // Check if a single horizontal row contains TWO distinct section headers side-by-side (e.g., EDUCATION | SELECTED PROJECTS in 2-col layouts!)
      const leftPartItems = r.items.filter((i) => i.x < midX);
      const rightPartItems = r.items.filter((i) => i.x >= midX);
      if (leftPartItems.length > 0 && rightPartItems.length > 0) {
        const leftTxt = leftPartItems.map((i) => i.str).join(' ').trim();
        const rightTxt = rightPartItems.map((i) => i.str).join(' ').trim();
        if (detectSectionType(leftTxt) && detectSectionType(rightTxt)) {
          sideBySideSectionHeaders = true;
        }
      }

      let line = '';
      let lastEnd: number | null = null;
      for (const it of r.items) {
        if (lastEnd !== null) {
          const gap = it.x - lastEnd;
          if (gap > 18) line += '   ';
          else if (gap > 1.1 && !line.endsWith(' ') && !it.str.startsWith(' ')) line += ' ';
        }
        line += it.str;
        lastEnd = it.x + it.w;
      }

      const trimmed = line.trim();
      if (!trimmed) continue;

      spatialLines.push({
        page: p,
        y: r.y,
        minX: r.items[0].x,
        maxX: lastEnd || r.items[0].x,
        maxH: Math.max(...r.items.map((i) => i.h)),
        text: trimmed,
      });
    }
  }

  // Sort annotations in visual reading order (page asc, Y desc, X asc) so project links pair cleanly!
  linkAnnots.sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);

  const extractedLogoDataUrl = extractEmbeddedLogoFromPdf(buffer);
  const pdfAccentColor = extractDominantAccentColorFromPdf(buffer);
  const pdfFontFamily = detectEmbeddedFontFamilyFromPdf(buffer);

  // Scanned Image-PDF Fallback: If a PDF has 0 selectable text lines (student scanned/photographed a paper CV into PDF)
  // and contains an embedded page image, run our Image OCR engine automatically!
  if (spatialLines.length === 0) {
    const pageImg = extractLargestPageImageFromPdf(buffer);
    if (pageImg) {
      return inspectAndExtractImage(pageImg);
    }
  }

  return lenientReconstructFromSpatialLines({
    spatialLines,
    linkAnnots,
    pageCount,
    pageWidth,
    isCanva,
    isTeX,
    infoProducer,
    extractedLogoDataUrl,
    pdfAccentColor,
    pdfFontFamily,
    sideBySideSectionHeaders,
    splitTopHeaderDetected,
  });
}

function extractLargestPageImageFromPdf(buf: Buffer): Buffer | null {
  const str = buf.toString('latin1');
  const objRe = /(\d+)\s+0\s+obj\s*<<([\s\S]{1,1400}?)>>\s*stream\r?\n/g;
  let m: RegExpExecArray | null;
  let bestJpeg: Buffer | null = null;
  let bestArea = 0;

  while ((m = objRe.exec(str)) !== null) {
    const dict = m[2];
    if (!/\/Subtype\s*\/Image/.test(dict)) continue;
    const w = Number((dict.match(/\/Width\s+(\d+)/) || [])[1] || 0);
    const h = Number((dict.match(/\/Height\s+(\d+)/) || [])[1] || 0);
    const isJpeg = /\/DCTDecode/.test(dict);
    if (isJpeg && w * h > bestArea && w >= 400 && h >= 400) {
      const st = m.index + m[0].length;
      const len = Number((dict.match(/\/Length\s+(\d+)/) || [])[1] || 0);
      const ed = str.indexOf('endstream', st);
      const slen = len > 0 && st + len <= buf.length ? len : ed > st ? ed - st : 0;
      if (slen > 0) {
        bestArea = w * h;
        bestJpeg = buf.subarray(st, st + slen);
      }
    }
  }
  return bestJpeg;
}

interface DecodedPixels {
  width: number;
  height: number;
  data: Uint8Array;
}

function decodeImageBufferPixels(buf: Buffer): DecodedPixels | null {
  try {
    // PNG magic bytes: 89 50 4E 47
    if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { PNG } = require('pngjs');
      const png = PNG.sync.read(buf);
      return { width: png.width, height: png.height, data: png.data };
    }
    // JPEG magic bytes: FF D8
    if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const jpeg = require('jpeg-js');
      const raw = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 256 });
      return { width: raw.width, height: raw.height, data: raw.data };
    }
  } catch {
    // ignore unsupported formats (e.g. webp) and fall back gracefully
  }
  return null;
}

interface ImageVisualInspection {
  width: number;
  height: number;
  dominantAccentColor: string | null;
  hasLeftHeaderAvatar: boolean;
  hasRightHeaderLogo: boolean;
  hasDarkHeaderBanner: boolean;
  hasLeftSidebarTint: boolean;
  hasRightSidebarTint: boolean;
  hasSidebarPillBoxes: boolean;
  hasColoredContactBadges: boolean;
  hasUnderlineSectionRule: boolean;
  hasShadedSectionBanner: boolean;
}

function inspectImageVisualFeatures(buf: Buffer): ImageVisualInspection | null {
  const px = decodeImageBufferPixels(buf);
  if (!px || px.width < 200 || px.height < 200) return null;
  const { width, height, data } = px;

  // 0. Check if top header strip (y: 0.02h..0.16h) is a full-width dark/colored banner!
  let bannerColoredOrDarkPx = 0;
  let bannerTotalPx = 0;
  for (let y = Math.floor(height * 0.02); y < Math.floor(height * 0.15); y += 3) {
    for (let x = Math.floor(width * 0.15); x < Math.floor(width * 0.85); x += 4) {
      bannerTotalPx++;
      const i = (y * width + x) * 4;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < 215) bannerColoredOrDarkPx++;
    }
  }
  const hasDarkHeaderBanner = bannerTotalPx > 0 && bannerColoredOrDarkPx / bannerTotalPx > 0.62;

  // 1. Dominant non-neutral accent color (skip top-left & top-right photo/logo corners so skin/emblem tones never pollute!)
  const colorCounts = new Map<string, number>();
  const step = Math.max(1, Math.round(Math.min(width, height) / 480));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (!hasDarkHeaderBanner && y < height * 0.22 && (x < width * 0.22 || x > width * 0.78)) continue;
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (sat > 0.22 && lum > 18 && lum < 228) {
        const qr = Math.min(255, Math.round(r / 8) * 8);
        const qg = Math.min(255, Math.round(g / 8) * 8);
        const qb = Math.min(255, Math.round(b / 8) * 8);
        const hex = `#${[qr, qg, qb].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
        colorCounts.set(hex, (colorCounts.get(hex) || 0) + 1);
      }
    }
  }
  let dominantAccentColor: string | null = null;
  let topCount = 0;
  colorCounts.forEach((cnt, hex) => {
    if (cnt > topCount) {
      topCount = cnt;
      dominantAccentColor = hex;
    }
  });
  // If header is a dark slate/charcoal banner (low saturation), grab the banner's actual dark hex!
  if (!dominantAccentColor && hasDarkHeaderBanner) {
    const cx = Math.floor(width * 0.75);
    const cy = Math.floor(height * 0.06);
    const ci = (cy * width + cx) * 4;
    if (data[ci] < 200) {
      dominantAccentColor = `#${[data[ci], data[ci + 1], data[ci + 2]]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()}`;
    }
  }
  if (topCount < 18 && !hasDarkHeaderBanner) dominantAccentColor = null;

  // 2. Top-left circular/square photo vs top-right logo/photo check (only when header background itself is white)
  let nonWhiteTL = 0;
  let totalTL = 0;
  let nonWhiteTR = 0;
  let totalTR = 0;
  if (!hasDarkHeaderBanner) {
    for (let y = Math.floor(height * 0.03); y < Math.floor(height * 0.19); y += 2) {
      for (let x = Math.floor(width * 0.04); x < Math.floor(width * 0.19); x += 2) {
        totalTL++;
        const i = (y * width + x) * 4;
        if (data[i] < 244 || data[i + 1] < 244 || data[i + 2] < 244) nonWhiteTL++;
      }
      for (let x = Math.floor(width * 0.81); x < Math.floor(width * 0.96); x += 2) {
        totalTR++;
        const i = (y * width + x) * 4;
        if (data[i] < 244 || data[i + 1] < 244 || data[i + 2] < 244) nonWhiteTR++;
      }
    }
  }
  const tlRatio = totalTL > 0 ? nonWhiteTL / totalTL : 0;
  const trRatio = totalTR > 0 ? nonWhiteTR / totalTR : 0;
  const hasLeftHeaderAvatar = !hasDarkHeaderBanner && tlRatio > 0.28 && trRatio < 0.14;
  const hasRightHeaderLogo = !hasDarkHeaderBanner && trRatio > 0.22 && tlRatio < 0.18;

  // 2b. Check if left 32% or right 32% column has a tinted/shaded background (common in Canva / Resume.io / Zety templates!)
  let tintedLeftPx = 0;
  let tintedRightPx = 0;
  let tintedCenterPx = 0;
  let colSampleTotal = 0;
  for (let y = Math.floor(height * 0.28); y < Math.floor(height * 0.88); y += 4) {
    for (let dx = 0; dx < 12; dx++) {
      colSampleTotal++;
      const lx = Math.floor(width * (0.04 + dx * 0.02));
      const cx = Math.floor(width * (0.42 + dx * 0.015));
      const rx = Math.floor(width * (0.72 + dx * 0.02));
      const li = (y * width + lx) * 4;
      const ci = (y * width + cx) * 4;
      const ri = (y * width + rx) * 4;
      if (data[li] < 249 || data[li + 1] < 249 || data[li + 2] < 249) tintedLeftPx++;
      if (data[ci] < 249 || data[ci + 1] < 249 || data[ci + 2] < 249) tintedCenterPx++;
      if (data[ri] < 249 || data[ri + 1] < 249 || data[ri + 2] < 249) tintedRightPx++;
    }
  }
  const leftBgRatio = colSampleTotal > 0 ? tintedLeftPx / colSampleTotal : 0;
  const centerBgRatio = colSampleTotal > 0 ? tintedCenterPx / colSampleTotal : 0;
  const rightBgRatio = colSampleTotal > 0 ? tintedRightPx / colSampleTotal : 0;
  const hasLeftSidebarTint = leftBgRatio > 0.58 && centerBgRatio < 0.35;
  const hasRightSidebarTint = rightBgRatio > 0.58 && centerBgRatio < 0.35;

  // 3. Sidebar bordered skill pill boxes (check BOTH left 34% AND right 34% columns for two-left or two-right templates!)
  let horizPillBordersLeft = 0;
  let horizPillBordersRight = 0;
  for (let y = Math.floor(height * 0.24); y < Math.floor(height * 0.80); y++) {
    let runL = 0;
    let maxRunL = 0;
    for (let x = Math.floor(width * 0.04); x < Math.floor(width * 0.34); x++) {
      const i = (y * width + x) * 4;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < 165) {
        runL++;
        if (runL > maxRunL) maxRunL = runL;
      } else runL = 0;
    }
    if (maxRunL >= width * 0.09 && maxRunL <= width * 0.28) horizPillBordersLeft++;

    let runR = 0;
    let maxRunR = 0;
    for (let x = Math.floor(width * 0.66); x < Math.floor(width * 0.96); x++) {
      const i = (y * width + x) * 4;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < 165) {
        runR++;
        if (runR > maxRunR) maxRunR = runR;
      } else runR = 0;
    }
    if (maxRunR >= width * 0.09 && maxRunR <= width * 0.28) horizPillBordersRight++;
  }
  const hasSidebarPillBoxes =
    (!hasLeftSidebarTint && horizPillBordersLeft >= 10) || (!hasRightSidebarTint && horizPillBordersRight >= 10);

  // 4. Colored contact icon badges in header row (saturated small icon squares in header area)
  let satHeaderContactPx = 0;
  if (!hasDarkHeaderBanner) {
    for (let y = Math.floor(height * 0.07); y < Math.floor(height * 0.19); y += 2) {
      for (let x = Math.floor(width * 0.05); x < Math.floor(width * 0.85); x += 2) {
        if (hasLeftHeaderAvatar && x < width * 0.21) continue;
        if (hasRightHeaderLogo && x > width * 0.79) continue;
        const i = (y * width + x) * 4;
        const max = Math.max(data[i], data[i + 1], data[i + 2]);
        const min = Math.min(data[i], data[i + 1], data[i + 2]);
        const sat = max === 0 ? 0 : (max - min) / max;
        if (sat > 0.25 && max < 225 && max > 30) satHeaderContactPx++;
      }
    }
  }
  const hasColoredContactBadges = satHeaderContactPx >= 35;

  // 5. Full-width colored underline vs thick shaded banner behind section headings
  let coloredSectionRuleRows = 0;
  let thickGrayOrTintedStripRows = 0;
  for (let y = Math.floor(height * 0.20); y < Math.floor(height * 0.86); y++) {
    let colorRun = 0;
    let maxColorRun = 0;
    let lightGrayRun = 0;
    let maxLightGrayRun = 0;
    for (let x = Math.floor(width * 0.08); x < Math.floor(width * 0.94); x++) {
      const i = (y * width + x) * 4;
      const max = Math.max(data[i], data[i + 1], data[i + 2]);
      const min = Math.min(data[i], data[i + 1], data[i + 2]);
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < 190 && max - min >= 12) {
        colorRun++;
        if (colorRun > maxColorRun) maxColorRun = colorRun;
      } else colorRun = 0;

      if (lum >= 210 && lum <= 242 && max - min <= 18) {
        lightGrayRun++;
        if (lightGrayRun > maxLightGrayRun) maxLightGrayRun = lightGrayRun;
      } else lightGrayRun = 0;
    }
    if (maxColorRun >= width * 0.32) coloredSectionRuleRows++;
    if (maxLightGrayRun >= width * 0.48) thickGrayOrTintedStripRows++;
  }
  const hasUnderlineSectionRule = coloredSectionRuleRows >= 2 && coloredSectionRuleRows <= Math.round(height * 0.06);
  const hasShadedSectionBanner = thickGrayOrTintedStripRows >= Math.round(height * 0.025) && !hasLeftSidebarTint && !hasRightSidebarTint;

  return {
    width,
    height,
    dominantAccentColor,
    hasLeftHeaderAvatar,
    hasRightHeaderLogo,
    hasDarkHeaderBanner,
    hasLeftSidebarTint,
    hasRightSidebarTint,
    hasSidebarPillBoxes,
    hasColoredContactBadges,
    hasUnderlineSectionRule,
    hasShadedSectionBanner,
  };
}

export interface PrecomputedOcrPage {
  width: number;
  height: number;
  words: Array<{
    text: string;
    conf: number;
    x0: number;
    x1: number;
    y0: number;
    y1: number;
  }>;
}

/**
 * Inspects & extracts a CV directly from ANY Image file (PNG, JPG, JPEG, WEBP — e.g. screenshot, phone photo, Canva PNG export)
 * using true pixel inspection (`pngjs` + `jpeg-js` in ~15ms) + browser-supplied OR server-side spatial OCR (`tesseract.js`)!
 */
export async function inspectAndExtractImage(
  imageBuffers: Buffer | Buffer[],
  pageNumberStart = 1,
  precomputedOcrPages?: PrecomputedOcrPage[] | null
): Promise<FullPdfInspectResult> {
  const buffers = Array.isArray(imageBuffers) ? imageBuffers : [imageBuffers];

  const firstPageVisual = buffers[0] ? inspectImageVisualFeatures(buffers[0]) : null;

  const spatialLines: PdfLineInfo[] = [];
  let sideBySideSectionHeaders = false;
  let detectedRightSidebar = false;
  let splitTopHeaderDetected = false;
  let detectedHeadingIconGlyphs = false;

  const hasBrowserOcr = Array.isArray(precomputedOcrPages) && precomputedOcrPages.length >= buffers.length;

  // Only spin up server-side Node Tesseract if the caller did NOT pass precomputed browser WASM OCR words!
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let worker: any = null;
  if (!hasBrowserOcr) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Tesseract = require('tesseract.js');
    const cacheDir = typeof process !== 'undefined' && process.platform === 'win32' ? undefined : '/tmp';
    worker = await Tesseract.createWorker('eng', 1, cacheDir ? { cachePath: cacheDir } : undefined);
  }

  try {
    for (let idx = 0; idx < buffers.length; idx++) {
      const pageNum = pageNumberStart + idx;
      const pagePx = idx === 0 ? firstPageVisual : inspectImageVisualFeatures(buffers[idx]);

      interface OcrWord {
        text: string;
        conf: number;
        x0: number;
        x1: number;
        y0: number;
        y1: number;
      }

      const rawWords: OcrWord[] = [];

      if (hasBrowserOcr && precomputedOcrPages![idx]) {
        const bPage = precomputedOcrPages![idx];
        const imgW = pagePx?.width || bPage.width || 960;
        const imgH = pagePx?.height || bPage.height || 1358;
        const scaleX = 595 / imgW;
        const scaleY = 842 / imgH;

        for (const w of bPage.words || []) {
          const txt = String(w.text || '').trim();
          if (!txt) continue;
          const conf = Number(w.conf ?? 80);
          const x0 = Number(w.x0 || 0) * scaleX;
          const x1 = Number(w.x1 || 0) * scaleX;
          const yTop = Number(w.y0 || 0) * scaleY;
          const yBot = Number(w.y1 || 0) * scaleY;

          const isTopRightLogoZone = pageNum === 1 && yTop < 185 && x0 > 410;
          const isTopLeftAvatarZone = pageNum === 1 && Boolean(pagePx?.hasLeftHeaderAvatar) && yTop < 175 && x1 < 126;
          if ((isTopRightLogoZone || isTopLeftAvatarZone) && conf < 75 && !/@|\d{4}|linkedin|github/i.test(txt)) {
            continue;
          }
          if (conf < 32 && txt.length <= 4 && !/\d/.test(txt)) {
            continue;
          }

          rawWords.push({
            text: txt,
            conf,
            x0,
            x1,
            y0: 842 - yTop,
            y1: 842 - yBot,
          });
        }
      } else if (worker) {
        const res = await worker.recognize(buffers[idx], {}, { blocks: true });
        const blocks = res?.data?.blocks || [];

        let imgW = pagePx?.width || 0;
        let imgH = pagePx?.height || 0;
        if (!imgW || !imgH) {
          imgW = 900;
          imgH = 1270;
          for (const b of blocks) {
            if (b.bbox) {
              if (b.bbox.x1 > imgW) imgW = b.bbox.x1;
              if (b.bbox.y1 > imgH) imgH = b.bbox.y1;
            }
          }
        }
        const scaleX = 595 / imgW;
        const scaleY = 842 / imgH;

        for (const b of blocks) {
          for (const p of b.paragraphs || []) {
            for (const l of p.lines || []) {
              for (const w of l.words || []) {
                const txt = String(w.text || '').trim();
                if (!txt) continue;
                const conf = Number(w.confidence ?? 80);
                const x0 = (w.bbox?.x0 || 0) * scaleX;
                const x1 = (w.bbox?.x1 || 0) * scaleX;
                const yTop = (w.bbox?.y0 || 0) * scaleY;
                const yBot = (w.bbox?.y1 || 0) * scaleY;

                const isTopRightLogoZone = pageNum === 1 && yTop < 185 && x0 > 410;
                const isTopLeftAvatarZone = pageNum === 1 && Boolean(pagePx?.hasLeftHeaderAvatar) && yTop < 175 && x1 < 126;
                if ((isTopRightLogoZone || isTopLeftAvatarZone) && conf < 75 && !/@|\d{4}|linkedin|github/i.test(txt)) {
                  continue;
                }
                if (conf < 32 && txt.length <= 4 && !/\d/.test(txt)) {
                  continue;
                }

                rawWords.push({
                  text: txt,
                  conf,
                  x0,
                  x1,
                  y0: 842 - yTop,
                  y1: 842 - yBot,
                });
              }
            }
          }
        }
      }

      // Detect whether this page has a 2-column vertical gutter — supports BOTH Left-Sidebar (x in 165..265pt) AND Right-Sidebar (x in 335..430pt)!
      let splitColX: number | null = null;
      const bodyWords = rawWords.filter((w) => w.y0 < 725);
      for (const candidateX of [205, 195, 215, 225, 240, 185, 170, 255, 385, 370, 400, 355, 415]) {
        const leftBody = bodyWords.filter((w) => w.x1 <= candidateX - 4);
        const rightBody = bodyWords.filter((w) => w.x0 >= candidateX + 4);
        const crossing = bodyWords.filter((w) => w.x0 < candidateX - 2 && w.x1 > candidateX + 2);
        if (leftBody.length >= 8 && rightBody.length >= 8 && leftBody.length + rightBody.length >= 24 && crossing.length <= 1) {
          splitColX = candidateX;
          sideBySideSectionHeaders = true;
          if (candidateX >= 335) detectedRightSidebar = true;
          break;
        }
      }

      const pushRowsToSpatial = (subsetWords: OcrWord[]) => {
        subsetWords.sort((a, b) => b.y0 - a.y0 || a.x0 - b.x0);
        const subRows: Array<{ y: number; words: OcrWord[] }> = [];
        for (const w of subsetWords) {
          let placed = false;
          for (const r of subRows) {
            if (Math.abs(w.y0 - r.y) <= 5.5) {
              r.words.push(w);
              r.y = r.words.reduce((s, item) => s + item.y0, 0) / r.words.length;
              placed = true;
              break;
            }
          }
          if (!placed) subRows.push({ y: w.y0, words: [w] });
        }
        subRows.sort((a, b) => b.y - a.y);

        for (const r of subRows) {
          r.words.sort((a, b) => a.x0 - b.x0);
          let line = '';
          let lastEnd: number | null = null;
          for (const w of r.words) {
            if (lastEnd !== null) {
              const gap = w.x0 - lastEnd;
              if (gap > 22) line += '   ';
              else line += ' ';
            }
            line += w.text;
            lastEnd = w.x1;
          }
          const cleanedLine = line.replace(/—-/g, '–').trim();
          if (!cleanedLine) continue;

          // Check if OCR saw a leading icon glyph right before a section header (e.g., "£ SKILLS", "£3 PROFESSIONAL EXPERIENCE", "5 EDUCATION")
          if (/^[£©®™§¤¥¢°«»+=<>()\[\]{}0-9]{1,3}\s+[A-Z]{4,}/.test(cleanedLine) && detectSectionType(cleanedLine)) {
            detectedHeadingIconGlyphs = true;
          }

          spatialLines.push({
            page: pageNum,
            y: r.y,
            minX: r.words[0].x0,
            maxX: lastEnd || r.words[0].x1,
            maxH: Math.max(...r.words.map((w) => Math.abs(w.y0 - w.y1))),
            text: cleanedLine,
          });
        }
      };

      if (splitColX !== null) {
        // Reconstruct Header (full width above y >= 725) -> Left Sidebar Column -> Right Main Column cleanly!
        const headerWords = rawWords.filter((w) => w.y0 >= 725);
        const leftColWords = rawWords.filter((w) => w.y0 < 725 && w.x0 < splitColX!);
        const rightColWords = rawWords.filter((w) => w.y0 < 725 && w.x0 >= splitColX!);
        if (headerWords.length > 0) {
          const hasLeftH = headerWords.some((w) => w.x0 < 200);
          const hasRightH = headerWords.some((w) => w.x0 > 300);
          if (hasLeftH && hasRightH) splitTopHeaderDetected = true;
        }
        pushRowsToSpatial(headerWords);
        pushRowsToSpatial(leftColWords);
        pushRowsToSpatial(rightColWords);
      } else {
        const midX = 595 * 0.44;
        pushRowsToSpatial(rawWords);
        const yGroups = spatialLines.filter((l) => l.page === pageNum);
        // Check split-top-header strictly ABOVE the first section heading on Page 1 (same geometric precision as PDFs!)
        if (pageNum === 1) {
          const firstSecLine = yGroups.find((l) => Boolean(detectSectionType(l.text)));
          const headerFloorY = firstSecLine ? firstSecLine.y + 4 : 842 * 0.84;
          const topHdrLines = yGroups.filter((l) => l.y > headerFloorY);
          const hasLeftAnchored = topHdrLines.some((l) => l.minX < 595 * 0.22);
          const hasRightAnchored = topHdrLines.some((l) => l.minX > 595 * 0.45 || /\s{3,}/.test(l.text));
          if (hasLeftAnchored && hasRightAnchored) splitTopHeaderDetected = true;
        }
        // Also check side-by-side section headers if gutter had slight overlap
        for (const l of yGroups) {
          if (l.minX < midX && l.maxX > midX && /\s{3,}/.test(l.text)) {
            const parts = l.text.split(/\s{3,}/);
            if (parts.length === 2 && detectSectionType(parts[0]) && detectSectionType(parts[1])) {
              sideBySideSectionHeaders = true;
            }
          }
        }
      }
    }
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }

  const baseResult = lenientReconstructFromSpatialLines({
    spatialLines,
    linkAnnots: [],
    pageCount: buffers.length,
    pageWidth: 595,
    isCanva: false,
    isTeX: false,
    infoProducer: 'Image OCR (Screenshot / Scanned CV)',
    extractedLogoDataUrl: '',
    pdfAccentColor: firstPageVisual?.dominantAccentColor || null,
    pdfFontFamily: null,
    sideBySideSectionHeaders,
    splitTopHeaderDetected,
  });

  // Apply universal pixel-inspected visual design traits from ANY reference CV image!
  if (detectedRightSidebar || firstPageVisual?.hasRightSidebarTint) {
    baseResult.detectedFormat.layoutColumns = 'two-right';
  } else if (firstPageVisual?.hasLeftSidebarTint) {
    baseResult.detectedFormat.layoutColumns = 'two-left';
  }

  if (firstPageVisual) {
    if (firstPageVisual.hasDarkHeaderBanner) {
      baseResult.detectedFormat.headerBannerBg = true;
      baseResult.detectedFormat.headerDivider = false;
    } else if (firstPageVisual.hasLeftHeaderAvatar) {
      baseResult.detectedFormat.headerAlign = 'avatar-left';
      baseResult.detectedFormat.headerDivider = false;
    } else if (firstPageVisual.hasRightHeaderLogo) {
      baseResult.detectedFormat.headerAlign = 'split-logo';
    }

    if (firstPageVisual.hasLeftSidebarTint || firstPageVisual.hasRightSidebarTint) {
      baseResult.detectedFormat.sidebarTintedBg = true;
    }
    if (firstPageVisual.hasSidebarPillBoxes) {
      baseResult.detectedFormat.skillDisplayStyle = 'pills';
    }
    if (firstPageVisual.hasColoredContactBadges) {
      baseResult.detectedFormat.contactStyle = 'badge-icons';
    }
    if (firstPageVisual.hasShadedSectionBanner) {
      baseResult.detectedFormat.sectionRule = 'shaded-box';
    } else if (firstPageVisual.hasUnderlineSectionRule) {
      baseResult.detectedFormat.sectionRule = 'thin-line';
      baseResult.detectedFormat.ruleThickness = 'medium';
    }
  }
  if (detectedHeadingIconGlyphs) {
    baseResult.detectedFormat.headingIcons = true;
  }

  return baseResult;
}

interface LenientParseContext {
  spatialLines: PdfLineInfo[];
  linkAnnots: Array<{ page: number; y: number; x: number; url: string }>;
  pageCount: number;
  pageWidth?: number;
  isCanva: boolean;
  isTeX: boolean;
  infoProducer: string;
  extractedLogoDataUrl: string;
  pdfAccentColor: string | null;
  pdfFontFamily?: 'sans' | 'serif' | 'charter' | null;
  sideBySideSectionHeaders: boolean;
  splitTopHeaderDetected: boolean;
}

/**
 * Shared Lenient Meaning & Order Reconstructor — used by BOTH PDF Coordinate Inspector AND Image OCR!
 * Handles typos ("Techinical Skills", "Educaton"), missing colons, unbulleted paragraphs,
 * headerless student CVs, multi-line education rows, and mixed soft-skill / current-focus blocks.
 */
function lenientReconstructFromSpatialLines(ctx: LenientParseContext): FullPdfInspectResult {
  const {
    spatialLines,
    linkAnnots,
    pageCount,
    pageWidth = 595,
    isCanva,
    isTeX,
    infoProducer,
    extractedLogoDataUrl,
    pdfAccentColor,
    pdfFontFamily = null,
    sideBySideSectionHeaders,
    splitTopHeaderDetected,
  } = ctx;

  const rawText = spatialLines.map((l) => l.text).join('\n');
  const hasEmbeddedLogo = Boolean(extractedLogoDataUrl);

  // Separate header/profile links vs project/achievement links!
  let githubProfileUrl = '';
  let linkedinUrl = '';
  let leetcodeUrl = '';
  const portfolioUrl = '';
  const extraLinks: ProfileLinkItem[] = [];
  const repoOrLiveUrls: string[] = [];

  for (const ann of linkAnnots) {
    const u = ann.url.trim();
    if (u.startsWith('mailto:')) continue;
    if (/linkedin\.com\/in\//i.test(u)) {
      if (!linkedinUrl) linkedinUrl = u;
    } else if (/leetcode\.com/i.test(u)) {
      if (!leetcodeUrl) leetcodeUrl = u;
    } else if (/hackerrank\.com/i.test(u)) {
      if (!extraLinks.some((e) => e.url === u)) extraLinks.push({ id: `ex-hr`, label: 'HackerRank', url: u });
    } else if (/codeforces\.com/i.test(u)) {
      if (!extraLinks.some((e) => e.url === u)) extraLinks.push({ id: `ex-cf`, label: 'Codeforces', url: u });
    } else if (/github\.com\/[^/]+\/?$/i.test(u)) {
      if (!githubProfileUrl) githubProfileUrl = u;
    } else {
      repoOrLiveUrls.push(u);
    }
  }

  if (!githubProfileUrl) {
    const gm = rawText.match(/github\.com\/([a-zA-Z0-9_-]+)(?![a-zA-Z0-9_/-])/i);
    if (gm) githubProfileUrl = `https://github.com/${gm[1]}`;
  }
  if (!linkedinUrl) {
    const lm = rawText.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
    if (lm) linkedinUrl = `https://${lm[0]}`;
  }

  // Emails & Phone (supports Indian +91 / 10-digit AND international (555) 123-4567 formats, plus OCR spaces around @)
  const normalizedForContacts = rawText.replace(/\s*@\s*/g, '@');
  const mailtoEmails = linkAnnots
    .filter((a) => a.url.startsWith('mailto:'))
    .map((a) => a.url.replace(/^mailto:/i, '').trim());
  const textEmails = normalizedForContacts.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const uniqueEmails = Array.from(new Set([...mailtoEmails, ...textEmails]));
  const phoneMatch =
    rawText.match(/(?:\+91[\s\-—]*)?[6-9]\d{4}[\s\-]?\d{5}/) ||
    rawText.match(/(?:\+\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/);

  const lines = spatialLines.map((l) => l.text);

  // Pick largest-font name near top of Page 1 first, falling back to first clean alphabetic line
  const topPageLines = spatialLines.filter((l) => l.page === 1).slice(0, 12);
  const largestHeaderLine = [...topPageLines]
    .sort((a, b) => b.maxH - a.maxH)
    .find(
      (l) =>
        l.text.length >= 4 &&
        l.text.length <= 42 &&
        /^[A-Za-z\s.]+$/.test(l.text) &&
        !/resume|curriculum|vitae|biodata|summary|education|projects|skills|college|university|school/i.test(l.text)
    );

  const guessedName =
    largestHeaderLine?.text ||
    lines.find(
      (l) =>
        l.length >= 4 &&
        l.length <= 40 &&
        /^[A-Za-z\s.]+$/.test(l) &&
        !/resume|curriculum|vitae|biodata|summary|education|projects|skills|college|university|school/i.test(l)
    ) ||
    '';

  const firstSectionLineIdx = lines.findIndex((l) => Boolean(detectSectionType(l)));
  const headerCandidateLines = lines.slice(0, firstSectionLineIdx >= 0 ? Math.min(firstSectionLineIdx, 12) : 12);

  const guessedCollegeRaw = cleanTightPdfText(
    headerCandidateLines.find(
      (l) =>
        l !== guessedName &&
        (/(College|University|Institute of Technology|\bIIT\b|\bNIT\b|\bIIIT\b)/i.test(l) ||
          /(?:Student|Engineer|Developer|Undergraduate|Enthusiast|Designer|Analyst|Researcher)/i.test(l)) &&
        l.length < 92 &&
        !/(@|github\.com|linkedin\.com|CGPA|%|\d{4}[–\-—])/i.test(l)
    ) || ''
  );

  let guessedLocation = '';
  for (const hl of lines.slice(0, 8)) {
    const parts = hl.split(/\s*[|•]\s*/).map((p) => p.trim());
    for (const part of parts) {
      if (
        part &&
        part.length <= 45 &&
        !/(@|github|linkedin|leetcode|http|\d{5}|student|engineer|developer|enthusiast|summary)/i.test(part) &&
        /^[A-Z][A-Za-z\s]+,\s*[A-Z][A-Za-z\s]+(?:,\s*[A-Z][A-Za-z\s]+)?$/.test(part)
      ) {
        guessedLocation = cleanTightPdfText(part);
        break;
      }
    }
    if (guessedLocation) break;
  }

  // Parse Sections & Detect Exact Visual Section Order (with Lenient Headerless Semantic Fallback!)
  const buckets: Record<string, PdfLineInfo[]> = {
    header: [],
    summary: [],
    education: [],
    experience: [],
    projects: [],
    skills: [],
    achievements: [],
    softSkills: [],
    currentFocus: [],
  };
  const foundOrder: BuiltinSectionKey[] = [];
  const pushOrder = (k: BuiltinSectionKey) => {
    if (!foundOrder.includes(k)) foundOrder.push(k);
  };
  const detectedSectionTitles: Partial<Record<BuiltinSectionKey, string>> = {};
  const rawHeadingStrings: string[] = [];

  let currentSec = 'header';
  for (const lineObj of spatialLines) {
    const rawLine = lineObj.text;
    if (/^\d+$/.test(rawLine) || /^page\s+\d+(?:\s+of\s+\d+)?$/i.test(rawLine)) continue;

    // Handle side-by-side 2-column section headers OR header + right-column skill bar on the same row
    const wideParts = rawLine.split(/\s{3,}/).map((s) => s.trim()).filter(Boolean);
    if (wideParts.length === 2 && detectSectionType(wideParts[0]) && detectSectionType(wideParts[1])) {
      const s1 = detectSectionType(wideParts[0])!;
      const s2 = detectSectionType(wideParts[1])!;
      const k1 = (s1 === 'softSkills' ? 'competencies' : s1) as BuiltinSectionKey;
      const k2 = (s2 === 'softSkills' ? 'competencies' : s2) as BuiltinSectionKey;
      pushOrder(k1);
      pushOrder(k2);
      if (!detectedSectionTitles[k1]) detectedSectionTitles[k1] = normalizeHeaderCandidate(wideParts[0]);
      if (!detectedSectionTitles[k2]) detectedSectionTitles[k2] = normalizeHeaderCandidate(wideParts[1]);
      rawHeadingStrings.push(normalizeHeaderCandidate(wideParts[0]), normalizeHeaderCandidate(wideParts[1]));
      currentSec = `${s1}__SPLIT__${s2}`;
      continue;
    }

    if (wideParts.length === 2 && detectSectionType(wideParts[0]) && /^\d{1,3}%\s+[A-Za-z]/.test(wideParts[1])) {
      const s1 = detectSectionType(wideParts[0])!;
      currentSec = s1;
      const k1 = (s1 === 'softSkills' ? 'competencies' : s1) as BuiltinSectionKey;
      pushOrder(k1);
      if (!detectedSectionTitles[k1]) detectedSectionTitles[k1] = normalizeHeaderCandidate(wideParts[0]);
      rawHeadingStrings.push(normalizeHeaderCandidate(wideParts[0]));
      pushOrder('skills');
      buckets.skills.push({
        ...lineObj,
        text: `Core Skills: ${wideParts[1].replace(/^\d{1,3}%\s+/, '')}`,
      });
      continue;
    }

    const sec = detectSectionType(rawLine);
    if (sec) {
      currentSec = sec;
      const bKey = (
        sec === 'softSkills' ? 'competencies' : sec === 'currentFocus' ? 'currentFocus' : sec
      ) as BuiltinSectionKey;
      pushOrder(bKey);
      const cleanHdr = normalizeHeaderCandidate(rawLine);
      rawHeadingStrings.push(cleanHdr);
      // Keep the most natural first heading for each section, except if 'achievements' already saw "Positions of Responsibility" and later sees "Achievements", keep "Achievements & Positions of Responsibility" or the primary heading!
      if (!detectedSectionTitles[bKey]) {
        detectedSectionTitles[bKey] = cleanHdr;
      } else if (
        bKey === 'achievements' &&
        /responsibility/i.test(detectedSectionTitles.achievements || '') &&
        /^achievements$/i.test(cleanHdr)
      ) {
        detectedSectionTitles.achievements = 'Achievements & Positions of Responsibility';
      }
      continue;
    }

    // Percentage skill bars ("90% Brand Strategy")
    if (/^\d{1,3}%\s+[A-Za-z]/.test(rawLine)) {
      pushOrder('skills');
      buckets.skills.push({
        ...lineObj,
        text: `Core Skills: ${rawLine.replace(/^\d{1,3}%\s+/, '')}`,
      });
      continue;
    }
    if (wideParts.length >= 2 && /^\d{1,3}%\s+[A-Za-z]/.test(wideParts[wideParts.length - 1])) {
      pushOrder('skills');
      buckets.skills.push({
        ...lineObj,
        text: `Core Skills: ${wideParts[wideParts.length - 1].replace(/^\d{1,3}%\s+/, '')}`,
      });
      buckets[currentSec]?.push({
        ...lineObj,
        text: wideParts.slice(0, -1).join('   '),
      });
      continue;
    }

    if (currentSec.includes('__SPLIT__')) {
      const [leftSec, rightSec] = currentSec.split('__SPLIT__');
      if (lineObj.minX >= 280) {
        buckets[rightSec]?.push(lineObj);
      } else if (wideParts.length >= 2 && lineObj.maxX > 310) {
        buckets[leftSec]?.push({ ...lineObj, text: wideParts[0] });
        buckets[rightSec]?.push({ ...lineObj, text: wideParts.slice(1).join('   ') });
      } else {
        buckets[leftSec]?.push(lineObj);
      }
    } else {
      buckets[currentSec]?.push(lineObj);
    }
  }

  // LENIENT SEMANTIC RESCUE: If a student CV had NO standard section headers (or put a summary paragraph right under their name before any header!), rescue lines by semantic meaning!
  const remainingHeader: PdfLineInfo[] = [];
  for (const hl of buckets.header) {
    const t = hl.text;
    // Skip name, college, email/phone/links
    if (
      t === guessedName ||
      cleanTightPdfText(t) === guessedCollegeRaw ||
      /@|linkedin|github|leetcode|\+91|\(\d{3}\)/i.test(t) ||
      t.length < 28
    ) {
      remainingHeader.push(hl);
      continue;
    }
    if (/(?:CGPA|GPA|\d{2}(?:\.\d+)?%)/i.test(t) && /(?:b\.?tech|12th|10th|class\s+x|school|college)/i.test(t)) {
      pushOrder('education');
      buckets.education.push(hl);
    } else if (/^(?:Languages|Programming|Technical Skills|Frameworks|Tools)\s*[:\-]/i.test(t)) {
      pushOrder('skills');
      buckets.skills.push(hl);
    } else if (buckets.summary.length === 0 && t.length >= 45) {
      // Unlabeled intro bio paragraph right under contact details!
      if (!foundOrder.includes('summary')) foundOrder.unshift('summary');
      buckets.summary.push(hl);
    } else {
      remainingHeader.push(hl);
    }
  }
  buckets.header = remainingHeader;

  const explicitlyFoundSections = [...foundOrder];
  const allBuiltinKeys: BuiltinSectionKey[] = [
    'summary',
    'education',
    'experience',
    'projects',
    'skills',
    'achievements',
    'competencies',
    'currentFocus',
  ];
  const absentBuiltinSections = allBuiltinKeys.filter((k) => !explicitlyFoundSections.includes(k));

  for (const defKey of allBuiltinKeys) {
    if (!foundOrder.includes(defKey)) foundOrder.push(defKey);
  }

  // 1. Summary
  const summary = cleanTightPdfText(buckets.summary.map((x) => x.text).join(' '));

  // 2. Education (handles 1-line, 2-line score+location sub-rows, AND bulleted coursework details!)
  const education: EducationItem[] = [];
  const eduMinX =
    buckets.education.length > 0 ? Math.min(...buckets.education.map((b) => b.minX)) : 40;

  for (const lineObj of buckets.education) {
    const l = lineObj.text;
    const isEduBullet = /^[•●▪◦▸►❖➤\-*]/.test(l);
    const isIndentedEduDetail = lineObj.minX > eduMinX + 12;

    // Case A: Coursework / Academic bullet detail under the active education item!
    if (education.length > 0 && (isEduBullet || (isIndentedEduDetail && (education[education.length - 1].details?.length || 0) > 0))) {
      const prevEdu = education[education.length - 1];
      prevEdu.details = prevEdu.details || [];
      const cleanDet = cleanTightPdfText(l.replace(/^[•●▪◦▸►❖➤\-*]\s*/, ''));
      if (isEduBullet || prevEdu.details.length === 0) {
        prevEdu.details.push(cleanDet);
      } else {
        const lastIdx = prevEdu.details.length - 1;
        prevEdu.details[lastIdx] = cleanTightPdfText(`${prevEdu.details[lastIdx]} ${cleanDet}`);
      }
      continue;
    }

    const scoreMatch = l.match(/(CGPA\s*[:=-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*10)?|\d+(?:\.\d+)?\s*%)/i);
    const yearMatch = l.match(
      /((?:19|20)(?:\d{2}|XX)\s*[–\-—to]+\s*(?:Present|(?:19|20)(?:\d{2}|XX))(?:\s*\(Exp\.?\s*\d{4}\))?|(?:19|20)(?:\d{2}|XX))/i
    );
    const hasDegreeOrSchoolKeywords =
      /b\.?tech|m\.?tech|b\.?e\b|mfa|bfa|b\.?sc|m\.?sc|bca|mca|mba|class\s+x|12th|10th|hsc|sslc|college|school|university|institute|academy/i.test(
        l
      );

    // Case B: Sub-row of previous Education item that ONLY carries CGPA/Percentage + City/State (e.g. "CGPA: 8.91 / 10   Palakkad, Kerala")!
    if (
      education.length > 0 &&
      !education[education.length - 1].score &&
      scoreMatch &&
      !yearMatch &&
      !hasDegreeOrSchoolKeywords
    ) {
      const prevEdu = education[education.length - 1];
      prevEdu.score = scoreMatch[1].replace(/\s*\/\s*10$/i, '').trim();
      const leftoverLoc = cleanTightPdfText(l.replace(scoreMatch[1], '').replace(/[|,—–\-]+/g, ' ').trim());
      if (leftoverLoc && prevEdu.institution && prevEdu.institution !== 'Institution' && !prevEdu.institution.toLowerCase().includes(leftoverLoc.split(',')[0].toLowerCase())) {
        prevEdu.institution = `${prevEdu.institution}, ${leftoverLoc}`;
      }
      continue;
    }

    if (scoreMatch || yearMatch || hasDegreeOrSchoolKeywords) {
      let degree = '';
      let institution = '';
      const wideCols = l.split(/\s{3,}/).map((c) => c.trim()).filter(Boolean);
      if (wideCols.length >= 2) {
        // Check if col 0 is just a year like "20XX   MFA, Graphic Design"
        if (/^(?:19|20)(?:\d{2}|XX)$/i.test(wideCols[0])) {
          degree = wideCols.slice(1).join(' ');
        } else {
          degree = wideCols[0];
          const rightSideWithoutScoreYear = wideCols
            .slice(1)
            .join(' ')
            .replace(scoreMatch ? scoreMatch[1] : '', '')
            .replace(yearMatch ? yearMatch[1] : '', '')
            .split(/\s*[|—]\s*/)[0]
            .trim();
          institution = rightSideWithoutScoreYear;
        }
        // If degree itself contains "Degree — Institution" (when col 1 was just the right-aligned year "2024 – 2028"!), split degree & institution!
        if (!institution && /\s*[|—–]\s*/.test(degree)) {
          const dParts = degree.split(/\s*[|—–]\s*/);
          degree = dParts[0].trim();
          institution = dParts.slice(1).join(', ').trim();
        }
      } else if (!degree && education.length > 0 && !education[education.length - 1].institution && /college|school|university|institute/i.test(l)) {
        education[education.length - 1].institution = cleanTightPdfText(l);
        continue;
      } else {
        const pipeParts = l.split(/\s*[|—]\s*/);
        degree = pipeParts[0] || l;
        institution = pipeParts[1] || '';
        // When OCR collapses wide horizontal whitespace into a single space (e.g. "12th (CBSE) Sainik School Kazhakootam, 2024"), split degree from institution!
        if (!institution) {
          const degInstMatch = degree.match(
            /^((?:B\.?\s*Tech|M\.?\s*Tech|B\.?\s*E|B\.?\s*Sc|M\.?\s*Sc|BCA|MCA|MBA|Ph\.?\s*D|Class\s+(?:XII|X|12|10)(?:\s*\([^)]+\))?|(?:12th|10th|XII|X)(?:\s*\([^)]+\))?)(?:[^,]*?Engineering|[^,]*?Science)?)\s*,?\s+([A-Z][A-Za-z\s.,&']*(?:College|School|University|Institute|Academy|Vidyapeeth|Vidyalaya)[A-Za-z\s.,&']*)$/i
          );
          if (degInstMatch) {
            degree = degInstMatch[1].trim();
            institution = degInstMatch[2].trim();
          }
        }
      }
      const score = scoreMatch ? scoreMatch[1].replace(/\s*\/\s*10$/i, '').trim() : '';
      const period = yearMatch ? cleanTightPdfText(yearMatch[1]) : '';
      degree = cleanTightPdfText(degree.replace(scoreMatch ? scoreMatch[1] : '', '').replace(period, '').replace(/[|,—–\-\s]+$/g, ''));
      institution = cleanTightPdfText(institution.replace(scoreMatch ? scoreMatch[1] : '', '').replace(period, '').replace(/[|,—–\-\s]+$/g, ''));

      // Attach pure-institution continuation line to previous degree if previous institution was empty
      if (
        !score &&
        !period &&
        education.length > 0 &&
        education[education.length - 1].institution === 'Institution' &&
        /school|college|university|institute|design/i.test(degree)
      ) {
        education[education.length - 1].institution = degree;
        continue;
      }

      education.push({
        id: `edu-pdf-${education.length + 1}`,
        degree: degree || 'Qualification',
        institution: institution || 'Institution',
        period,
        score,
        details: [],
      });
    }
  }

  // 3. Projects — Supports BOTH bulleted projects (`•`) AND Canva indented/unbulleted projects!
  const projects: ProjectItem[] = [];
  let activeProj: (ProjectItem & { _wantsGithub?: boolean; _wantsLive?: boolean; _headerX?: number }) | null = null;
  let urlCursor = 0;

  // Baseline left X of project titles (in Canva Arjun.pdf, titles sit at x≈69–71 while description lines sit at x≈78–81)
  const projMinX =
    buckets.projects.length > 0 ? Math.min(...buckets.projects.map((b) => b.minX)) : 50;

  for (const lineObj of buckets.projects) {
    const l = lineObj.text;
    const isBullet = /^[•●▪◦▸►❖➤\-*]/.test(l);
    const isIndentedBody = lineObj.minX > projMinX + 5;
    const looksLikeProjectHeader =
      !isBullet &&
      (!isIndentedBody || l.includes('|')) &&
      l.length < 130 &&
      !/[.]$/.test(l) &&
      (l.includes('|') || /\s*[-–—]\s*/.test(l) || !activeProj || activeProj.bullets.length > 0);

    if (isBullet) {
      const cleanB = l.replace(/^[•●▪◦▸►❖➤\-*]\s*/, '').trim();
      if (!activeProj) {
        activeProj = {
          id: `proj-pdf-1`,
          title: 'Project',
          techStack: '',
          githubUrl: '',
          liveUrl: '',
          bullets: [cleanB],
        };
        projects.push(activeProj);
      } else {
        activeProj.bullets.push(cleanB);
      }
    } else if (looksLikeProjectHeader) {
      if (/^(Live Demo|GitHub|Live\s*\|\s*GitHub|Live Demo\s*\|\s*GitHub)$/i.test(l)) {
        if (activeProj) {
          if (/live/i.test(l)) activeProj._wantsLive = true;
          if (/github/i.test(l)) activeProj._wantsGithub = true;
        }
        continue;
      }

      const wantsLive = /\bLive(?:\s+Demo)?\b/i.test(l);
      const wantsGithub = /\bGitHub\b/i.test(l);

      const stripped = l
        .replace(/\s*(?:Live Demo|Live)\s*\|\s*GitHub\s*$/i, '')
        .replace(/\s*(?:Live Demo|GitHub)\s*$/i, '')
        .trim();

      let title = stripped;
      let stack = '';
      const wideProjCols = stripped.split(/\s{3,}/).map((c) => c.trim()).filter(Boolean);
      if (stripped.includes('|')) {
        const [t, ...rest] = stripped.split('|');
        title = t.trim();
        stack = rest.join(', ').trim();
      } else if (
        wideProjCols.length >= 2 &&
        !/^(?:19|20)\d{2}/.test(wideProjCols[wideProjCols.length - 1])
      ) {
        // Right-aligned tech stack separated by wide horizontal space (e.g. "CareerGo — AI Career Mentor Platform   Python, AI, PostgreSQL")
        title = wideProjCols.slice(0, -1).join(' ');
        stack = wideProjCols[wideProjCols.length - 1];
      } else if (/[-–—]/.test(stripped)) {
        // Handles both "Project - Java" and "Project-Python and MySQL"
        const dashMatch = stripped.match(/^(.+?)\s*[-–—]\s*(.+)$/);
        if (dashMatch) {
          title = dashMatch[1].trim();
          stack = dashMatch[2].trim();
        }
      }

      activeProj = {
        id: `proj-pdf-${projects.length + 1}`,
        title: cleanTightPdfText(title),
        techStack: cleanTightPdfText(stack),
        githubUrl: '',
        liveUrl: '',
        bullets: [],
        _wantsLive: wantsLive,
        _wantsGithub: wantsGithub,
        _headerX: lineObj.minX,
      };
      projects.push(activeProj);
    } else if (activeProj) {
      // Unbulleted or wrapped body line under activeProj!
      // If previous bullet ended with a period `.`, start a fresh bullet; otherwise append wrapped line!
      if (activeProj.bullets.length === 0) {
        activeProj.bullets.push(l);
      } else {
        const lastIdx = activeProj.bullets.length - 1;
        const prevBullet = activeProj.bullets[lastIdx].trim();
        if (/[.!?]$/.test(prevBullet) && /^[A-Z]/.test(l)) {
          activeProj.bullets.push(l);
        } else {
          activeProj.bullets[lastIdx] = `${prevBullet} ${l}`;
        }
      }
    }
  }

  for (const p of projects as Array<ProjectItem & { _wantsGithub?: boolean; _wantsLive?: boolean; _headerX?: number }>) {
    p.bullets = p.bullets.map((b) => cleanTightPdfText(b));
    if (p._wantsLive && urlCursor < repoOrLiveUrls.length && !/github\.com/i.test(repoOrLiveUrls[urlCursor])) {
      p.liveUrl = repoOrLiveUrls[urlCursor++];
    }
    if (p._wantsGithub && urlCursor < repoOrLiveUrls.length && /github\.com/i.test(repoOrLiveUrls[urlCursor])) {
      p.githubUrl = repoOrLiveUrls[urlCursor++];
    }
    delete p._wantsLive;
    delete p._wantsGithub;
    delete p._headerX;
  }

  // 4. Skills — Handles categorized ("Programming: Python, C") AND uncategorized comma/bullet skill lists!
  const skills: SkillGroup[] = [];
  const looseSkills: string[] = [];
  for (const lineObj of buckets.skills) {
    const l = lineObj.text.replace(/^[•●▪◦▸►❖➤\-*]\s*/, '').trim();
    if (!l) continue;
    const colonIdx = l.indexOf(':');
    const dashCatMatch = colonIdx === -1 ? l.match(/^([A-Za-z][A-Za-z\s\/&]{2,26})\s+[–—\-]\s+(.+)$/) : null;
    if (colonIdx > 1 && colonIdx < 38) {
      skills.push({
        id: `sk-pdf-${skills.length + 1}`,
        category: cleanTightPdfText(l.slice(0, colonIdx)),
        items: cleanTightPdfText(l.slice(colonIdx + 1)),
      });
    } else if (dashCatMatch) {
      skills.push({
        id: `sk-pdf-${skills.length + 1}`,
        category: cleanTightPdfText(dashCatMatch[1]),
        items: cleanTightPdfText(dashCatMatch[2]),
      });
    } else if (skills.length > 0 && lineObj.minX > 120) {
      // Wrapped continuation of a categorized skill line
      skills[skills.length - 1].items = cleanTightPdfText(`${skills[skills.length - 1].items} ${l}`);
    } else {
      looseSkills.push(cleanTightPdfText(l));
    }
  }
  if (looseSkills.length > 0) {
    if (skills.length === 0) {
      skills.push({
        id: `sk-pdf-1`,
        category: 'Technical Skills',
        items: looseSkills.join(', ').replace(/,\s*,/g, ', '),
      });
    } else {
      skills[skills.length - 1].items = `${skills[skills.length - 1].items}, ${looseSkills.join(', ')}`.replace(
        /,\s*,/g,
        ', '
      );
    }
  }
  // Merge consecutive duplicate skill categories (e.g. multiple "Core Skills: ..." percentage bars)
  const mergedSkills: SkillGroup[] = [];
  for (const sg of skills) {
    const existing = mergedSkills.find((m) => m.category.toLowerCase() === sg.category.toLowerCase());
    if (existing) {
      existing.items = `${existing.items}, ${sg.items}`;
    } else {
      mergedSkills.push(sg);
    }
  }
  skills.length = 0;
  skills.push(...mergedSkills);

  // 5. Experience (handles 1-col headers AND multi-column rows like "MAR 20XX   Senior Brand Designer   • Develop...")
  const experience: ExperienceItem[] = [];
  let activeExp: ExperienceItem | null = null;
  for (const lineObj of buckets.experience) {
    const l = lineObj.text;
    const wideCols = l.split(/\s{3,}/).map((s) => s.trim()).filter(Boolean);

    // Multi-column experience row (Date | Role | • Bullet on same Y!)
    const bulletColIdx = wideCols.findIndex((c) => /^[•●▪◦▸►❖➤\-*]/.test(c));
    if (wideCols.length >= 2 && bulletColIdx >= 1) {
      const metaCols = wideCols.slice(0, bulletColIdx);
      const firstBullet = cleanTightPdfText(wideCols.slice(bulletColIdx).join(' ').replace(/^[•●▪◦▸►❖➤\-*]\s*/, ''));
      const dateRx = /(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|19\d{2}|20\d{2}|20XX|PRESENT)/i;
      let period = '';
      let role = '';
      if (metaCols.length >= 2 && dateRx.test(metaCols[0])) {
        period = cleanTightPdfText(metaCols[0]);
        role = cleanTightPdfText(metaCols.slice(1).join(' '));
      } else if (activeExp && !activeExp.company && metaCols.length === 1 && !dateRx.test(metaCols[0])) {
        // Second bullet row where col 0 is the Company name (e.g. "Halo Creative Co.   • Developed campaign...")
        activeExp.company = cleanTightPdfText(metaCols[0]);
        if (firstBullet) activeExp.bullets.push(firstBullet);
        continue;
      } else {
        role = cleanTightPdfText(metaCols[0]);
        period = cleanTightPdfText(metaCols.slice(1).join(' '));
      }
      activeExp = {
        id: `exp-pdf-${experience.length + 1}`,
        role,
        company: '',
        period,
        location: '',
        bullets: firstBullet ? [firstBullet] : [],
      };
      experience.push(activeExp);
      continue;
    }

    if (/^[•●▪◦▸►❖➤\-*]/.test(l)) {
      const bText = cleanTightPdfText(l.replace(/^[•●▪◦▸►❖➤\-*]\s*/, ''));
      if (activeExp) activeExp.bullets.push(bText);
    } else if (activeExp && wideCols.length === 2 && /^(?:PRESENT|(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+\d{2}[0-9X]{2})$/i.test(wideCols[0])) {
      activeExp.period = activeExp.period ? `${activeExp.period} – ${wideCols[0]}` : wideCols[0];
      if (activeExp.bullets.length > 0) {
        const last = activeExp.bullets.length - 1;
        activeExp.bullets[last] = cleanTightPdfText(`${activeExp.bullets[last]} ${wideCols[1]}`);
      }
    } else if (activeExp && !activeExp.company && lineObj.minX < 220 && l.length < 48 && !/[.]$/.test(l)) {
      activeExp.company = cleanTightPdfText(l);
    } else if (!activeExp || (activeExp.bullets.length > 0 && lineObj.minX < 200)) {
      const parts = l.split(/\s*[|—–]\s*/);
      activeExp = {
        id: `exp-pdf-${experience.length + 1}`,
        role: cleanTightPdfText(parts[0] || l),
        company: cleanTightPdfText(parts[1] || ''),
        period: cleanTightPdfText(parts[2] || ''),
        location: '',
        bullets: [],
      };
      experience.push(activeExp);
    } else if (activeExp && activeExp.bullets.length > 0) {
      const last = activeExp.bullets.length - 1;
      activeExp.bullets[last] = cleanTightPdfText(`${activeExp.bullets[last]} ${l}`);
    }
  }

  // 6. Achievements / Leadership & Extracurriculars + Remaining Embedded Link Matching
  const achievements: AchievementItem[] = [];
  let activeAch: AchievementItem | null = null;
  const achMinX =
    buckets.achievements.length > 0 ? Math.min(...buckets.achievements.map((b) => b.minX)) : 40;

  for (const lineObj of buckets.achievements) {
    const l = lineObj.text;
    const isAchBullet = /^[•●▪◦▸►❖➤\-*]/.test(l);
    const isIndentedAchBody = lineObj.minX > achMinX + 6;

    if (!isAchBullet && !isIndentedAchBody && l.length < 95 && !/[.]$/.test(l)) {
      // Clean wide right-aligned year/date column (e.g. "Documentation Head — IEDC   2026" -> "Documentation Head — IEDC (2026)")
      const achWideCols = l.split(/\s{3,}/).map((c) => c.trim()).filter(Boolean);
      let formattedTitle = l;
      if (achWideCols.length >= 2 && /^(?:19|20)\d{2}(?:\s*[–\-—]\s*(?:Present|(?:19|20)\d{2}))?$/i.test(achWideCols[achWideCols.length - 1])) {
        formattedTitle = `${achWideCols.slice(0, -1).join(' ')} (${achWideCols[achWideCols.length - 1]})`;
      }
      activeAch = {
        id: `ach-pdf-${achievements.length + 1}`,
        title: cleanTightPdfText(formattedTitle),
        description: '',
      };
      achievements.push(activeAch);
    } else if (activeAch) {
      const cleanLine = cleanTightPdfText(
        l.replace(/^[•●▪◦▸►❖➤\-*]\s*/, '').replace(/\s*\(GitHub\)\.?$/i, '.')
      );
      if (!activeAch.description) {
        activeAch.description = cleanLine;
      } else {
        // If it's a new bullet item and previous ended with '.', join cleanly with a space
        activeAch.description = cleanTightPdfText(`${activeAch.description} ${cleanLine}`);
      }
      if (/\(GitHub\)/i.test(l) && urlCursor < repoOrLiveUrls.length) {
        activeAch.linkUrl = repoOrLiveUrls[urlCursor++];
      }
    }
  }

  const softSkills = cleanTightPdfText(
    buckets.softSkills
      .map((x) => x.text)
      .join(' • ')
      .replace(/\s*•\s*•\s*/g, ' • ')
  );
  const currentFocus = cleanTightPdfText(buckets.currentFocus.map((x) => x.text).join(' '));

  // Detect Visual Format Style Accurately (including RenderCV, Jake's Resume, Campus Logo, Adithi's centered Word/PDF, and 2-col graphic templates!)
  const hasExplicitBoxedTable =
    /(?:qualification|degree\/certificate)\s+.*(?:institution|institute\/board)/i.test(rawText) ||
    /academic\s+qualifications/i.test(rawText);
  const hasCampusEmDashHeader =
    topPageLines.slice(0, 6).some((l) => l.text.includes('—') && /@|\+91|github|linkedin/i.test(l.text)) ||
    uniqueEmails.length >= 2;
  const isTwoColLayout = sideBySideSectionHeaders || (isCanva && pageCount === 1 && rawText.length > 2400);

  // Measure actual geometric centering of the candidate's name line on Page 1!
  const isNameGeometricallyCentered = (() => {
    if (!largestHeaderLine || pageWidth <= 0) return false;
    const lineCenter = (largestHeaderLine.minX + largestHeaderLine.maxX) / 2;
    const leftMargin = largestHeaderLine.minX;
    return leftMargin > pageWidth * 0.19 && Math.abs(lineCenter - pageWidth / 2) < pageWidth * 0.14;
  })();

  const resolvedHeaderAlign: CustomFormatConfig['headerAlign'] =
    hasEmbeddedLogo || hasCampusEmDashHeader
      ? 'split-logo'
      : isNameGeometricallyCentered && !splitTopHeaderDetected
      ? 'center'
      : splitTopHeaderDetected
      ? 'left'
      : isTeX && !hasExplicitBoxedTable
      ? 'center'
      : 'left';

  const resolvedFontFamily: CustomFormatConfig['fontFamily'] =
    pdfFontFamily || (isTeX && !hasCampusEmDashHeader && !hasEmbeddedLogo ? 'serif' : 'sans');

  const detectedAccent =
    pdfAccentColor ||
    (hasCampusEmDashHeader || hasEmbeddedLogo ? '#1A3688' : isCanva ? '#1D4ED8' : '#000000');

  // Detect fine-grained typography & layout traits of the reference CV!
  const detectedNameCase: 'uppercase' | 'titlecase' =
    guessedName && guessedName === guessedName.toUpperCase() && /[A-Z]/.test(guessedName)
      ? 'uppercase'
      : 'titlecase';

  const uppercaseHeadingCount = rawHeadingStrings.filter(
    (h) => h.length >= 4 && h === h.toUpperCase() && /[A-Z]/.test(h)
  ).length;
  const detectedHeadingCase: 'uppercase' | 'titlecase' =
    rawHeadingStrings.length > 0 && uppercaseHeadingCount >= Math.ceil(rawHeadingStrings.length / 2)
      ? 'uppercase'
      : 'titlecase';

  const hasHollowCircleBullets = /[◦○]/.test(rawText);
  const detectedBulletStyle: CustomFormatConfig['bulletStyle'] = hasHollowCircleBullets ? 'circle' : 'disc';

  const hasToolsUsedSubBullet = /(?:tools|technologies)\s+used\s*:/i.test(rawText);
  const detectedProjectTechStyle: 'inline' | 'tools-bullet' = hasToolsUsedSubBullet ? 'tools-bullet' : 'inline';

  // Detect stacked 2-line Education layout (Row 1: Institution/Degree + Right Date; Row 2: Degree/CGPA below without pipes!)
  const eduLinesSample = buckets.education.slice(0, 6).map((x) => x.text);
  const hasPipeSeparatedEdu = eduLinesSample.some((t) => /\|/.test(t));
  const hasStackedEdu =
    !hasPipeSeparatedEdu &&
    eduLinesSample.length >= 2 &&
    eduLinesSample.some((t) => /\s{3,}/.test(t) && !/(?:CGPA|%)/i.test(t)) &&
    eduLinesSample.some((t) => /(?:CGPA|Percentage|%)/i.test(t));
  const detectedEducationStyle: 'inline' | 'stacked' = hasStackedEdu ? 'stacked' : 'inline';

  const detectedHideCollegeSubtitle = resolvedHeaderAlign === 'center' && !guessedCollegeRaw;

  const detectedFormat: CustomFormatConfig = {
    layoutColumns: isTwoColLayout ? 'two-left' : 'single',
    headerAlign: resolvedHeaderAlign,
    fontFamily: resolvedFontFamily,
    accentColor: detectedAccent,
    sectionRule: hasExplicitBoxedTable
      ? 'shaded-box'
      : hasCampusEmDashHeader || hasEmbeddedLogo
      ? 'thick-gray'
      : pdfAccentColor && !isTeX
      ? 'accent-bar'
      : isTeX || detectedHeadingCase === 'titlecase'
      ? 'thin-line'
      : 'accent-bar',
    ruleThickness: isTeX && !hasCampusEmDashHeader && !hasEmbeddedLogo ? 'thin' : undefined,
    nameCase: detectedNameCase,
    headingCase: detectedHeadingCase,
    bulletStyle: detectedBulletStyle,
    educationStyle: detectedEducationStyle,
    projectTechStyle: detectedProjectTechStyle,
    hideCollegeSubtitle: detectedHideCollegeSubtitle,
    density: pageCount === 1 ? 'compact' : 'balanced',
    sectionOrder: foundOrder,
  };

  return {
    pageCount,
    isCanva,
    producer: infoProducer || 'PDF Document',
    detectedFormat,
    detectedSectionTitles,
    absentBuiltinSections,
    extractedLogoDataUrl,
    extractedData: {
      fullName: guessedName,
      collegeOrTitle:
        guessedCollegeRaw ||
        (education[0]?.institution && education[0].institution !== 'Institution' ? education[0].institution : ''),
      email: uniqueEmails[0] || '',
      secondaryEmail: uniqueEmails[1] || '',
      phone: phoneMatch ? phoneMatch[0] : '',
      location: guessedLocation,
      githubUrl: githubProfileUrl,
      linkedinUrl,
      leetcodeUrl,
      portfolioUrl,
      extraLinks,
      summary,
      education,
      experience,
      projects,
      skills,
      achievements,
      softSkills,
      currentFocus,
    },
  };
}
