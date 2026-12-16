// Base content extracted from the original portfolio on 2026-11-25.
// Examly identity confirmed by the user; DealerDesk descriptions verified from
// github.com/dinu-vishruth/DealerDesk/blob/main/README.md on 2026-11-27.
// Shared by journal/Quick Portfolio; unverified credentials remain omitted.
export const portfolio = {
  name: 'Dinuvishruth NV',
  title: 'AI Engineer',
  introduction: 'I build tools that help people learn and applications that interpret visual signals in real time.',
  skills: {
    ai: ['LLM APIs', 'MediaPipe', 'WebAssembly', 'WebRTC'],
    fullStack: ['Python', 'Flask', 'React', 'TypeScript', 'JavaScript'],
    dataAndDeployment: ['SQLAlchemy', 'PostgreSQL', 'Pandas', 'Vercel', 'Render'],
  },
  projects: [
    {
      id: 'mcq', name: 'Examly',
      icon: 'book', flow: [['code', 'React + TypeScript'], ['database', 'Flask API'], ['chip', 'LLM providers']],
      techLine: 'React · TypeScript · Python · Flask',
      idea: 'Turn study material into practice questions so a learner can move from reading to checking their understanding.',
      explore: 'Explore quiz creation, generated questions and the learning workflow.',
      description: 'An AI-assisted quiz builder that turns study material into multiple-choice questions for practice and assessment.',
      architecture: 'React and TypeScript frontend; Python and Flask backend with multiple LLM providers.',
      live: 'https://mcq-silk.vercel.app/',
      repository: 'https://github.com/dinu-vishruth/mcq', screenshot: null,
    },
    {
      id: 'drowsiness', name: 'Drowsiness Detection System',
      icon: 'eye', flow: [['eye', 'Webcam input'], ['chip', 'MediaPipe'], ['sun', 'Browser alerts']],
      techLine: 'MediaPipe · WebAssembly · WebRTC',
      idea: 'Use the camera already available in the browser to recognize signs of reduced alertness.',
      explore: 'Explore calibration, eye-closure and yawn detection, alerts and the focus dashboard.',
      description: 'A webcam-based alertness application that detects prolonged eye closure, yawns, and head nods.',
      architecture: 'MediaPipe and WebAssembly facial landmarks in the browser, per-user eye-closure calibration, alerts, wake-up challenges, and a focus dashboard.',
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
  // Not established by existing HTML. Verify against the resume/user before Phase 5.
  education: [], certifications: [], achievements: [], experience: [],
  resumeSource: '../uncharted-portfolio/dist/assets/Dinuvishruth_NV_AI_Engineer.pdf',
  resume: './assets/Dinuvishruth_NV_AI_Engineer.pdf',
  // Remaining missing facts are not filled with invented credentials or links.
  needsVerification: ['Drowsiness project repository URL', 'DealerDesk live demo URL', 'Education', 'Certifications', 'Achievements', 'Screenshots'],
} as const;
