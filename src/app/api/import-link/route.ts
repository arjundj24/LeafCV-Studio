import { NextRequest, NextResponse } from 'next/server';
import { GitHubImportedRepo, UniversalImportResult } from '@/types/cv';

export const runtime = 'nodejs';

function normalizeUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  if (t.startsWith('http://') || t.startsWith('https://')) return t;
  // Support shorthand like github.com/arjundj24 or @arjundj24
  if (t.includes('.')) return `https://${t}`;
  return `https://github.com/${t.replace(/^@/, '')}`;
}

function prettifyRepoName(name: string): string {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\bgithub\b/gi, '')
    .replace(/\bv\d+\b/gi, '')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildSmartStack(language: string | null, topics: string[], desc: string): string {
  const items = new Set<string>();
  if (language) items.add(language);
  const topicMap: Record<string, string> = {
    fastapi: 'FastAPI',
    nodejs: 'Node.js',
    expressjs: 'Express.js',
    mongodb: 'MongoDB',
    jwt: 'JWT Auth',
    'jwt-authentication': 'JWT Auth',
    react: 'React',
    nextjs: 'Next.js',
    typescript: 'TypeScript',
    tailwindcss: 'Tailwind CSS',
    llm: 'LLMs',
    'ai-agent': 'AI Agents',
    groq: 'Groq API',
    ocr: 'RapidOCR',
    onnxruntime: 'ONNX',
    pwa: 'PWA',
    vercel: 'Vercel',
    sqlite: 'SQLite',
    rbac: 'RBAC',
  };
  for (const t of topics) {
    if (topicMap[t.toLowerCase()]) items.add(topicMap[t.toLowerCase()]);
  }
  if (items.size < 2 && desc) {
    for (const k of ['FastAPI', 'Node.js', 'Express', 'MongoDB', 'React', 'Next.js', 'Python', 'MySQL', 'Groq', 'Vercel']) {
      if (desc.toLowerCase().includes(k.toLowerCase())) items.add(k);
    }
  }
  return Array.from(items).slice(0, 5).join(', ') || 'Software Engineering';
}

function buildSuggestedBullets(name: string, desc: string, stack: string, homepage: string): string[] {
  const bullets: string[] = [];
  if (desc && desc.trim().length > 15) {
    let cleanDesc = desc.trim().replace(/\.+$/, '');
    // Normalize ALL-CAPS shouting descriptions ("ALL THE THINGS...") to clean sentence case
    if (cleanDesc.length > 12 && cleanDesc === cleanDesc.toUpperCase()) {
      cleanDesc = cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1).toLowerCase();
    }
    const startsWithVerb = /^(built|engineered|developed|created|designed|architected)/i.test(cleanDesc);
    // Keep mixed-case proper nouns ("MediCore AI:", "FastAPI") intact rather than lowercasing their first letter!
    const firstToken = cleanDesc.split(/[\s:]/)[0] || '';
    const isProperNounLead = /[A-Z]/.test(firstToken.slice(1)) || cleanDesc.includes(':');
    const loweredBody = isProperNounLead
      ? cleanDesc.replace(/:\s*/, ' — ')
      : cleanDesc.charAt(0).toLowerCase() + cleanDesc.slice(1);

    bullets.push(
      startsWithVerb
        ? `${cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1)}.`
        : `Engineered ${loweredBody}${loweredBody.toLowerCase().includes(stack.split(',')[0].toLowerCase()) ? '.' : ` using ${stack}.`}`
    );
  } else {
    bullets.push(`Developed and structured ${prettifyRepoName(name)} leveraging ${stack} with modular architecture.`);
  }

  if (homepage) {
    bullets.push(
      `Deployed live production build (${homepage.replace(/^https?:\/\//, '')}) with responsive UI workflows.`
    );
  } else {
    bullets.push(`Implemented clean source organization, documentation, and extensible module boundaries across ${stack}.`);
  }
  return bullets;
}

