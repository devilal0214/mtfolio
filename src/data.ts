// ─────────────────────────────────────────────────────────────
//  Everything personal lives in this file. Edit freely.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: 'Manish',
  fullName: 'Manish Tiwari',
  role: 'Full-stack engineer',
  years: 13,
  summary:
    'I have spent 13 years building and running web software end to end: the interface, the API behind it, the database under that, the server it lives on, and lately the AI agents that talk to its users.',
  email: 'manish0214@gmail.com',
  links: [
    { label: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/in/mt0214/' },
    { label: 'GitHub', icon: 'github', href: 'https://github.com/devilal0214' },
    { label: 'Freelancer', icon: 'freelancer', href: 'https://www.freelancer.com/u/atom0214' },
  ],
}

// ─────────────────────────────────────────────────────────────
//  Résumé details. Applicant tracking systems (ATS) look for these
//  sections; anything left empty is simply left off the résumé.
// ─────────────────────────────────────────────────────────────
export const resume = {
  headline: 'Senior Full Stack Developer | PHP, Laravel, WordPress, React, Next.js, AWS, AI Automation',
  // Kept out of the public repo: set VITE_RESUME_PHONE in .env.local and in Vercel's environment variables.
  phone: (import.meta.env.VITE_RESUME_PHONE as string | undefined) ?? '',
  location: 'Varanasi, Uttar Pradesh, India (Open to remote)',
  summary:
    'Senior Full Stack Developer and Web Development Manager with 13+ years of experience building and running web applications end to end: frontend, APIs, databases, cloud infrastructure and AI automation. ' +
    'Delivers custom WordPress, PHP/Laravel and React/Next.js products, manages 20+ client servers, deploys and secures applications on AWS and Linux with Docker and CI/CD, ' +
    'and builds AI agents with the OpenAI API that qualify leads and automate business workflows.',
}

export interface Job {
  title: string // e.g. 'Senior Full-Stack Developer'
  company: string
  location?: string // e.g. 'Remote'
  start: string // e.g. 'Jan 2019'
  end: string // e.g. 'Present'
  points: string[] // results, ideally with numbers: 'Cut page load time by 60% for ...'
}
export const experience: Job[] = [
  {
    title: 'Web Development Manager',
    company: 'Jai Veeru Creatives',
    location: 'Remote',
    start: 'June 2023',
    end: 'Present',
    points: [
      'Lead a team of 5 junior developers through end-to-end development of web applications using PHP, Next.js, and modern frontend technologies, from requirements through deployment.',
      'Manage 20+ client servers, from VPS to cPanel hosting: Linux administration, deployments, DNS, SSL, backups, and production infrastructure.',
      'Improve application performance through caching, CDN integration, and database tuning.',
      'Work directly with international clients to gather requirements and deliver technical solutions, SaaS products, and business automation systems.',
    ],
  },
  {
    title: 'Full Stack Developer',
    company: 'Freelance',
    location: 'Remote',
    start: 'July 2021',
    end: 'June 2023',
    points: [
      'Delivered SaaS applications, WordPress websites, and custom PHP applications for international clients.',
      'Integrated payment gateways and third-party APIs; managed projects from planning through deployment.',
      'Provided hosting support, server management, and ongoing application maintenance.',
    ],
  },
  {
    title: 'Lead Web Developer',
    company: 'Appropriate Pvt Ltd',
    start: 'February 2017',
    end: 'June 2021',
    points: [
      'Led a team of 3 developers and designed enterprise web applications.',
      'Reviewed code, mentored junior developers, and managed client meetings and technical planning.',
    ],
  },
  {
    title: 'PHP Developer',
    company: 'TopologyPro',
    start: 'October 2015',
    end: 'January 2017',
    points: ['Developed custom PHP applications, built CodeIgniter and WordPress solutions, integrated APIs, and maintained production applications.'],
  },
  {
    title: 'PHP Developer',
    company: 'Tech Info Solution',
    start: 'May 2013',
    end: 'September 2015',
    points: ['Developed dynamic web applications using PHP and JavaScript; strengthened backend architecture and debugging capabilities.'],
  },
]

