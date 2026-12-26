// Every professional claim here is checked against the owner's resume,
// public/assets/Dinuvishruth_NV_AI_Engineer.pdf, re-verified on 2026-12-26.
// DealerDesk is not on that resume; its details come from the user's own
// github.com/dinu-vishruth/DealerDesk README, verified 2026-11-27, and the
// user confirmed keeping it on 2026-12-26. Nothing here is written from
// inference: a fact absent from both sources stays out of this file.
export const portfolio = {
  name: 'Dinuvishruth NV',
  title: 'AI Engineer',
  introduction: 'I build LLM-powered applications in Python: retrieval-augmented generation, multi-agent pipelines, and the embedding and retrieval systems underneath them.',
  // Grouped as the resume groups them. JavaScript, HTML5 and CSS3 appear under
  // both Languages and Frontend there; each is listed once, under its closer fit.
  skills: [
    {
      title: 'GenAI & LLMs', icon: 'chip',
      items: ['LLM application development', 'Retrieval-Augmented Generation (RAG)', 'MMR retrieval', 'Multi-agent pipelines', 'Prompt engineering', 'Structured LLM outputs', 'LLM evaluation', 'Groq API', 'LangChain (in progress)'],
    },
    {
      title: 'Embeddings & Retrieval', icon: 'compass',
      items: ['Sentence-Transformers', 'Hugging Face (T5)', 'Vector embeddings', 'Semantic search', 'ChromaDB', 'FAISS'],
    },
    {
      title: 'Backend & APIs', icon: 'layers',
      items: ['FastAPI', 'Flask', 'REST API design', 'SQLAlchemy', 'Authentication', 'Role-based access control', 'Session management'],
    },
    {
      title: 'Languages', icon: 'code',
      items: ['Python', 'JavaScript', 'SQL'],
    },
    {
      title: 'Frontend', icon: 'book',
      items: ['React', 'HTML5', 'CSS3'],
    },
    {
      title: 'Databases', icon: 'database',
      items: ['PostgreSQL', 'SQLite', 'Relational schema design'],
    },
    {
      title: 'Tools & Deployment', icon: 'settings',
      items: ['Docker', 'Git', 'GitHub', 'Linux', 'Render', 'Vercel'],
    },
  ],
  projects: [
    {
      id: 'mcq', name: 'Examly',
      icon: 'book', flow: [['code', 'FastAPI upload'], ['database', 'ChromaDB retrieval'], ['chip', 'Groq API']],
      techLine: 'Python · FastAPI · Groq API · ChromaDB · Sentence-Transformers · SQLite',
      idea: 'Turn uploaded study material into practice questions drawn from the source text itself, rather than from whatever the model recalls.',
      explore: 'Explore the upload and retrieval pipeline, the generated questions, quiz history and weak-topic analytics.',
      description: 'An agentic RAG multiple-choice question generator. Users upload PDF, DOCX, PPTX or TXT study material, which is extracted, chunked, embedded and indexed so questions are generated from retrieved source passages.',
      architecture: 'A FastAPI platform that chunks uploads at 1,500 characters with 80 overlap, embeds and indexes them for retrieval, then generates questions from the retrieved chunks through the Groq API. A default single-shot mode and an opt-in RAG mode with a verification stage sit behind a provider-agnostic interface, so other LLM and embedding providers can be added by configuration. Includes LLM rate limiting, a pipeline deadline for serverless environments, and fallback to the single-shot generator when retrieval or models fail. Per-user resource libraries, quiz history and weak-topic analytics are protected by signed-cookie authentication and CSRF protection.',
      live: 'https://mcq-silk.vercel.app/',
      repository: 'https://github.com/dinu-vishruth/mcq', screenshot: null,
    },
    {
      id: 'drowsiness', name: 'Drowsiness Detection System',
      icon: 'eye', flow: [['eye', 'MediaPipe in-browser'], ['chip', 'Combined signals'], ['sun', 'Escalating alerts']],
      techLine: 'Python · Flask · MediaPipe · Pandas · Render',
      idea: 'Use the camera already in the browser to spot reduced alertness early, and combine several signals so a single stray reading does not trigger a false alarm.',
      explore: 'Explore the detection signals, the escalating alerts and wake-up challenges, and the focus-trend reporting.',
      description: 'A real-time drowsiness detection and prevention system. It runs in the browser and combines eye aspect ratio, yawning, head pose and eye-rubbing signals to reduce false alerts.',
      architecture: 'A multi-user Flask application with login, streak and XP tracking, an analytics dashboard, password reset by email and an admin panel. Detection runs in the browser through MediaPipe Face Mesh and Hands via WebAssembly. Alerts escalate from gentle voice reminders to a full-screen siren with wake-up challenges — math, memory, reaction and smile verification — to confirm the user is awake. Pandas generates focus-trend and peak-drowsy-hour reports with PDF and CSV export. Deployed on Render.',
      live: 'https://drowiness-detector.onrender.com/',
      repository: null, screenshot: null,
    },
    {
      id: 'dealerdesk', name: 'DealerDesk', icon: 'database',
      description: 'A distributor operations platform for automotive parts, with a dealer portal, inventory and orders, a grounded AI assistant and demand forecasts.',
      architecture: 'Django and Django REST Framework with PostgreSQL; a tool-calling dealer assistant and a scikit-learn forecasting pipeline. The portal uses Django templates and JavaScript.',
      flow: [['layers', 'Dealer portal'], ['database', 'Django + PostgreSQL'], ['chip', 'Assistant + forecasts']],
      techLine: 'Python · Django · PostgreSQL · scikit-learn',
      idea: 'Bring catalogue search, inventory, ordering and replenishment support into one dealer workflow.',
      explore: 'Review the dealer portal, order lifecycle, cited assistant tools and demand forecasting in the project repository.',
      live: null, repository: 'https://github.com/dinu-vishruth/DealerDesk', screenshot: null,
    },
  ],
  contact: {
    email: 'dinuvishruth123@gmail.com',
    github: 'https://github.com/dinu-vishruth',
    linkedin: 'https://www.linkedin.com/in/dinuvishruth',
  },
  // From the resume. The CGPA carries an asterisk there whose footnote does not
  // appear in the document, so it is reproduced as the bare figure.
  education: [
    { qualification: 'B.E. Computer Science & Engineering (Cyber Security)', institution: 'Sri Shakthi Institute of Engineering and Technology, Coimbatore', detail: 'CGPA 7.81', period: '2023 – 2027' },
    { qualification: 'Class XII', institution: 'Little Flower Convent Matriculation Higher Secondary School', detail: '82.83%', period: '2022 – 2023' },
    { qualification: 'Class X', institution: 'Little Flower Convent Matriculation Higher Secondary School', detail: '100%', period: '2020 – 2021' },
  ],
  // The resume names no issuer or date for either certificate, so neither is invented.
  certifications: [
    'Relational Database & SQL (Complete Guide)',
    'Fundamentals of Generative AI and Large Language Models: Theory and Practical',
  ],
  // The resume states no employment, internship, award or publication. These stay
  // empty because the absence is verified, not because the facts are missing.
  achievements: [], experience: [],
  resumeSource: '../uncharted-portfolio/dist/assets/Dinuvishruth_NV_AI_Engineer.pdf',
  resume: './assets/Dinuvishruth_NV_AI_Engineer.pdf',
  needsVerification: ['Drowsiness project repository URL', 'DealerDesk live demo URL', 'Certificate issuers and dates', 'Screenshots'],
} as const;