// --- 1. GITHUB IMPORTER ---
async function importGitHub(urlObj: URL): Promise<UniversalImportResult> {
  const username = urlObj.pathname.split('/').filter(Boolean)[0] || '';
  if (!username) throw new Error('Could not detect GitHub username in URL.');

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'LeafCV-Universal-Importer',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }
  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers, cache: 'no-store' }),
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=30&sort=updated`, {
      headers,
      cache: 'no-store',
    }),
  ]);

  if (!userRes.ok) {
    throw new Error(userRes.status === 404 ? `GitHub user "@${username}" not found.` : 'GitHub API error or rate limit.');
  }

  const user = await userRes.json();
  const rawRepos = reposRes.ok ? await reposRes.json() : [];

  const advice: string[] = [];
  if (!user.name) advice.push('GitHub Display Name is blank — add your full name in GitHub profile settings.');
  if (!user.bio) advice.push('GitHub Bio is empty — add your degree, graduation year, and core tech stack.');
  const hasReadme =
    Array.isArray(rawRepos) && rawRepos.some((r: { name: string }) => r.name.toLowerCase() === username.toLowerCase());
  if (!hasReadme) advice.push(`Create a public "${username}/${username}" repository to display a top portfolio banner.`);

  const langs = new Set<string>();
  const filteredRepos = (Array.isArray(rawRepos) ? rawRepos : []).filter(
    (r: { fork: boolean; name: string }) => !r.fork && r.name.toLowerCase() !== username.toLowerCase()
  );

  // Inspect package.json / requirements.txt in top 8 repos concurrently so we capture true frameworks (Next.js, React, Drizzle ORM, OpenAI, PostgreSQL, Tailwind CSS, FastAPI, Django) even when GitHub repo topics are empty!
  const repoManifestStacks = new Map<string, string[]>();
  await Promise.all(
    filteredRepos.slice(0, 8).map(async (r: { name: string; default_branch?: string }) => {
      const branch = r.default_branch || 'main';
      const detected: string[] = [];
      try {
        const pkgRes = await fetch(
          `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(r.name)}/${encodeURIComponent(branch)}/package.json`,
          { cache: 'no-store' }
        );
        if (pkgRes.ok) {
          const pkg = await pkgRes.json();
          const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
          if (deps.next) detected.push('Next.js');
          else if (deps.react) detected.push('React');
          if (deps.typescript) detected.push('TypeScript');
          if (deps.tailwindcss || deps['@tailwindcss/postcss'] || deps['@tailwindcss/vite'])
            detected.push('Tailwind CSS');
          if (deps.express) detected.push('Express.js');
          if (deps['drizzle-orm']) detected.push('Drizzle ORM');
          else if (deps.prisma || deps['@prisma/client']) detected.push('Prisma');
          if (deps.pg || deps.postgres) detected.push('PostgreSQL');
          if (deps.mongoose || deps.mongodb) detected.push('MongoDB');
          if (deps.mysql || deps.mysql2) detected.push('MySQL');
          if (deps.openai) detected.push('OpenAI SDK');
          if (deps['groq-sdk']) detected.push('Groq API');
          if (deps.vite) detected.push('Vite');
        } else {
          const reqRes = await fetch(
            `https://raw.githubusercontent.com/${encodeURIComponent(username)}/${encodeURIComponent(r.name)}/${encodeURIComponent(branch)}/requirements.txt`,
            { cache: 'no-store' }
          );
          if (reqRes.ok) {
            const reqTxt = (await reqRes.text()).toLowerCase();
            if (reqTxt.includes('fastapi')) detected.push('FastAPI');
            if (reqTxt.includes('django')) detected.push('Django');
            if (reqTxt.includes('flask')) detected.push('Flask');
            if (reqTxt.includes('scikit-learn') || reqTxt.includes('sklearn')) detected.push('Scikit-Learn');
            if (reqTxt.includes('torch')) detected.push('PyTorch');
            if (reqTxt.includes('pandas')) detected.push('Pandas');
            if (reqTxt.includes('psycopg')) detected.push('PostgreSQL');
          }
        }
      } catch {
        // ignore manifest fetch timeouts
      }
      if (detected.length > 0) {
        repoManifestStacks.set(r.name, detected);
        for (const d of detected) langs.add(d);
      }
    })
  );

  const repos: GitHubImportedRepo[] = filteredRepos
    .map(
      (r: {
        name: string;
        description: string | null;
        html_url: string;
        homepage: string | null;
        language: string | null;
        topics?: string[];
        stargazers_count: number;
        pushed_at: string;
      }) => {
        if (r.language) langs.add(r.language);
        const desc = r.description || '';
        const manifestExtras = repoManifestStacks.get(r.name) || [];
        const baseStack = buildSmartStack(r.language, r.topics || [], desc);
        const mergedStackSet = new Set<string>([
          ...manifestExtras,
          ...baseStack.split(',').map((s) => s.trim()).filter(Boolean),
        ]);
        const stack = Array.from(mergedStackSet).slice(0, 6).join(', ') || 'Software Engineering';

        // If description starts with a crisp "ProductTitle: Subtitle", use that title instead of raw repo slug!
        const colonTitleMatch = desc.match(/^([A-Za-z0-9][A-Za-z0-9\s\-]{1,22}):\s+(.{8,110})$/);
        const suggestedTitle = colonTitleMatch
          ? `${colonTitleMatch[1].trim()} – ${colonTitleMatch[2]
              .trim()
              .replace(/\s+Using\s+.+$/i, '')
              .replace(/\.$/, '')}`
          : /^portfolio$/i.test(r.name)
          ? 'Interactive Developer Portfolio'
          : prettifyRepoName(r.name);

        const customBullets =
          /^portfolio$/i.test(r.name)
            ? [
                `Designed and deployed a responsive interactive developer portfolio showcasing engineering projects, technical skill benchmarks, and campus leadership timeline using ${stack}.`,
                ...(r.homepage
                  ? [`Deployed live production build (${r.homepage.replace(/^https?:\/\//, '')}) with interactive UI animations and mobile-first layout.`]
                  : []),
              ]
            : buildSuggestedBullets(r.name, desc, stack, r.homepage || '');

        return {
          name: r.name,
          description: desc,
          htmlUrl: r.html_url,
          homepage: r.homepage || '',
          language: r.language || 'Code',
          topics: r.topics || [],
          stars: r.stargazers_count || 0,
          updatedAt: r.pushed_at,
          suggestedTitle,
          suggestedStack: stack,
          suggestedBullets: customBullets,
        };
      }
    )
    .sort((a, b) => {
      const scoreRepo = (r: GitHubImportedRepo) => {
        let s = r.stars * 5;
        if (r.homepage) s += 20;
        if (r.topics.length >= 3) s += 15;
        if (/ai|llm|agent|ocr|fastapi|fullstack|rbac|ktu|machine learning|pharmacy|career/i.test(r.topics.join(' ') + ' ' + r.description)) s += 18;
        if (/first-project|portfolio|hello-world|demo/i.test(r.name)) s -= 40;
        return s;
      };
      return scoreRepo(b) - scoreRepo(a);
    });

  // Auto-detect personal portfolio URL from user.blog OR a deployed "portfolio" repository homepage!
  const portfolioRepo = repos.find((r) => /portfolio/i.test(r.name) && r.homepage && r.homepage.trim());
  const detectedPortfolioUrl =
    (user.blog && String(user.blog).trim()) || portfolioRepo?.homepage?.trim() || undefined;

  return {
    platform: 'github',
    platformLabel: 'GitHub',
    profileUrl: user.html_url || `https://github.com/${username}`,
    displayName: user.name || undefined,
    headlineOrBio: user.bio || undefined,
    location: user.location || undefined,
    portfolioUrl: detectedPortfolioUrl,
    shouldLinkOnCv: true,
    recruiterAdvice: advice,
    statsSummary: `${repos.length} original public repositories • Languages: ${Array.from(langs).join(', ') || 'Various'}`,
    suggestedAchievements: [],
    suggestedSkills: Array.from(langs),
    repos,
  };
}

