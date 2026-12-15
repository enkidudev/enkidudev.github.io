export const projects = [
  {
    number: "01",
    title: "Shredder",
    category: "Reconnaissance tooling",
    status: "Open source",
    description:
      "Shredder groups RustScan and Nmap results by service so each lead can be checked against the original output.",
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
      "INK stores credentials and authentication results in an encrypted local notebook. Each record links an identity to its source and the services it can access.",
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
      "An isolated Active Directory lab for studying delegated permissions. The domain controller and file server run Windows Server 2025, with two Windows 11 workstations planned.",
    stack: ["Windows Server 2025", "AD DS", "SMB", "Windows 11 Enterprise"],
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
      "Houdini simulates a Linux shell over SSH. Each session gets its own filesystem, and the honeypot records commands and connection events in JSONL.",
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
      "SCOPE measures how much storage an investigation needs when only selected fields are retained. It compares compression results and checks record integrity.",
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
      "Participants review simulated messages in a test inbox and receive feedback on their decisions. Two quizzes measure what they learned.",
    stack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL"],
    href: "/projects/phishguard/",
    repository: "https://github.com/enkidudev/PhishGuard",
    repositoryLabel: "View GitHub repository",
  },
];