export interface School { degree: string; school: string; year?: string }
export const education: School[] = [
  { degree: 'Master of Computer Applications (MCA)', school: 'Geetanjali Institute of Technical Studies (GITS), Udaipur, Rajasthan', year: '2010 - 2013' },
  { degree: 'Bachelor of Computer Applications (BCA)', school: 'Rajarshi School of Management & Technology (RSMT), Varanasi, Uttar Pradesh', year: '2007 - 2010' },
]

export const certifications: string[] = []

// Skills as the résumé lists them: each keyword once, grouped the way recruiters search.
// (The 3D site shows the full list per building; this is the short version for ATS.)
export const resumeSkills: { group: string; items: string[] }[] = [
  { group: 'Languages & Frameworks', items: ['PHP', 'Laravel', 'CodeIgniter', 'CakePHP', 'Yii', 'JavaScript (ES6+)', 'TypeScript', 'Node.js', 'Express.js', 'React.js', 'Next.js', 'jQuery', 'HTML5', 'CSS3', 'Tailwind CSS', 'Bootstrap'] },
  { group: 'WordPress & E-commerce', items: ['WordPress', 'Custom Theme & Plugin Development', 'Hooks & Filters', 'Custom Post Types', 'Elementor', 'WooCommerce', 'Shopify'] },
  { group: 'APIs & Architecture', items: ['REST API Development', 'Third-Party API Integration', 'Payment Gateway Integration (Stripe, Razorpay, PayPal)', 'Authentication & Authorization', 'MVC', 'OOP', 'System Design'] },
  { group: 'Databases', items: ['MySQL', 'MariaDB', 'SQLite', 'MongoDB', 'Prisma ORM', 'Database Design', 'Query Optimization', 'Indexing', 'Backup & Recovery'] },
  { group: 'AI & Automation', items: ['OpenAI API', 'LLM Integration', 'Generative AI', 'AI Agents', 'Conversational AI', 'WhatsApp Business API', 'Workflow Automation'] },
  { group: 'Cloud & DevOps', items: ['AWS (EC2, S3, IAM, SES, SQS, SNS, CloudWatch, Systems Manager)', 'Docker', 'Docker Compose', 'CI/CD', 'GitHub Actions', 'Git', 'Linux Server Administration', 'Nginx', 'Apache', 'VPS', 'DNS', 'SSL/TLS', 'Plesk', 'CloudPanel'] },
  { group: 'Security & Performance', items: ['Server Hardening', 'Firewall Configuration', 'Content Security Policy (CSP)', 'HSTS', 'Malware Removal', 'Caching', 'CDN Integration', 'Website Speed Optimization', 'Server & Uptime Monitoring'] },
  { group: 'Testing & Analytics', items: ['Playwright', 'End-to-End (E2E) Testing', 'API Testing', 'Regression Testing', 'Cross-Browser Testing', 'Postman', 'Google Analytics', 'Google Tag Manager', 'Mixpanel', 'Technical SEO'] },
  { group: 'Leadership', items: ['Technical Leadership', 'Team Management', 'Mentoring', 'Code Review', 'Project Planning', 'Client Communication', 'Requirement Analysis'] },
]

// Projects as the résumé lists them: one line each, the rest is on the 3D site.
export const resumeProjects: { id: string; text: string }[] = [
  { id: 'sitewatch', text: 'Monitoring platform for agencies: uptime, SSL and domain expiry, server CPU, RAM and disk over SSH, Docker and WordPress health, Core Web Vitals via Playwright, and multi-channel alerts with GPT-4 root-cause notes.' },
  { id: 'realestate-ai', text: 'Multi-tenant AI SaaS with an embeddable chat widget that qualifies leads and extracts contact details; Stripe subscriptions, plan limits and role-based access.' },
  { id: 'payments', text: 'Claims reporting dashboard with 30+ SQL-side filters, streaming CSV and XLSX exports, four user roles, audit logging and hardened queries.' },
  { id: 'heavens-kitchen', text: 'Multi-outlet restaurant ordering platform with nearest-outlet detection, real-time order tracking, admin and outlet dashboards, inventory and table booking.' },
  { id: 'downtimealert', text: 'Micro SaaS that checks websites every 60 seconds and emails owners the moment a site goes down; JWT accounts per user.' },
]