// --- 2. LEETCODE IMPORTER ---
async function importLeetCode(urlObj: URL): Promise<UniversalImportResult> {
  const parts = urlObj.pathname.split('/').filter(Boolean);
  const username = parts[0] === 'u' ? parts[1] : parts[0];
  if (!username) throw new Error('Could not detect LeetCode username in URL.');

  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
    body: JSON.stringify({
      query: `query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          username
          profile { realName ranking }
          submitStats: submitStatsGlobal {
            acSubmissionNum { difficulty count }
          }
        }
      }`,
      variables: { username },
    }),
    cache: 'no-store',
  });

  const json = await res.json();
  const matched = json?.data?.matchedUser;
  if (!matched) throw new Error(`LeetCode profile "${username}" not found.`);

  const stats: Array<{ difficulty: string; count: number }> = matched?.submitStats?.acSubmissionNum || [];
  const total = stats.find((s) => s.difficulty === 'All')?.count || 0;
  const easy = stats.find((s) => s.difficulty === 'Easy')?.count || 0;
  const medium = stats.find((s) => s.difficulty === 'Medium')?.count || 0;
  const hard = stats.find((s) => s.difficulty === 'Hard')?.count || 0;

  const advice: string[] = [];
  const shouldLink = total >= 50;

  if (!shouldLink) {
    advice.push(
      `Only ${total} problems solved so far (${easy} Easy, ${medium} Medium, ${hard} Hard). Recruiter Tip: Keep LeetCode hidden on your CV until you cross 75–100+ solved problems so interviewers don't judge early stats!`
    );
  } else {
    advice.push(`Strong DSA activity (${total} solved)! Adding this clickable link & achievement strengthens SDE applications.`);
  }

  if (/nothing|noob|lazy|idk|random/i.test(username)) {
    advice.push(`Consider changing your LeetCode handle ("${username}") to match your real name for a professional look.`);
  }

  const profileUrl = `https://leetcode.com/u/${username}/`;
  const suggestedAchievements =
    total >= 30
      ? [
          {
            title: `Algorithmic Problem Solving – LeetCode (${total}+ Solved)`,
            description: `Solved ${total}+ Data Structures and Algorithms problems (${medium} Medium, ${hard} Hard) covering arrays, hashing, trees, graphs, and dynamic programming.`,
            linkUrl: profileUrl,
          },
        ]
      : [];

  return {
    platform: 'leetcode',
    platformLabel: 'LeetCode',
    profileUrl,
    displayName: matched?.profile?.realName && matched.profile.realName !== username ? matched.profile.realName : undefined,
    shouldLinkOnCv: shouldLink,
    recruiterAdvice: advice,
    statsSummary: `${total} Total Solved (${easy} Easy • ${medium} Medium • ${hard} Hard)`,
    suggestedAchievements,
    suggestedSkills: total > 0 ? ['Data Structures & Algorithms'] : [],
  };
}

