import { CustomFormatConfig, CVData } from '@/types/cv';

export const DEFAULT_CUSTOM_FORMAT: CustomFormatConfig = {
  layoutColumns: 'single',
  headerAlign: 'split-logo',
  fontFamily: 'sans',
  accentColor: '#1A3688',
  sectionRule: 'thick-gray',
  ruleThickness: 'medium',
  headerDivider: false,
  fontSizeScale: 'normal',
  lineSpacing: 'normal',
  pageMargins: 'standard',
  bulletStyle: 'disc',
  density: 'balanced',
  sectionOrder: [
    'summary',
    'education',
    'experience',
    'projects',
    'skills',
    'achievements',
    'competencies',
    'currentFocus',
  ],
};

export const SAMPLE_ARJUN_CV: CVData = {
  template: 'campus-emblem',
  customFormat: DEFAULT_CUSTOM_FORMAT,
  basics: {
    fullName: 'ARJUN DEV J',
    collegeOrTitle: 'NSS College of Engineering, Palakkad',
    email: 'arjun.dev@example.com',
    secondaryEmail: 'student@college.ac.in',
    phone: '+91 98765 43210',
    location: 'Kerala, India',
    githubUrl: 'https://github.com/arjundj24',
    linkedinUrl: 'https://www.linkedin.com/in/arjun-dev-j-352b12348/',
    leetcodeUrl: '',
    portfolioUrl: '',
    showLogo: true,
    logoDataUrl: '/nssce_logo.png',
    summary:
      'Computer Science and Engineering undergraduate (CGPA: 9.21/10) with strong foundations in full-stack development, AI-powered applications, and core systems programming. Experienced in building and deploying real-world software using Python, FastAPI, Node.js, C, and LLM integrations. Actively seeking Software Engineering and AI/ML internship opportunities to engineer scalable, high-impact technical solutions.',
  },
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'NSS College of Engineering',
      period: '2024–Present (Exp. 2028)',
      score: 'CGPA: 9.21',
    },
    {
      id: 'edu-2',
      degree: 'Class XII (CBSE)',
      institution: 'Sainik School Kazhakootam',
      period: '2024',
      score: '91.8%',
    },
    {
      id: 'edu-3',
      degree: 'Class X (CBSE)',
      institution: 'Sainik School Kazhakootam',
      period: '2022',
      score: '89.4%',
    },
  ],
  experience: [],
  projects: [
    {
      id: 'proj-1',
      title: 'StudyMate – Multimodal AI Document Assistant',
      techStack: 'Python, FastAPI, RapidOCR, PyMuPDF, LLMs',
      githubUrl: 'https://github.com/arjundj24/studymate-github',
      liveUrl: '',
      bullets: [
        'Engineered an installable PWA and FastAPI backend capable of parsing PDFs, Office files, and scanned notes via RapidOCR (ONNX Runtime) for interactive region-based Q&A and contextual explanations.',
        'Architected a fault-tolerant multi-provider LLM router supporting local Ollama models and cloud APIs (Gemini, Groq, OpenAI) with automatic offline citation and key-term extraction fallback.',
      ],
    },
    {
      id: 'proj-2',
      title: 'Orbit – Agentic AI Career & Learning Mentor',
      techStack: 'JavaScript, Node.js, Groq API, Vercel Serverless',
      githubUrl: 'https://github.com/arjundj24/orbit',
      liveUrl: 'https://orbit-olive-eight.vercel.app',
      bullets: [
        'Built an AI career mentor web app that analyzes student skill confidence against target roles to generate personalized weekly learning roadmaps, milestones, assignments, and rubric-based evaluations.',
        'Implemented tool-calling workflows via Groq-powered serverless endpoints (/api/chat) with transparent agent tool-trace inspection and local planner fallback.',
      ],
    },
    {
      id: 'proj-3',
      title: 'Online Food Delivery System Simulation',
      techStack: 'C, POSIX Threads, Semaphores, OS Concepts',
      githubUrl: '',
      liveUrl: '',
      bullets: [
        'Simulated concurrent order processing and dispatch operations in C using Multi-Level Feedback Queue (MLFQ) CPU scheduling, Producer–Consumer synchronization with semaphores, and deadlock prevention.',
        'Improved throughput and memory efficiency via priority-based thread-safe buffer management and Least Recently Used (LRU) caching strategies.',
      ],
    },
    {
      id: 'proj-4',
      title: 'Campus Connect – College Club & Event Management Platform',
      techStack: 'Node.js, Express.js, MongoDB, JWT, JS',
      githubUrl: 'https://github.com/arjundj24/campus-connect',
      liveUrl: '',
      bullets: [
        'Developed a full-stack multi-role platform (Super Admin, Club Admin, Coordinator, Student) using Express.js, Mongoose, and JWT/bcrypt authentication to streamline college event approvals and registrations.',
        'Designed conflict-aware venue/calendar scheduling, team registration workflows, and attendance verification modules.',
      ],
    },
    {
      id: 'proj-5',
      title: 'CoursePilot – KTU CSE Study Companion',
      techStack: 'JavaScript, Node.js, HTML/CSS, Vercel',
      githubUrl: 'https://github.com/arjundj24/coursepilot',
      liveUrl: 'https://coursepilot-puce.vercel.app',
      bullets: [
        'Created a local-first academic planner indexing 113 deduplicated KTU CSE courses across 8 semesters with syllabus mapping, dynamic exam-countdown study schedules, and automated smoke tests.',
      ],
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Programming Languages',
      items: 'Python, C, JavaScript (ES6+), TypeScript, Java, SQL, Bash / Shell Scripting, PHP, HTML5, CSS3',
    },
    {
      id: 'sk-2',
      category: 'AI & Data Libraries',
      items: 'LLM API Integration (Groq, Gemini, Ollama), Tool Calling, RapidOCR (ONNX), HuggingFace, NumPy, Pandas, PyMuPDF',
    },
    {
      id: 'sk-3',
      category: 'Backend & Frontend',
      items: 'Next.js, React, Tailwind CSS, FastAPI, Node.js, Express.js, REST APIs, JWT Auth, MongoDB, MySQL',
    },
    {
      id: 'sk-4',
      category: 'Developer Tools & Core CS',
      items: 'Git, GitHub, Vercel, Render, Docker, Linux, Vivado, Figma, LaTeX; Operating Systems, DBMS, Computer Networks, DSA',
    },
  ],
  achievements: [
    {
      id: 'ach-1',
      title: 'SSB Recommended & All-India Merit Listed – NDA 152 (INA)',
      description:
        'Recommended by the Service Selection Board (SSB), Bhopal for the 152nd National Defence Academy / Indian Naval Academy course after clearing the 5-day psychological, GTO, and personal interview evaluations; cleared medicals and featured on the All-India Merit List (merit-out due to limited vacancies).',
    },
    {
      id: 'ach-2',
      title: 'Best House Captain – Sainik School Kazhakootam',
      description:
        'Recognized for exemplary leadership and organizational discipline while leading the house across inter-house academic, drill, and athletic competitions, securing top overall positions.',
    },
    {
      id: 'ach-3',
      title: 'Technical & Freelance Web Development',
      description:
        'Designed and delivered a responsive commercial web portal for Greens EcoKraft Solar featuring an interactive solar-savings calculator, subsidy guidance, and WhatsApp lead integration.',
      linkUrl: 'https://github.com/arjundj24/greens-ecokraft-solar',
    },
    {
      id: 'ach-4',
      title: 'Basketball Tournament Achievements & Event Coordination',
      description:
        'Secured prizes in inter-school and inter-college basketball tournaments and coordinated technical programs, hackathons, and cultural festivals across school and college levels.',
    },
  ],
  customSections: [],
  softSkills:
    'Leadership & Team Management • Problem Solving & Analytical Thinking • Effective Communication • Time Management • Adaptability',
  currentFocus:
    'Entering the 6th semester of B.Tech in Computer Science & Engineering with a strong focus on Data Structures & Algorithms, System Design, and Production AI/Full-Stack Engineering.',
};

