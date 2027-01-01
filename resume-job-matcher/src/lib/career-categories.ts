export const categories = [
  {
    "slug": "remote-ai-jobs",
    "title": "Remote AI jobs",
    "description": "AI engineering, machine learning and practical AI work.",
    "query": "machine learning"
  },
  {
    "slug": "remote-developer-jobs",
    "title": "Remote developer jobs",
    "description": "Software development, web applications and engineering roles.",
    "query": "software developer"
  },
  {
    "slug": "remote-design-jobs",
    "title": "Remote design jobs",
    "description": "Product design, user experience and visual design opportunities.",
    "query": "design"
  },
  {
    "slug": "remote-automation-jobs",
    "title": "Remote automation jobs",
    "description": "Workflow automation, integrations and operations roles.",
    "query": "automation"
  },
  {
    "slug": "remote-internships",
    "title": "Remote internships",
    "description": "Early-career opportunities with remote working arrangements.",
    "query": "internship"
  }
] as const;

export const categoryGuides:Record<string,{roles:string;skills:string;prepare:string}> = {
  "remote-ai-jobs":{roles:"Machine learning engineer, AI application developer and data scientist",skills:"Python, model evaluation, data preparation and deployment",prepare:"Build a small model or AI application and document how you evaluated its results."},
  "remote-developer-jobs":{roles:"Frontend developer, backend developer and full-stack engineer",skills:"JavaScript, APIs, version control and testing",prepare:"Share a working application with a clear README, tests and a description of your contribution."},
  "remote-design-jobs":{roles:"Product designer, UX researcher and visual designer",skills:"Figma, prototyping, research and accessibility",prepare:"Create a case study showing the problem, your process and how you evaluated the design."},
  "remote-automation-jobs":{roles:"Automation engineer, integration specialist and operations analyst",skills:"APIs, scripting, workflow design and monitoring",prepare:"Document a workflow you automated, including failure handling and time saved."},
  "remote-internships":{roles:"Software intern, design intern and data analyst intern",skills:"Skills vary by placement. Look for relevant coursework, projects and communication.",prepare:"Prepare a concise project portfolio and check student eligibility, dates and location requirements."}
};