export const specializations = [
  'Full Stack Web Application Development',
  'PHP & Laravel Development',
  'Custom WordPress Development',
  'React & Next.js Development',
  'TypeScript & Node.js Development',
  'AI Agent & Automation Development',
  'OpenAI API Integration',
  'AWS Cloud Infrastructure',
  'Docker & DevOps Engineering',
  'Linux Server Administration',
  'Application & Server Security',
  'Database Architecture & Optimization',
  'Production Infrastructure Monitoring',
  'Automated QA & E2E Testing',
  'API Development & Integration',
]

export interface District {
  id: string
  title: string
  line: string // one plain sentence shown on the panel
  color: string
  cols: number // building footprint, in blocks
  rows: number
  skills: string[]
  live?: LiveSite[] // sites in production built with these skills
}

export interface LiveSite { name: string; note: string; url: string }

// WordPress sites currently live
export const wordpressSites: LiveSite[] = [
  { name: 'PEL India', note: 'Tactical infrastructure and contract manufacturing', url: 'https://pel-india.in/' },
  { name: 'Jai Veeru Creatives', note: 'Brand and communications studio', url: 'https://jaiveeru.co.in/' },
  { name: 'TopologyPro', note: 'Company website', url: 'https://topologypro.com/' },
  { name: 'Studio Infinite', note: 'Architectural design firm, Hyderabad', url: 'https://studioinfinite.in/' },
  { name: '108 Peace Institute', note: 'Non-profit institute', url: 'https://www.108peaceinstitute.org/' },
  { name: 'Anreya Capital Advisors', note: 'M&A and fundraise advisors', url: 'https://www.anreya.com/' },
  { name: "Babo's Home Kitchen", note: 'Bengali home-cooked food, Delhi NCR', url: 'https://www.baboshomekitchen.in/' },
  { name: 'Canadian Chambers of the Indo-Pacific', note: 'Trade chamber', url: 'https://canchamsindopacific.ca/' },
  { name: 'Menterra', note: 'Company website', url: 'https://menterra.com/' },
  { name: 'Pollinate Impact', note: 'Impact incubation', url: 'https://www.pollinateimpact.org/' },
  { name: 'CitiArt', note: 'Turnkey interiors, branding and construction', url: 'https://citiart.in/' },
]