// --- 3. HACKERRANK IMPORTER ---
async function importHackerRank(urlObj: URL): Promise<UniversalImportResult> {
  const parts = urlObj.pathname.split('/').filter(Boolean);
  const username = parts[0] === 'profile' ? parts[1] : parts[0];
  if (!username) throw new Error('Could not detect HackerRank username in URL.');

  const ua = { 'User-Agent': 'Mozilla/5.0' };
  const [profRes, badgesRes] = await Promise.all([
    fetch(`https://www.hackerrank.com/rest/contests/master/hackers/${encodeURIComponent(username)}/profile`, {
      headers: ua,
      cache: 'no-store',
    }),
    fetch(`https://www.hackerrank.com/rest/hackers/${encodeURIComponent(username)}/badges`, {
      headers: ua,
      cache: 'no-store',
    }),
  ]);

  if (!profRes.ok) throw new Error(`HackerRank user "${username}" not found.`);
  const profJson = await profRes.json();
  const badgesJson = badgesRes.ok ? await badgesRes.json() : { models: [] };

  const model = profJson?.model || {};
  const badges: Array<{ badge_name: string; stars: number; solved: number }> = badgesJson?.models || [];
  const activeBadges = badges.filter((b) => (b.stars || 0) > 0);

  const advice: string[] = [];
  const hasStrongBadge = activeBadges.some((b) => b.stars >= 4);
  if (!hasStrongBadge) {
    advice.push(
      `Current badges: ${activeBadges.map((b) => `${b.badge_name} (${b.stars}★)`).join(', ') || 'None'}. Recruiter Tip: Earn 4★–5★ badges or take HackerRank's free 1-hour Python/SQL Skill Certification Tests before putting HackerRank on your CV header.`
    );
  }

  const profileUrl = `https://www.hackerrank.com/profile/${username}`;
  const suggestedAchievements = hasStrongBadge
    ? [
        {
          title: `HackerRank Programming Badges (${activeBadges.map((b) => `${b.stars}★ ${b.badge_name}`).join(', ')})`,
          description: `Earned verified star badges across competitive programming and language proficiency tracks on HackerRank.`,
          linkUrl: profileUrl,
        },
      ]
    : [];

  return {
    platform: 'hackerrank',
    platformLabel: 'HackerRank',
    profileUrl,
    displayName: model.name || undefined,
    headlineOrBio: model.short_bio || undefined,
    location: model.country || undefined,
    shouldLinkOnCv: hasStrongBadge,
    recruiterAdvice: advice,
    statsSummary:
      activeBadges.length > 0
        ? activeBadges.map((b) => `${b.badge_name}: ${b.stars}★ (${b.solved} solved)`).join(' • ')
        : '0 active star badges yet',
    suggestedAchievements,
    suggestedSkills: activeBadges.map((b) => b.badge_name),
  };
}

