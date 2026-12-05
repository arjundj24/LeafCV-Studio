import { NextRequest, NextResponse } from 'next/server';
import { GitHubImportedRepo } from '@/types/cv';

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
    const known = ['FastAPI', 'Node.js', 'Express', 'MongoDB', 'React', 'Next.js', 'Python', 'MySQL', 'PostgreSQL', 'Groq', 'Vercel'];
    for (const k of known) {
      if (desc.toLowerCase().includes(k.toLowerCase())) items.add(k);
    }
  }
  return Array.from(items).slice(0, 5).join(', ') || 'Software Engineering';
}

function buildSuggestedBullets(name: string, desc: string, stack: string, homepage: string): string[] {
  const bullets: string[] = [];
  if (desc && desc.trim().length > 15) {
    const cleanDesc = desc.trim().replace(/\.$/, '');
    const startsWithVerb = /^(built|engineered|developed|created|designed|architected)/i.test(cleanDesc);
    bullets.push(
      startsWithVerb
        ? `${cleanDesc.charAt(0).toUpperCase() + cleanDesc.slice(1)}.`
        : `Engineered ${cleanDesc.charAt(0).toLowerCase() + cleanDesc.slice(1)} using ${stack}.`
    );
  } else {
    bullets.push(`Developed and structured ${prettifyRepoName(name)} leveraging ${stack} with modular, maintainable architecture.`);
  }

  if (homepage) {
    bullets.push(
      `Deployed live production build (${homepage.replace(/^https?:\/\//, '')}) with responsive UI workflows and automated build configuration.`
    );
  } else {
    bullets.push(
      `Implemented clean source organization, version-controlled documentation, and extensible module boundaries across ${stack}.`
    );
  }
  return bullets;
}

export async function GET(req: NextRequest) {
  const username = req.nextUrl.searchParams.get('username')?.trim().replace(/^@/, '');
  if (!username) {
    return NextResponse.json({ error: 'GitHub username is required.' }, { status: 400 });
  }

  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'LeafCV-Resume-Studio',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    }

    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers, next: { revalidate: 60 } }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=30&sort=updated`, {
        headers,
        next: { revalidate: 60 },
      }),
    ]);

    if (!userRes.ok) {
      return NextResponse.json(
        { error: userRes.status === 404 ? `GitHub user "${username}" not found.` : 'GitHub API rate limit or error.' },
        { status: userRes.status }
      );
    }

    const user = await userRes.json();
    const rawRepos = reposRes.ok ? await reposRes.json() : [];

    // Profile audit insights (just like we audited @arjundj24!)
    const profileWarnings: string[] = [];
    if (!user.name) profileWarnings.push('Your GitHub Display Name is blank — add your full name in GitHub Settings.');
    if (!user.bio) profileWarnings.push('Your GitHub Bio is empty — add your degree, graduation year, and core tech stack.');
    if (!user.location) profileWarnings.push('Your GitHub Location is blank.');

    const hasProfileReadme = Array.isArray(rawRepos) && rawRepos.some((r: { name: string }) => r.name.toLowerCase() === username.toLowerCase());
    if (!hasProfileReadme) {
      profileWarnings.push(`Missing special profile repository (${username}/${username}) — create one for a top portfolio banner!`);
    }

    const repos: GitHubImportedRepo[] = (Array.isArray(rawRepos) ? rawRepos : [])
      .filter((r: { fork: boolean; name: string }) => !r.fork && r.name.toLowerCase() !== username.toLowerCase())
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
          const desc = r.description || '';
          const topics = r.topics || [];
          const stack = buildSmartStack(r.language, topics, desc);
          return {
            name: r.name,
            description: desc,
            htmlUrl: r.html_url,
            homepage: r.homepage || '',
            language: r.language || 'Code',
            topics,
            stars: r.stargazers_count || 0,
            updatedAt: r.pushed_at,
            suggestedTitle: prettifyRepoName(r.name),
            suggestedStack: stack,
            suggestedBullets: buildSuggestedBullets(r.name, desc, stack, r.homepage || ''),
          };
        }
      );

    const reposWithoutDesc = repos.filter((r) => !r.description.trim()).length;
    if (reposWithoutDesc > 0) {
      profileWarnings.push(`${reposWithoutDesc} public repo(s) have no "About" description — recruiters skim descriptions before clicking.`);
    }

    return NextResponse.json({
      profile: {
        login: user.login,
        name: user.name || user.login,
        bio: user.bio || '',
        location: user.location || '',
        blog: user.blog || '',
        avatarUrl: user.avatar_url,
        htmlUrl: user.html_url,
        publicRepos: user.public_repos,
        followers: user.followers,
      },
      profileWarnings,
      repos,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch GitHub profile.' },
      { status: 500 }
    );
  }
}