export const districts: District[] = [
  {
    id: 'frontend',
    title: 'Frontend',
    line: 'Interfaces that load fast and hold up on every screen size, from jQuery-era sites to typed React apps.',
    color: '#2D5BFF',
    cols: 2, rows: 2,
    skills: ['HTML5', 'CSS3', 'JavaScript (ES6+)', 'TypeScript', 'React.js', 'Next.js', 'jQuery', 'Bootstrap', 'Tailwind CSS', 'Responsive Web Design', 'Frontend Development', 'Component-Based Architecture', 'UI Integration', 'Frontend Performance Optimization'],
  },
  {
    id: 'backend',
    title: 'Backend',
    line: 'APIs, auth and payments in PHP and Node, across most of the PHP frameworks that matter.',
    color: '#1F2B3A',
    cols: 3, rows: 2,
    skills: ['PHP', 'Node.js', 'Laravel', 'CodeIgniter', 'CakePHP', 'Yii Framework', 'Object-Oriented Programming (OOP)', 'MVC Architecture', 'REST API Development', 'API Integration', 'Backend Application Development', 'Authentication & Authorization', 'Payment Gateway Integration', 'Third-Party API Integration', 'Application Architecture'],
  },
  {
    id: 'cms',
    title: 'WordPress & CMS',
    line: 'Custom themes and plugins written against the hook system, plus WooCommerce and Shopify stores.',
    color: '#3A5A80',
    cols: 2, rows: 3,
    live: wordpressSites,
    skills: ['WordPress Development', 'Custom WordPress Theme Development', 'Custom WordPress Plugin Development', 'WordPress Hooks, Actions & Filters', 'WordPress Plugin API', 'Elementor', 'WooCommerce', 'Custom Post Types', 'Custom Taxonomies', 'WordPress API Integration', 'WordPress Performance Optimization', 'WordPress Security & Maintenance', 'Shopify Development', 'E-commerce Development'],
  },
  {
    id: 'data',
    title: 'Databases',
    line: 'Schemas designed to last, queries tuned until they stop showing up in the slow log.',
    color: '#0E6E64',
    cols: 2, rows: 2,
    skills: ['MySQL', 'MariaDB', 'SQLite', 'Prisma ORM', 'Database Design', 'Database Architecture', 'SQL Query Development', 'Complex SQL Queries', 'Query Optimization', 'Database Indexing', 'Database Normalization', 'Database Maintenance', 'Database Backup & Recovery', 'Large Dataset Management'],
  },
  {
    id: 'ai',
    title: 'AI & Automation',
    line: 'LLM agents wired into real business flows: WhatsApp conversations, lead qualification, multi-agent pipelines.',
    color: '#7A5CC2',
    cols: 3, rows: 3,
    skills: ['Artificial Intelligence (AI)', 'Generative AI', 'AI Agent Development', 'OpenAI API Integration', 'Large Language Model (LLM) Integration', 'AI-Powered Application Development', 'Conversational AI', 'WhatsApp AI Automation', 'WhatsApp Business API', 'AI Lead Qualification', 'Workflow Automation', 'Business Process Automation', 'Multi-Agent Workflow Design', 'AI Application Integration', 'Intelligent Automation Systems'],
  },
  {
    id: 'aws',
    title: 'AWS Cloud',
    line: 'EC2, S3, queues, mail and IAM set up with least-privilege permissions and CloudWatch watching.',
    color: '#C77A12',
    cols: 2, rows: 2,
    skills: ['Amazon Web Services (AWS)', 'Amazon EC2', 'Amazon S3', 'AWS IAM', 'Amazon SES', 'Amazon SQS', 'Amazon SNS', 'AWS Systems Manager (SSM)', 'Amazon CloudWatch', 'AWS Infrastructure Setup', 'Cloud Infrastructure Management', 'Cloud Architecture', 'AWS Security & Permissions', 'Cloud Deployment', 'Object Storage Management', 'Serverless Architecture Concepts'],
  },
  {
    id: 'devops',
    title: 'DevOps',
    line: 'Containers, pipelines and Linux boxes: the part between git push and a working site.',
    color: '#56677A',
    cols: 3, rows: 3,
    skills: ['DevOps', 'Docker', 'Docker Compose', 'Linux Server Administration', 'Nginx', 'Apache', 'Plesk', 'CloudPanel', 'VPS Management', 'CI/CD Pipelines', 'GitHub Actions', 'Git', 'GitHub', 'Application Deployment', 'Production Environment Management', 'Reverse Proxy Configuration', 'DNS Management', 'SSL Certificate Management', 'Server Migration', 'Backup & Recovery', 'Infrastructure Automation', 'SSH', 'Linux Command Line'],
  },
  {
    id: 'security',
    title: 'Security',
    line: 'Hardened servers, strict headers, and the patience to dig malware out of a compromised site.',
    color: '#C8473A',
    cols: 2, rows: 2,
    skills: ['Application Security', 'Website Security', 'WordPress Security', 'Server Security Hardening', 'Malware Investigation & Removal', 'Firewall Configuration', 'Security Headers Configuration', 'Content Security Policy (CSP)', 'HTTP Strict Transport Security (HSTS)', 'SSL/TLS Configuration', 'Server Vulnerability Investigation', 'Security Monitoring', 'Log Analysis', 'Production Security Troubleshooting'],
  },
  {
    id: 'monitoring',
    title: 'Monitoring & Speed',
    line: 'Health checks, alerts and caching, so slowdowns get found before customers find them.',
    color: '#13857A',
    cols: 3, rows: 2,
    skills: ['Server Monitoring', 'Infrastructure Monitoring', 'Application Monitoring', 'Uptime Monitoring', 'CPU & Memory Monitoring', 'Disk Usage Monitoring', 'Nginx & Apache Monitoring', 'Production Troubleshooting', 'Server Performance Optimization', 'Database Performance Optimization', 'Website Speed Optimization', 'Caching', 'CDN Integration', 'Error Log Analysis', 'Automated Health Checks', 'Downtime Alert Systems'],
  },
  {
    id: 'qa',
    title: 'Testing & QA',
    line: 'Playwright suites that click through forms, uploads and APIs on every release and every night.',
    color: '#4F46A8',
    cols: 2, rows: 2,
    skills: ['Playwright', 'End-to-End (E2E) Testing', 'Test Automation', 'Automated Functional Testing', 'API Testing', 'Form Validation Testing', 'File Upload Testing', 'Regression Testing', 'Application Health Checks', 'Production QA Monitoring', 'Cross-Browser Testing', 'Automated Testing Workflows'],
  },
  {
    id: 'growth',
    title: 'Analytics & SEO',
    line: 'Event and funnel tracking that marketing can trust, and pages search engines can read.',
    color: '#B8508A',
    cols: 2, rows: 2,
    skills: ['Google Analytics', 'Google Tag Manager', 'Mixpanel', 'Event Tracking', 'Conversion Tracking', 'Funnel Tracking', 'Analytics Integration', 'Technical SEO', 'On-Page SEO', 'SEO Optimization', 'Website Performance Analysis', 'Marketing Technology Integration'],
  },
  {
    id: 'tools',
    title: 'Toolbox',
    line: 'The daily kit: editor, terminal, package managers and the API client.',
    color: '#6B7B8C',
    cols: 2, rows: 2,
    skills: ['Visual Studio Code', 'Postman', 'Docker Desktop', 'Composer', 'npm', 'VS Code Extensions & Development Tooling'],
  },
  {
    id: 'architecture',
    title: 'Architecture',
    line: 'Systems split into parts that can grow, be replaced, and be understood by the next engineer.',
    color: '#24466B',
    cols: 3, rows: 2,
    skills: ['Full Stack Development', 'Software Architecture', 'Web Application Architecture', 'Backend Architecture', 'Frontend Architecture', 'RESTful Architecture', 'Modular Application Development', 'Scalable Application Development', 'Application Integration', 'Technical Problem Solving', 'System Design', 'Code Optimization', 'Software Maintenance'],
  },
  {
    id: 'leadership',
    title: 'Leadership',
    line: 'Leading remote teams, translating client needs into plans, and owning production when it breaks.',
    color: '#8A6A1F',
    cols: 3, rows: 3,
    skills: ['Technical Leadership', 'Team Management', 'Project Management', 'Client Communication', 'Technical Consulting', 'Requirement Analysis', 'Problem Solving', 'Technical Documentation', 'Project Planning', 'Cross-Functional Collaboration', 'Remote Team Collaboration', 'Production Support', 'Troubleshooting', 'Task Management', 'Technical Decision Making'],
  },
]

