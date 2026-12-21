// Offline Q&A index for the "ask the core" bar. Answers only from facts that
// already live on the site; anything else is handed off to Agent Seb.
const ENTRIES = [
    {
        keys: ['who', 'about', 'sebastian', 'seb', 'bio', 'background', 'summary', 'intro', 'profile'],
        answer: 'Sebastian Ko — AI Pentest & AppSec. AI/LLM security researcher, red teamer and application security engineer, active since 2014; HTB COAE, OSCE3 and CISSP certified.',
        actionLabel: 'Back to intro',
        action: '#intro',
    },
    {
        keys: ['skill', 'skills', 'stack', 'tech', 'technology', 'technologies', 'language', 'languages', 'framework', 'tool', 'tools', 'competencies'],
        answer: 'Security: AI/LLM security testing, red teaming & EDR evasion, web & mobile pentesting, cloud security (AWS/Azure), architecture code review, Burp Suite, Nuclei. Engineering: AI/LLM programming, LangChain & n8n, Python, Go, Java, Docker/Kubernetes, Spring Boot, .NET, Kafka, Linux/Windows AD, GitHub Actions, ArgoCD, SonarQube & Semgrep, PostgreSQL, InfluxDB, vector DBs.',
        actionLabel: 'Jump to Core Competencies',
        action: '#skills',
    },
    {
        keys: ['ai', 'llm', 'ml', 'security', 'pentest', 'pentesting', 'red team', 'red teaming', 'edr', 'evasion', 'offensive', 'prompt', 'adversarial'],
        answer: 'Focus areas: AI/LLM security research & operations, AI-driven security orchestration, red teaming & EDR evasion, and security automation & SIEM. HTB Certified Offensive AI Expert (COAE) — adversarial testing of AI systems and AI-driven security operations.',
        actionLabel: 'See AI & security skills',
        action: '#skills',
    },
    {
        keys: ['experience', 'job', 'jobs', 'work', 'career', 'history', 'company', 'companies', 'crypto', 'crypto.com', 'employment'],
        answer: 'Current role: Crypto.com (2021 – present). Previously Worldline Ltd (2020–21), Octopus Cards Ltd (2016–20), PCCW Solution (2015–16) and Prime Creation (2014–15).',
        actionLabel: 'Open job history',
        action: '#experience',
    },
    {
        keys: ['cert', 'certs', 'certification', 'certifications', 'certified', 'osce3', 'cissp', 'htb', 'coae', 'cwwe', 'cwee', 'achievement', 'achievements', 'award', 'awards', 'black hat', 'finalist'],
        answer: 'Highlights: HTB COAE (Hack The Box Certified Offensive AI Expert, Oct 2026), Black Hat MEA 2025 Finalist, HTB CWEE, OSCE3 (OSEP, OSED, OSWE) and CISSP (ISC2).',
        actionLabel: 'View Achievements',
        action: '#certifications',
    },
    {
        keys: ['devsecops', 'devops', 'cicd', 'ci/cd', 'sast', 'sdlc', 'automation', 'pipeline', 'security engineering', 'orchestration'],
        answer: 'DevSecOps & security engineering: GitHub Actions, ArgoCD, SonarQube & Checkmarx, Semgrep, security automation & SIEM, plus AI-driven security orchestration and auto-triaging platforms.',
        actionLabel: 'Jump to skills',
        action: '#skills',
    },
    {
        keys: ['education', 'university', 'degree', 'bsc', 'school', 'study', 'studied', 'diploma'],
        answer: 'BSc (Hons) Business Information Technology, Coventry University (2014). Higher Diploma in Telecommunication and Networking, Hong Kong Institute of Vocational Education (2013), with an intelligent final-year project award.',
    },
    {
        keys: ['contact', 'email', 'mail', 'reach', 'hire', 'hiring', 'linkedin', 'github', 'phone', 'connect'],
        answer: 'Email: sebastian.ko.dv@gmail.com · GitHub: github.com/sebastian93921 · LinkedIn: linkedin.com/in/sebastian-ko-65385a12b. There is also a direct mail link fixed to the right edge of every page.',
    },
    {
        keys: ['project', 'projects', 'research', 'bug bounty', 'hackerone', 'bounty', 'open source'],
        answer: 'Projects & achievements include HackerOne bug bounty programs, the Black Hat MEA 2025 finals, and security + software development projects. Ask Agent Seb (bottom-right) for the deeper project story.',
    },
    {
        keys: ['resume', 'cv', 'real-resume', 'download', 'console', 'ctf', 'challenge', 'unlock'],
        answer: 'Two routes: /resume-console is the CTF terminal — decode the Base64 clue to unlock the secret path. /real-resume is the clean printable resume (excluded from the neural layer).',
        actionLabel: 'Open resume console',
        action: '/resume-console',
    },
    {
        keys: ['shark', 'sharks', 'ascii', 'ocean', 'neural', 'core', 'particle', 'particles', 'webgl', 'sound', 'audio', 'how', 'gl'],
        answer: 'The backdrop is a live WebGL2 latent field: 20k orb particles plus a sampled mask of the name, painted over the vendored ASCII sharks. Sound is a WebAudio drone — toggle SND in the bottom-left HUD.',
    },
    {
        keys: ['hi', 'hello', 'hey', 'yo', 'thanks', 'thank'],
        answer: 'Neural core online. Ask about skills, experience, certifications, education or contact — or type a topic and I will route it to Agent Seb if it is not in the local index.',
    },
];

function tokenize(text) {
    return text.toLowerCase().split(/[^a-z0-9./+]+/).filter((t) => t.length > 0);
}

export function askCore(rawQuery) {
    if (!rawQuery) return null;
    const query = rawQuery.toLowerCase();
    const tokens = tokenize(query);
    let best = null;
    let bestScore = 0;

    for (let i = 0; i < ENTRIES.length; i++) {
        const entry = ENTRIES[i];
        let score = 0;
        for (let k = 0; k < entry.keys.length; k++) {
            const key = entry.keys[k];
            if (key.indexOf(' ') !== -1) {
                if (query.indexOf(key) !== -1) score += key.length * 2;
                continue;
            }
            for (let t = 0; t < tokens.length; t++) {
                const tok = tokens[t];
                if (tok === key) {
                    score += 4 + key.length;
                } else if (key.length >= 4 && (tok.indexOf(key) === 0 || key.indexOf(tok) === 0) && tok.length >= 4) {
                    score += 2;
                }
            }
        }
        if (score > bestScore) {
            bestScore = score;
            best = entry;
        }
    }

    return bestScore >= 2 ? best : null;
}