// --- 4. CODEFORCES IMPORTER ---
async function importCodeforces(urlObj: URL): Promise<UniversalImportResult> {
  const parts = urlObj.pathname.split('/').filter(Boolean);
  const handle = parts[0] === 'profile' ? parts[1] : parts[0];
  if (!handle) throw new Error('Could not detect Codeforces handle in URL.');

  const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`, { cache: 'no-store' });
  const json = await res.json();
  if (json.status !== 'OK' || !json.result?.[0]) throw new Error(`Codeforces handle "${handle}" not found.`);

  const u = json.result[0];
  const rating: number = u.rating || 0;
  const maxRating: number = u.maxRating || 0;
  const rank: string = u.rank || 'Unrated';

  const profileUrl = `https://codeforces.com/profile/${handle}`;
  const shouldLink = maxRating >= 1100;

  const advice: string[] = [];
  if (!shouldLink) {
    advice.push(
      maxRating === 0
        ? 'Account is currently Unrated — participate in 3–5 Div. 2/3 contests before showcasing on your CV.'
        : `Current max rating is ${maxRating}. Reach Pupil (1200+) or Specialist (1400+) to make it stand out to recruiters!`
    );
  }

  return {
    platform: 'codeforces',
    platformLabel: 'Codeforces',
    profileUrl,
    displayName: [u.firstName, u.lastName].filter(Boolean).join(' ') || undefined,
    shouldLinkOnCv: shouldLink,
    recruiterAdvice: advice,
    statsSummary: rating ? `Rank: ${rank.toUpperCase()} • Rating: ${rating} (Max: ${maxRating})` : 'Unrated profile',
    suggestedAchievements:
      maxRating >= 1200
        ? [
            {
              title: `Competitive Programming – Codeforces ${rank} (Max Rating: ${maxRating})`,
              description: `Achieved a peak rating of ${maxRating} (${rank}) in global timed algorithmic contests on Codeforces.`,
              linkUrl: profileUrl,
            },
          ]
        : [],
    suggestedSkills: ['Competitive Programming', 'Algorithms'],
  };
}

