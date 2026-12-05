
export type Engineer = {
  id: string;
  name: string;
  role: string;
  /** local require() image, or a remote URL */
  avatar: number | string;
  /** 1-2 sentence teaser shown on the card */
  shortBio: string;
  /** Full paragraph shown in the modal */
  fullBio: string;
  /** Bullet-point list of project contributions */
  contributions: string[];
  linkedin?: string;
  portfolio?: string;
  github?: string;
  email?: string;
};

export const ENGINEERS: Engineer[] = [
  {
    id: 'agyemang-dev',
    name: 'GYAMFI Nana Agyemang (AgyemangDev)',
    role: 'CTO & Full-Stack Developer',
    avatar: require('../images/engineers/agyemang.jpg'),
    shortBio:
      "Led mobile & backend engineering — architecting the systems that power GHAFRA's core digital infrastructure.",
fullBio: 'AgyemangDev holds a BSc in Computer Science from KNUST and an ongoing MSc in Software Engineering from Junia, France. He is the Lead Technical Officer of HostelHubb, a platform simplifying campus life for university students across Ghana. His expertise lies in mobile and web system architecture — he has worked across multiple startups, helping bring their ideas to life and strengthening their digital presence.',
   contributions: [
  'Developed the GHAFRA mobile application end-to-end',
  'Built and architected the entire backend system and APIs',
  'Integrated and engineered the payment system',
  'Developed the AI-powered learning and level selection feature',
  'Led full system architecture design and user experience',
],
    linkedin: 'https://www.linkedin.com/in/gyamfi-nana-agyemang/',
    github: 'https://github.com/AgyemangDev',
    email: 'gyamfiagyemang999@gmail.com',
    portfolio: 'https://agyemangdev-portfolio.vercel.app/',
  },
 {
  "id": "2",
  "name": "Derrick Marfo",
  "role": "Software Engineer & AI Specialist",
  "avatar": require('../images/engineers/derrick.jpg'),
  "shortBio": "Computer science graduate and AI master's student building scalable systems and intelligent applications across web and mobile platforms.",
  "fullBio": "Derrick is a software engineer with a strong foundation in computer science and a growing specialization in artificial intelligence. Currently pursuing a master's in AI, he focuses on building intelligent systems, scalable web applications, and data-driven solutions. He has experience working across frontend and backend technologies, integrating APIs, and developing platforms that support real-time data flow. His work also explores machine learning models and AI-driven features to enhance user experience and system capabilities.",
  "contributions": [
    "Built the admin platform dashboard controlling mobile app content and database operations",
    "Integrated APIs to enable seamless data flow between admin platform, backend database, and mobile application",
    "Designed the data pipeline architecture for efficient information flow across systems",
    "Leading the orchestration of a RAG-based AI chatbot system to handle Ghafra-related queries in the mobile app"
  ],
  "linkedin": "https://www.linkedin.com/in/derrick-marfo-7155a4309/",
  "github": "https://github.com/Prostorm11",
  "email": "marfoofficial111@gmail.com",
  "portfolio": ""
},
 {
  "id": "alpatson-dev",
  "name": "Alpatson Cobbina Siaw",
  "role": "Full-Stack Developer",
  "avatar": require('../images/engineers/alpatson.jpg'),
  "shortBio": "Software engineering student and chess enthusiast focused on building high-performance full-stack applications with strategic precision.",
  "fullBio": "Alpatson is a software engineering student with three years of experience transitioning from a backend-focused background into comprehensive full-stack development. Much like his approach to chess, he views coding as a series of strategic maneuvers, prioritizing efficiency and long-term scalability in every build. He thrives on solving complex technical puzzles and is currently honing his expertise in modern web frameworks and cloud-integrated systems.",
  "contributions": [
    "Designed and developed the secure user authentication and login architecture",
    "Architected and implemented the comprehensive administrative dashboard interface",
    "Developed the front-end logic to ensure a seamless and intuitive user experience",
    "Collaborated on full-stack integration to bridge backend services with client-side functionality"
  ],
  "linkedin": "https://www.linkedin.com/in/alpatson-cobbina-siaw/",
  "github": "https://github.com/ALpatson",
  "email": "cobbinaalpatson@gmail.com",
  "portfolio": "https://alpatsonportfolio.vercel.app/"
},
{
    id: '123',
    name: 'Anthony Teye-Adjei',
    role: 'Software Developer',
    avatar: require('../images/engineers/anthony.jpg'),
    shortBio:
      "Building solutions for a better tomorrow with technology.",
    fullBio:
      'Anthony has a passion for using technology to deliver solutions that solve societies issues, impacting lives positively.',
    contributions: [
      "Co-design and development of GHAFRA's website",
    ],
    linkedin: 'https://www.linkedin.com/in/antonadjei/',
    github: 'https://github.com/tonyadjei',
    email: 'tonyteyeadjei@gmail.com',
    portfolio: '',
  },
    {
    id: 'kelvin-asante',
    name: 'Asante Kelvin Junior',
    role: 'Web Full-Stack Developer',
    avatar: require('../images/engineers/kelvin.jpg'),
    shortBio: "Full-stack web developer building GHAFRA's web platform, from the interface to the server.",
    fullBio: "Kelvin is a full-stack web developer on the GHAFRA tech team. He works across the front end and the back end of GHAFRA's web platform, turning the association's needs into reliable features for members and administrators.",
    contributions: [
      "Full-stack development of GHAFRA's web platform",
      'Building and connecting web features to the GHAFRA backend',
    ],
  },
  {
    id: 'nutifafa-dziedzoave',
    name: 'Dziedzoave Nutifafa Adzo',
    role: 'Web Frontend Developer',
    avatar: require('../images/engineers/nutifafa.jpg'),
    shortBio: "Frontend developer crafting clean, easy-to-use web interfaces for GHAFRA.",
    fullBio: "Nutifafa is a frontend developer on the GHAFRA tech team. She focuses on the look and feel of GHAFRA's web interfaces, making pages clear, responsive and pleasant to use for members and administrators alike.",
    contributions: [
      "Frontend development of GHAFRA's admin dashboard",
      'Building responsive, accessible web interfaces',
    ],
  },
];