export const BLANK_STUDENT_CV: CVData = {
  template: 'jakes-ats',
  customFormat: {
    ...DEFAULT_CUSTOM_FORMAT,
    headerAlign: 'center',
    fontFamily: 'serif',
    accentColor: '#000000',
    sectionRule: 'thin-line',
    density: 'compact',
  },
  basics: {
    fullName: 'YOUR FULL NAME',
    collegeOrTitle: 'B.Tech in Computer Science & Engineering',
    email: 'your.email@gmail.com',
    secondaryEmail: '',
    phone: '+91 9876543210',
    location: 'City, State, India',
    githubUrl: 'https://github.com/yourusername',
    linkedinUrl: 'https://linkedin.com/in/yourprofile',
    leetcodeUrl: '',
    portfolioUrl: '',
    showLogo: false,
    logoDataUrl: '',
    summary:
      'Computer Science undergraduate passionate about building scalable web applications and AI-powered systems. Seeking Software Engineering internship opportunities.',
  },
  education: [
    {
      id: 'edu-b1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'Your Engineering College',
      period: '2024–Present (Exp. 2028)',
      score: 'CGPA: 8.80',
    },
  ],
  experience: [],
  projects: [
    {
      id: 'proj-b1',
      title: 'Full-Stack Web Application',
      techStack: 'React, TypeScript, Node.js, PostgreSQL',
      githubUrl: 'https://github.com/yourusername/project',
      liveUrl: '',
      bullets: [
        'Developed a responsive full-stack web platform serving 200+ users with JWT authentication and role-based access control.',
        'Optimized REST API response latency by 35% through indexed database queries and server-side caching.',
      ],
    },
  ],
  skills: [
    {
      id: 'sk-b1',
      category: 'Languages',
      items: 'Python, C++, TypeScript, JavaScript, SQL',
    },
    {
      id: 'sk-b2',
      category: 'Frameworks & Tools',
      items: 'React, Next.js, Node.js, FastAPI, Git, Docker, Linux',
    },
  ],
  achievements: [
    {
      id: 'ach-b1',
      title: 'Smart India Hackathon Finalist / Campus Lead',
      description: 'Led a 4-member engineering team to build and pitch a working prototype within 36 hours.',
    },
  ],
  customSections: [],
  softSkills: 'Teamwork • Problem Solving • Technical Communication',
  currentFocus: '',
};