export const totalSkills = districts.reduce((n, d) => n + d.skills.length, 0)

// ─────────────────────────────────────────────────────────────
//  Projects: one shipping container each in the yard.
//  Written from the READMEs of the public repos at github.com/devilal0214
// ─────────────────────────────────────────────────────────────
export interface Project {
  id: string
  name: string
  kind: string
  line: string
  points: string[]
  stack: string[]
  repo: string
  live?: string
  color: string
}

const gh = (r: string) => `https://github.com/devilal0214/${r}`

export const projects: Project[] = [
  {
    id: 'sitewatch',
    name: 'JV SiteWatch',
    kind: 'Monitoring platform',
    line: 'A monitoring platform for agencies that look after many client websites and servers.',
    points: [
      'Uptime, SSL expiry, domain expiry, and server CPU, RAM and disk over SSH',
      'Spots stopped or unhealthy Docker containers and WordPress sites with pending updates or vulnerabilities',
      'Core Web Vitals measured with Playwright',
      'Alerts by email, Slack, Telegram, WhatsApp and webhooks, with optional GPT-4 root-cause notes',
    ],
    stack: ['Next.js 14', 'Express', 'TypeScript', 'Playwright', 'OpenAI', 'Nginx'],
    repo: gh('sitewatch'),
    color: '#13857A',
  },
  {
    id: 'realestate-ai',
    name: 'RealEstate AI',
    kind: 'AI SaaS',
    line: 'A multi-tenant SaaS that gives businesses an embeddable AI chat widget for capturing leads.',
    points: [
      'Zero-dependency JavaScript widget that drops into any site',
      'Industry templates for real estate, legal, healthcare and restaurants',
      'Pulls name, email, phone and custom fields out of the conversation',
      'Stripe subscriptions with trials, per-plan limits and role-based access',
    ],
    stack: ['Next.js 15', 'React 19', 'Prisma', 'NextAuth', 'OpenAI', 'Stripe', 'Playwright'],
    repo: gh('realestate-lead-agent'),
    color: '#7A5CC2',
  },
  {
    id: 'payments',
    name: 'Payment & Claims Dashboard',
    kind: 'Internal reporting',
    line: 'A read-only reporting dashboard that lets a payments team search and export claims data.',
    points: [
      'All filtering, sorting and pagination run in SQL, with more than 30 filters',
      'Streaming CSV and batched XLSX exports that respect the active filters',
      'Four roles, audit logging and a database user limited to SELECT',
      'Prepared statements, a column whitelist for sorting and security headers',
    ],
    stack: ['Next.js 14', 'TypeScript', 'MySQL', 'TanStack Table', 'iron-session', 'Zod'],
    repo: gh('payment-dashboard'),
    color: '#24466B',
  },
  {
    id: 'downtimealert',
    name: 'DowntimeAlert',
    kind: 'Micro SaaS',
    line: 'A small SaaS that checks websites every minute and emails the owner the moment one goes down.',
    points: [
      'HTTP checks every 60 seconds on a cron worker',
      'JWT accounts so each user manages their own monitors',
      'Email alerts through Nodemailer',
    ],
    stack: ['Next.js 14', 'Express', 'MongoDB', 'node-cron', 'Tailwind CSS'],
    repo: gh('downtimealert'),
    color: '#C8473A',
  },
  {
    id: 'heavens-kitchen',
    name: "Heaven's Kitchen",
    kind: 'Restaurant platform',
    line: 'An ordering and management platform for a restaurant brand with several outlets.',
    points: [
      'Detects the nearest outlet from the customer’s location',
      'Real-time order tracking from kitchen to delivery',
      'Separate admin and outlet-owner dashboards with inventory',
      'Party and event table booking',
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Firebase Firestore', 'Firebase Auth'],
    repo: gh('heavens-kitchen'),
    color: '#C77A12',
  },
  {
    id: 'pockettracker',
    name: 'PocketTracker',
    kind: 'iOS app',
    line: 'An offline-first personal finance app for iPhone.',
    points: [
      'PIN or Face ID lock, with every record stored on the device',
      'Budgets, recurring entries and bill reminders',
      'Charts, savings goals, CSV export and a home-screen widget',
    ],
    stack: ['Swift', 'SwiftUI', 'Core Data', 'MVVM'],
    repo: gh('pocket-tracker'),
    color: '#2D5BFF',
  },
  {
    id: 'agranee',
    name: 'Agranee Foundation',
    kind: 'NGO website',
    line: 'The website of a children’s charity in Delhi NCR.',
    points: [
      'Donations online, by bank transfer, cheque or UPI',
      'Contact form backed by an Express mail service',
      'Animated with GSAP and Framer Motion, mobile first',
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'GSAP', 'Express'],
    repo: gh('agranee-foundation'),
    color: '#0E6E64',
  },
  {
    id: 'jobportal',
    name: 'Job Portal',
    kind: 'Recruitment',
    line: 'A job board built for a recruitment agency.',
    points: [
      'Rich-text job posts written in a TipTap editor',
      'File uploads and email notifications',
    ],
    stack: ['Next.js', 'TypeScript', 'Prisma', 'SQLite', 'TipTap', 'Nodemailer'],
    repo: gh('jobportal'),
    color: '#4F46A8',
  },
  {
    id: 'qrtools',
    name: 'QR Tools',
    kind: 'Utility site',
    line: 'A set of everyday tools: styled QR code generator, unit converter and currency converter.',
    points: [
      'Payments wired to Stripe, Razorpay and PayPal',
      'Firebase for accounts and storage',
    ],
    stack: ['Next.js', 'React', 'Firebase', 'Stripe', 'Razorpay', 'PayPal'],
    repo: gh('qrtools'),
    color: '#B8508A',
  },
  {
    id: 'babos',
    name: "Babo's Home Kitchen",
    kind: 'Food business',
    line: 'The site of a boutique home-kitchen business in New Delhi.',
    points: [
      'React front end with an Express and SQLite back end',
      'Google Gemini integration',
    ],
    stack: ['React', 'Vite', 'Express', 'SQLite', 'Gemini API'],
    repo: gh('babos-home-kitchen'),
    live: 'https://www.baboshomekitchen.in/',
    color: '#8A6A1F',
  },
]