// --- 5. LINKEDIN & PORTFOLIO / GENERIC WEB LINK IMPORTER ---
async function importLinkedInOrWeb(urlObj: URL, rawTextPaste: string): Promise<UniversalImportResult> {
  const host = urlObj.hostname.toLowerCase();
  const isLinkedIn = host.includes('linkedin.com');

  if (isLinkedIn) {
    // Clean LinkedIn URL slug to extract probable name if needed
    const parts = urlObj.pathname.split('/').filter(Boolean);
    const slug = parts[0] === 'in' ? parts[1] || '' : parts[0] || '';
    const cleanSlugName = slug
      .replace(/-[0-9a-f]{6,}$/i, '')
      .replace(/-\d+$/, '')
      .replace(/-/g, ' ')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const advice: string[] = [
      'LinkedIn blocks public bots from reading private profile sections — we added your verified LinkedIn URL directly to your CV header!',
    ];

    let parsedBio = '';
    if (rawTextPaste.trim()) {
      parsedBio = rawTextPaste.trim().split(/\r?\n/).slice(0, 3).join(' ');
      advice.push('Extracted summary details from your pasted LinkedIn About/Experience text!');
    } else {
      advice.push('Tip: Want to import your LinkedIn About or Experience text too? Paste your LinkedIn text in the optional box below!');
    }

    return {
      platform: 'linkedin',
      platformLabel: 'LinkedIn',
      profileUrl: `https://www.linkedin.com/in/${slug}/`,
      displayName: cleanSlugName || undefined,
      headlineOrBio: parsedBio || undefined,
      shouldLinkOnCv: true,
      recruiterAdvice: advice,
      statsSummary: `Verified LinkedIn Profile (/in/${slug})`,
      suggestedAchievements: [],
      suggestedSkills: [],
    };
  }

  // Generic Portfolio / Personal Website / Medium / Kaggle / Devpost
  let pageTitle = '';
  let pageDesc = '';
  try {
    const res = await fetch(urlObj.toString(), {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LeafCVBot/1.0)' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const html = await res.text();
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const descMatch =
        html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
      if (titleMatch) pageTitle = titleMatch[1].trim();
      if (descMatch) pageDesc = descMatch[1].trim();
    }
  } catch {
    // Still allow adding the link cleanly even if site blocks fetch
  }

  const labelGuess = host.includes('kaggle.com')
    ? 'Kaggle'
    : host.includes('medium.com')
    ? 'Medium'
    : host.includes('devpost.com')
    ? 'Devpost'
    : 'Portfolio';

  return {
    platform: 'website',
    platformLabel: labelGuess,
    profileUrl: urlObj.toString(),
    headlineOrBio: pageDesc || undefined,
    shouldLinkOnCv: true,
    recruiterAdvice: [
      pageTitle
        ? `Fetched live page "${pageTitle}" — ready to add as a clickable ${labelGuess} link in your CV header!`
        : `Ready to attach ${urlObj.hostname} to your CV header!`,
    ],
    statsSummary: pageTitle || urlObj.hostname,
    suggestedAchievements: [],
    suggestedSkills: [],
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl: string = body.url || '';
    const pastedText: string = body.pastedText || '';

    const normalized = normalizeUrl(rawUrl);
    if (!normalized) {
      return NextResponse.json({ error: 'Please paste any profile link (GitHub, LinkedIn, LeetCode, HackerRank, Portfolio, etc.).' }, { status: 400 });
    }

    let urlObj: URL;
    try {
      urlObj = new URL(normalized);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format. Example: https://github.com/arjundj24' }, { status: 400 });
    }

    const host = urlObj.hostname.toLowerCase();
    let result: UniversalImportResult;

    if (host.includes('github.com')) {
      result = await importGitHub(urlObj);
    } else if (host.includes('leetcode.com')) {
      result = await importLeetCode(urlObj);
    } else if (host.includes('hackerrank.com')) {
      result = await importHackerRank(urlObj);
    } else if (host.includes('codeforces.com')) {
      result = await importCodeforces(urlObj);
    } else {
      result = await importLinkedInOrWeb(urlObj, pastedText);
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not import from that link.' },
      { status: 500 }
    );
  }
}
