export const projects = [
  {
    number: "01",
    title: "Shredder",
    category: "Reconnaissance tooling",
    status: "Open source",
    description:
      "A Python-based reconnaissance and service-enumeration tool combining fast port discovery, Nmap fingerprinting, script-based enumeration, and evidence-led triage.",
    stack: ["Python", "RustScan", "Nmap", "NSE"],
    href: "/projects/shredder/",
    repository: "https://github.com/enkidudev/shredder",
    repositoryLabel: "View GitHub repository",
  },
  {
    number: "02",
    title: "INK",
    category: "Credential & evidence management",
    status: "Open source",
    description:
      "A local-first, passphrase-encrypted credential notebook for penetration testing. Capture identities, preserve authentication evidence, track reuse observations, and export offline HTML reports.",
    stack: ["Python", "SQLite", "Fernet", "CLI"],
    href: "/projects/ink/",
    repository: "https://github.com/enkidudev/INK",
    repositoryLabel: "View GitHub repository",
  },
  {
    number: "03",
    title: "Project Outer Heaven",
    category: "Active Directory red-team lab",
    status: "In progress",
    description:
      "A hardened Windows Server 2025 domain lab built for realistic Active Directory attack paths, careful enumeration, and targeted defender telemetry. The domain controller is configured; workstation onboarding is next.",
    stack: ["AD DS", "Windows Server 2025", "DNS", "Kerberos"],
    href: "/projects/active-directory-lab/",
    repository: "",
    repositoryLabel: "",
  },
  {
    number: "04",
    title: "Houdini",
    category: "SSH deception & telemetry",
    status: "Open source",
    description:
      "A Python SSH honeypot with an interactive simulated Linux shell, session-isolated virtual filesystems, synthetic bait, and structured JSONL telemetry.",
    stack: ["Python", "Paramiko", "Docker", "JSONL"],
    href: "/projects/houdini/",
    repository: "https://github.com/enkidudev/Houdini",
    repositoryLabel: "View GitHub repository",
  },
  {
    number: "05",
    title: "SCOPE",
    category: "Security data preservation",
    status: "Open source",
    description:
      "A local investigation workspace that retains selected security-record fields and compares full and retained data sizes, with integrity checks and compression benchmarks.",
    stack: ["Python", "SQLite", "SHA-256", "zlib"],
    href: "/projects/scope/",
    repository: "https://github.com/enkidudev/SCOPE",
    repositoryLabel: "View GitHub repository",
  },
  {
    number: "06",
    title: "PhishGuard",
    category: "Phishing awareness simulation",
    status: "Hackathon winner",
    description:
      "A consent-based phishing awareness lab with simulated inbox campaigns, immediate coaching, baseline and follow-up quizzes, and privacy-conscious reporting.",
    stack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
    href: "/projects/phishguard/",
    repository: "https://github.com/enkidudev/PhishGuard",
    repositoryLabel: "View GitHub repository",
  },
];
