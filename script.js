/* ResumAI Workspace Engine */

// Master State
let resumeData = {
  personal: {
    name: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    github: '',
    summary: ''
  },
  experience: [],
  education: [],
  projects: [],
  skills: [],
  certifications: []
};

// UI State
let activeTab = 'personal';
let themeAccent = '#6366f1'; // Default Indigo
let themeAccentName = 'indigo';
let selectedFont = 'font-sans';
let currentTemplate = 'minimal';

// Dictionary for Skills Recommender Engine
const skillsDictionary = {
  'frontend': ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React.js', 'Tailwind CSS', 'Vite', 'Next.js', 'Redux', 'Figma', 'Jest', 'REST APIs'],
  'backend': ['Node.js', 'Express.js', 'Python', 'Django', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'AWS', 'GraphQL', 'Microservices', 'REST APIs'],
  'fullstack': ['React.js', 'Node.js', 'TypeScript', 'JavaScript', 'Express.js', 'SQL', 'Git', 'AWS', 'Docker', 'Tailwind CSS', 'NoSQL', 'System Design'],
  'datascience': ['Python', 'SQL', 'Machine Learning', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Scikit-Learn', 'R', 'Tableau', 'Data Pipelines', 'Statistics'],
  'product': ['Product Strategy', 'Agile Methodologies', 'Scrum', 'Product Roadmap', 'Jira', 'SQL', 'A/B Testing', 'User Research', 'KPI Tracking', 'Analytics'],
  'design': ['Figma', 'UI Design', 'UX Research', 'Wireframing', 'Prototyping', 'Adobe XD', 'Visual Design', 'Design Systems', 'Typography', 'User Testing'],
  'marketing': ['SEO', 'Google Analytics', 'Copywriting', 'Content Strategy', 'Email Marketing', 'Social Media Ads', 'A/B Testing', 'CRM', 'Brand Strategy']
};

const defaultRecommendedSkills = ['Communication', 'Project Management', 'Problem Solving', 'Leadership', 'Agile', 'Git', 'Team Collaboration', 'Critical Thinking'];

// ON PAGE LOAD INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Set Theme Class on Body from Preference or Dark Mode Default
  if (localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  // Setup Event Listeners
  setupFormEventListeners();
  setupThemeToggle();

  // Load Saved Data or Show Empty State
  const savedData = localStorage.getItem('ai_resume_data');
  if (savedData) {
    try {
      resumeData = JSON.parse(savedData);
      populateFormFromState();
      updateSkillsUI();
      updateRecommendedSkills();
      renderResume();
      updateATSScore();
    } catch (e) {
      console.error('Error parsing localStorage draft', e);
      loadEmptyState();
    }
  } else {
    loadEmptyState();
  }

  // Activate default accent dot
  setThemeAccent(themeAccent, themeAccentName);
});

// ROUTING AND NAVIGATION
function navigateTo(view, defaultTemplate = null) {
  const home = document.getElementById('view-home');
  const editor = document.getElementById('view-editor');
  const header = document.getElementById('app-header');
  const footer = document.getElementById('app-footer');
  const navLinks = document.getElementById('nav-links');
  const headerCta = document.getElementById('header-cta');

  if (view === 'home') {
    home.classList.remove('hidden');
    editor.classList.add('hidden');
    footer.classList.remove('hidden');
    navLinks.classList.remove('md:hidden');
    navLinks.classList.add('md:flex');
    headerCta.classList.remove('hidden');
  } else {
    // Navigate to Editor / Workspace
    home.classList.add('hidden');
    editor.classList.remove('hidden');
    footer.classList.add('hidden'); // Clean slate for coding workspace
    navLinks.classList.add('md:hidden');
    navLinks.classList.remove('md:flex');
    headerCta.classList.add('hidden');

    if (defaultTemplate) {
      document.getElementById('select-template').value = defaultTemplate;
      currentTemplate = defaultTemplate;
    }
    
    // Auto Scroll to Workspace Top on load
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Re-create icons to keep workspace header crisp
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  }
}

// THEME CONTROL (LIGHT/DARK)
function setupThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  btn.addEventListener('click', () => {
    if (document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    }
  });
}

// FORM SYNC EVENT LISTENERS
function setupFormEventListeners() {
  // Sync core inputs directly
  const textInputs = [
    { id: 'input-name', path: ['personal', 'name'] },
    { id: 'input-title', path: ['personal', 'title'] },
    { id: 'input-email', path: ['personal', 'email'] },
    { id: 'input-phone', path: ['personal', 'phone'] },
    { id: 'input-location', path: ['personal', 'location'] },
    { id: 'input-website', path: ['personal', 'website'] },
    { id: 'input-linkedin', path: ['personal', 'linkedin'] },
    { id: 'input-github', path: ['personal', 'github'] },
    { id: 'input-summary', path: ['personal', 'summary'] }
  ];

  textInputs.forEach(item => {
    const el = document.getElementById(item.id);
    if (el) {
      el.addEventListener('input', (e) => {
        resumeData[item.path[0]][item.path[1]] = e.target.value;
        
        if (item.id === 'input-summary') {
          // Summary characters
          document.getElementById('summary-char-count').innerText = `${e.target.value.length} chars`;
        }

        if (item.id === 'input-title') {
          // Trigger title change recommendation engine update
          updateRecommendedSkills();
        }

        saveToLocalStorage();
        renderResume();
        updateATSScore();
      });
    }
  });

  // Skills input listener for Enter
  const skillInput = document.getElementById('input-skill-tag');
  if (skillInput) {
    skillInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addSkillTagFromInput();
      }
    });
  }
}

// TAB NAVIGATION IN WORKSPACE
function switchTab(tabId) {
  // Deactivate all
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(t => t.classList.remove('active'));

  const panels = document.querySelectorAll('.panel-content');
  panels.forEach(p => p.classList.add('hidden'));

  // Activate target
  document.getElementById(`tab-${tabId}`).classList.add('active');
  document.getElementById(`panel-${tabId}`).classList.remove('hidden');
  activeTab = tabId;
}

// SAVE & LOAD UTILS
function saveToLocalStorage() {
  localStorage.setItem('ai_resume_data', JSON.stringify(resumeData));
}

function loadEmptyState() {
  resumeData = {
    personal: { name: '', title: '', email: '', phone: '', location: '', website: '', linkedin: '', github: '', summary: '' },
    experience: [],
    education: [],
    projects: [],
    skills: [],
    certifications: []
  };

  // Append at least one dynamic empty form initially for cleaner UX
  addExperienceForm(true);
  addEducationForm(true);
  addProjectForm(true);
  addCertificationForm(true);

  populateFormFromState();
  updateSkillsUI();
  updateRecommendedSkills();
  renderResume();
  updateATSScore();
}

function populateFormFromState() {
  document.getElementById('input-name').value = resumeData.personal.name || '';
  document.getElementById('input-title').value = resumeData.personal.title || '';
  document.getElementById('input-email').value = resumeData.personal.email || '';
  document.getElementById('input-phone').value = resumeData.personal.phone || '';
  document.getElementById('input-location').value = resumeData.personal.location || '';
  document.getElementById('input-website').value = resumeData.personal.website || '';
  document.getElementById('input-linkedin').value = resumeData.personal.linkedin || '';
  document.getElementById('input-github').value = resumeData.personal.github || '';
  document.getElementById('input-summary').value = resumeData.personal.summary || '';
  document.getElementById('summary-char-count').innerText = `${(resumeData.personal.summary || '').length} chars`;

  // Render dynamic list forms
  renderExperienceFormsList();
  renderEducationFormsList();
  renderProjectsFormsList();
  renderCertificationFormsList();
}

// EXP WORK EXPERIENCE LOGIC
function renderExperienceFormsList() {
  const container = document.getElementById('experience-list-container');
  container.innerHTML = '';

  if (resumeData.experience.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">No jobs added. Click 'Add Position' above.</p>`;
    return;
  }

  resumeData.experience.forEach((item, index) => {
    const block = document.createElement('div');
    block.className = 'p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40 relative space-y-3';
    block.innerHTML = `
      <button onclick="removeExperienceItem(${index})" class="absolute top-3 right-3 text-slate-400 hover:text-rose-500 cursor-pointer p-1 rounded-lg transition-colors">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Company Name</label>
          <input type="text" value="${item.company || ''}" oninput="updateExperienceField(${index}, 'company', this.value)" placeholder="Google" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Job Role / Title</label>
          <input type="text" value="${item.position || ''}" oninput="updateExperienceField(${index}, 'position', this.value)" placeholder="Senior UX Engineer" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Duration (e.g. 2022 - Present)</label>
          <input type="text" value="${item.dates || ''}" oninput="updateExperienceField(${index}, 'dates', this.value)" placeholder="2022 - Present" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Location</label>
          <input type="text" value="${item.location || ''}" oninput="updateExperienceField(${index}, 'location', this.value)" placeholder="Mountain View, CA" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
      </div>
      <div>
        <label class="block text-[10px] font-bold text-slate-400 mb-1">Role Description / Achievements (One bullet per line)</label>
        <textarea rows="3" oninput="updateExperienceField(${index}, 'description', this.value)" placeholder="• Spearheaded design language integration...&#10;• Collaborated with global micro-teams..." class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white font-sans resize-y">${item.description || ''}</textarea>
      </div>
    `;
    container.appendChild(block);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function addExperienceForm(isSilent = false) {
  resumeData.experience.push({ company: '', position: '', dates: '', location: '', description: '' });
  if (!isSilent) {
    renderExperienceFormsList();
    saveToLocalStorage();
    renderResume();
    updateATSScore();
  }
}

function updateExperienceField(index, field, value) {
  resumeData.experience[index][field] = value;
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

function removeExperienceItem(index) {
  resumeData.experience.splice(index, 1);
  renderExperienceFormsList();
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

// EDU EDUCATION HISTORY LOGIC
function renderEducationFormsList() {
  const container = document.getElementById('education-list-container');
  container.innerHTML = '';

  if (resumeData.education.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">No academic items. Click 'Add Education' above.</p>`;
    return;
  }

  resumeData.education.forEach((item, index) => {
    const block = document.createElement('div');
    block.className = 'p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40 relative space-y-3';
    block.innerHTML = `
      <button onclick="removeEducationItem(${index})" class="absolute top-3 right-3 text-slate-400 hover:text-rose-500 cursor-pointer p-1 rounded-lg transition-colors">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">University / College</label>
          <input type="text" value="${item.school || ''}" oninput="updateEducationField(${index}, 'school', this.value)" placeholder="Stanford University" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Degree / Certification</label>
          <input type="text" value="${item.degree || ''}" oninput="updateEducationField(${index}, 'degree', this.value)" placeholder="B.S. in Computer Science" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Years Attended (e.g. 2018 - 2022)</label>
          <input type="text" value="${item.dates || ''}" oninput="updateEducationField(${index}, 'dates', this.value)" placeholder="2018 - 2022" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Grade / Achievements (Optional)</label>
          <input type="text" value="${item.grade || ''}" oninput="updateEducationField(${index}, 'grade', this.value)" placeholder="GPA 3.9/4.0, Honors" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
      </div>
      <div>
        <label class="block text-[10px] font-bold text-slate-400 mb-1">Field Description (Optional)</label>
        <textarea rows="2" oninput="updateEducationField(${index}, 'description', this.value)" placeholder="Specialized in software architecture, database management systems..." class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white resize-y">${item.description || ''}</textarea>
      </div>
    `;
    container.appendChild(block);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function addEducationForm(isSilent = false) {
  resumeData.education.push({ school: '', degree: '', dates: '', grade: '', description: '' });
  if (!isSilent) {
    renderEducationFormsList();
    saveToLocalStorage();
    renderResume();
    updateATSScore();
  }
}

function updateEducationField(index, field, value) {
  resumeData.education[index][field] = value;
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

function removeEducationItem(index) {
  resumeData.education.splice(index, 1);
  renderEducationFormsList();
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

// PROJ PROJECTS LOGIC
function renderProjectsFormsList() {
  const container = document.getElementById('projects-list-container');
  container.innerHTML = '';

  if (resumeData.projects.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">No projects listed. Click 'Add Project' above.</p>`;
    return;
  }

  resumeData.projects.forEach((item, index) => {
    const block = document.createElement('div');
    block.className = 'p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40 relative space-y-3';
    block.innerHTML = `
      <button onclick="removeProjectItem(${index})" class="absolute top-3 right-3 text-slate-400 hover:text-rose-500 cursor-pointer p-1 rounded-lg transition-colors">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Project Name</label>
          <input type="text" value="${item.name || ''}" oninput="updateProjectField(${index}, 'name', this.value)" placeholder="Fintech Wallet Tracker" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Technologies Used (e.g. React, Redis)</label>
          <input type="text" value="${item.tech || ''}" oninput="updateProjectField(${index}, 'tech', this.value)" placeholder="React, Express, DynamoDB" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Project Link (Optional)</label>
          <input type="url" value="${item.link || ''}" oninput="updateProjectField(${index}, 'link', this.value)" placeholder="https://myproject.com" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Completion Year</label>
          <input type="text" value="${item.date || ''}" oninput="updateProjectField(${index}, 'date', this.value)" placeholder="2024" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
      </div>
      <div>
        <label class="block text-[10px] font-bold text-slate-400 mb-1">Project Summary / Points</label>
        <textarea rows="2" oninput="updateProjectField(${index}, 'description', this.value)" placeholder="• Engineered end-to-end ledger calculations supporting transactional states...&#10;• Reduced latency by 20% using structured queues." class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white resize-y">${item.description || ''}</textarea>
      </div>
    `;
    container.appendChild(block);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function addProjectForm(isSilent = false) {
  resumeData.projects.push({ name: '', tech: '', link: '', date: '', description: '' });
  if (!isSilent) {
    renderProjectsFormsList();
    saveToLocalStorage();
    renderResume();
    updateATSScore();
  }
}

function updateProjectField(index, field, value) {
  resumeData.projects[index][field] = value;
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

function removeProjectItem(index) {
  resumeData.projects.splice(index, 1);
  renderProjectsFormsList();
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

// CERT CERTIFICATIONS LOGIC
function renderCertificationFormsList() {
  const container = document.getElementById('certifications-list-container');
  container.innerHTML = '';

  if (resumeData.certifications.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">No certifications. Click 'Add Cert' above.</p>`;
    return;
  }

  resumeData.certifications.forEach((item, index) => {
    const block = document.createElement('div');
    block.className = 'p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40 relative space-y-3';
    block.innerHTML = `
      <button onclick="removeCertificationItem(${index})" class="absolute top-3 right-3 text-slate-400 hover:text-rose-500 cursor-pointer p-1 rounded-lg transition-colors">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Certification Name</label>
          <input type="text" value="${item.name || ''}" oninput="updateCertificationField(${index}, 'name', this.value)" placeholder="Google UX Design Professional Certificate" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Issuing Authority / Organization</label>
          <input type="text" value="${item.authority || ''}" oninput="updateCertificationField(${index}, 'authority', this.value)" placeholder="Coursera / Google" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
        <div>
          <label class="block text-[10px] font-bold text-slate-400 mb-1">Date Acquired</label>
          <input type="text" value="${item.date || ''}" oninput="updateCertificationField(${index}, 'date', this.value)" placeholder="December 2024" class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:bg-slate-950 dark:border-slate-800 outline-none focus:border-brand-500 bg-white" />
        </div>
      </div>
    `;
    container.appendChild(block);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function addCertificationForm(isSilent = false) {
  resumeData.certifications.push({ name: '', authority: '', date: '' });
  if (!isSilent) {
    renderCertificationFormsList();
    saveToLocalStorage();
    renderResume();
    updateATSScore();
  }
}

function updateCertificationField(index, field, value) {
  resumeData.certifications[index][field] = value;
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

function removeCertificationItem(index) {
  resumeData.certifications.splice(index, 1);
  renderCertificationFormsList();
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

// SKILLS TAGS WORKSPACE INTERACTION
function updateSkillsUI() {
  const container = document.getElementById('skills-tags-container');
  container.innerHTML = '';

  if (resumeData.skills.length === 0) {
    container.innerHTML = `<span class="text-xs text-slate-400 italic">No skills added yet...</span>`;
    return;
  }

  resumeData.skills.forEach((skill, index) => {
    const badge = document.createElement('span');
    badge.className = 'px-3 py-1 text-xs rounded-lg bg-indigo-50 border border-indigo-200/60 text-indigo-700 font-semibold dark:bg-indigo-950/40 dark:border-indigo-900/60 dark:text-indigo-300 flex items-center gap-1.5 transition-all hover:bg-indigo-100 dark:hover:bg-indigo-950';
    badge.innerHTML = `
      ${skill}
      <button onclick="removeSkillTag(${index})" class="text-indigo-400 hover:text-indigo-600 dark:hover:text-white cursor-pointer select-none font-bold">×</button>
    `;
    container.appendChild(badge);
  });
}

function addSkillTagFromInput() {
  const input = document.getElementById('input-skill-tag');
  const skill = input.value.trim();
  if (skill) {
    addSkillTagDirectly(skill);
    input.value = '';
  }
}

function addSkillTagDirectly(skill) {
  if (skill && !resumeData.skills.includes(skill)) {
    resumeData.skills.push(skill);
    updateSkillsUI();
    saveToLocalStorage();
    renderResume();
    updateATSScore();
  }
}

function removeSkillTag(index) {
  resumeData.skills.splice(index, 1);
  updateSkillsUI();
  saveToLocalStorage();
  renderResume();
  updateATSScore();
}

// SKILLS RECOMMENDATION ENGINE LOGIC
function updateRecommendedSkills() {
  const titleInput = document.getElementById('input-title');
  const title = (titleInput ? titleInput.value.toLowerCase() : '').trim();
  const descEl = document.getElementById('rec-skills-desc');
  const container = document.getElementById('rec-skills-tags-container');
  container.innerHTML = '';

  let matchingKey = null;
  let matches = [];

  // Parse keywords in title
  if (title.includes('front') || title.includes('react') || title.includes('web dev') || title.includes('css')) {
    matchingKey = 'frontend';
    matches = skillsDictionary.frontend;
  } else if (title.includes('back') || title.includes('node') || title.includes('api') || title.includes('python')) {
    matchingKey = 'backend';
    matches = skillsDictionary.backend;
  } else if (title.includes('full') || title.includes('stack') || title.includes('engineer') || title.includes('developer')) {
    matchingKey = 'fullstack';
    matches = skillsDictionary.fullstack;
  } else if (title.includes('data') || title.includes('anal') || title.includes('sci') || title.includes('learn')) {
    matchingKey = 'datascience';
    matches = skillsDictionary.datascience;
  } else if (title.includes('product') || title.includes('manag') || title.includes('owner') || title.includes('scrum')) {
    matchingKey = 'product';
    matches = skillsDictionary.product;
  } else if (title.includes('design') || title.includes('ui') || title.includes('ux') || title.includes('figma')) {
    matchingKey = 'design';
    matches = skillsDictionary.design;
  } else if (title.includes('market') || title.includes('seo') || title.includes('ad') || title.includes('copy')) {
    matchingKey = 'marketing';
    matches = skillsDictionary.marketing;
  } else {
    // Default general skills
    matches = defaultRecommendedSkills;
  }

  if (matchingKey) {
    descEl.innerText = `Matching industry-standard tags for a typical '${matchingKey}' field focus. Click to inject:`;
  } else {
    descEl.innerText = `General popular professional keywords for quick resume inclusion. Click to inject:`;
  }

  matches.forEach(skill => {
    // If already added, skip or mute
    const alreadyHas = resumeData.skills.includes(skill);
    const btn = document.createElement('button');
    btn.className = `px-2.5 py-1 text-xs rounded-lg font-medium border transition-all cursor-pointer flex items-center gap-1 ${
      alreadyHas 
        ? 'bg-slate-100 border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-600 pointer-events-none' 
        : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-indigo-900 dark:hover:bg-indigo-950/20'
    }`;
    btn.innerHTML = `
      <i data-lucide="${alreadyHas ? 'check' : 'plus'}" class="w-3 h-3"></i>
      ${skill}
    `;
    btn.onclick = () => {
      if (!alreadyHas) {
        addSkillTagDirectly(skill);
        updateRecommendedSkills(); // Refresh button states
      }
    };
    container.appendChild(btn);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// AI PROFILE SUMMARY GENERATOR (Dynamic Combinator)
function generateAISummaries() {
  const domain = document.getElementById('ai-select-domain').value;
  const seniority = document.getElementById('ai-select-seniority').value;
  
  // Show Loading Mock
  const loading = document.getElementById('ai-loading');
  const suggestions = document.getElementById('ai-suggestions');
  loading.classList.remove('hidden');
  suggestions.classList.add('hidden');

  // Realistic AI Generation delay (800ms)
  setTimeout(() => {
    const outputs = constructDynamicAISummary(domain, seniority);
    
    document.getElementById('ai-text-option1').innerText = outputs[0];
    document.getElementById('ai-text-option2').innerText = outputs[1];
    document.getElementById('ai-text-option3').innerText = outputs[2];

    loading.classList.add('hidden');
    suggestions.classList.remove('hidden');
  }, 800);
}

function constructDynamicAISummary(domain, seniority) {
  // Phrase dictionary components
  const openings = {
    'frontend': [
      `Passionate and detail-driven ${seniority} Frontend Developer specializing in creating highly interactive user experiences.`,
      `Results-oriented ${seniority} UI Engineer with a deep focus on crafting elegant and performance-optimized web architectures.`,
      `Creative and analytical ${seniority} Front-End Developer expert at translating complex visuals into pixel-perfect responsive layouts.`
    ],
    'backend': [
      `Highly technical and dependable ${seniority} Backend Developer specialized in building robust REST/GraphQL APIs and server architecture.`,
      `Performance-driven ${seniority} Systems Engineer dedicated to engineering scalable backend logic and relational database schemas.`,
      `Innovative ${seniority} Server Developer experienced in handling high-volume microservice frameworks and high availability systems.`
    ],
    'fullstack': [
      `Versatile and results-driven ${seniority} Full-Stack Engineer with a solid foundation in building end-to-end cloud platforms.`,
      `Dynamic ${seniority} Developer bridging the gap between design systems and backend capabilities for massive scalable infrastructures.`,
      `Highly skilled ${seniority} Full-Stack Software Architect expert in optimizing full-lifecycle web architectures and collaborative pipelines.`
    ],
    'datascience': [
      `Analytical and inquisitive ${seniority} Data Scientist experienced in model engineering and big data analytical pipelines.`,
      `Results-oriented ${seniority} Machine Learning specialist with expert capability in translating datasets into core business intelligence.`,
      `Detail-driven ${seniority} quantitative researcher specialized in complex algorithms, predictive models, and big data dashboards.`
    ],
    'product': [
      `Strategic and user-centric ${seniority} Product Manager with a successful history of delivering highly commercial digital products.`,
      `Data-driven ${seniority} Product Strategist experienced in coordinating cross-functional engineering teams and scaling product roadmaps.`,
      `Agile-expert ${seniority} Product Owner dedicated to translating target user insights into beautiful scalable digital features.`
    ],
    'design': [
      `Empathetic and visual-expert ${seniority} UI/UX Designer dedicated to bridging usability, product strategies, and stunning aesthetics.`,
      `User-centric ${seniority} Product Designer focused on wireframing, high-fidelity prototypes, and comprehensive cross-platform systems.`,
      `Creative and detail-driven ${seniority} Visual Designer specializing in creating human-centered design systems and interactive journeys.`
    ],
    'marketing': [
      `Data-first and persuasive ${seniority} Growth Marketer specialized in multi-channel acquisition funnels and search optimization campaigns.`,
      `Results-driven ${seniority} SEO and Copywriting Director adept at scaling organic digital reaches and building authentic brand narratives.`,
      `Innovative ${seniority} Digital Marketing Specialist focusing on conversion optimization, paid media strategy, and precise audience segments.`
    ]
  };

  const cores = {
    'frontend': [
      "Expertise in React.js, modern CSS layout engines, and cross-browser accessibility compliance. Adept at cutting application bundles and latency.",
      "Proven history of leading modern component library redesigns, integrating design-system standards, and enhancing Lighthouse metrics.",
      "Adept at TypeScript, progressive web apps, and modern modular front-end setups. Excellent team communicator and problem solver."
    ],
    'backend': [
      "Expertise in Node.js, asynchronous database designs, Redis layers, and microservices orchestration. Highly proficient in testing practices.",
      "Strong background in cloud server administration, Postgres databases, and robust authentication mechanisms. Keeps safety at maximum priority.",
      "Proven at designing optimized queries, scaling data pipelines, and containerizing Node.js and Python micro-architectures."
    ],
    'fullstack': [
      "Adept in both modern React/TypeScript UI frameworks and scalable Node.js/Postgres API systems. Strong understanding of cloud-native designs.",
      "Specialized in full development cycles, serverless setups, robust relational architectures, and clean atomic design principles.",
      "Proficient in building fluid, secure, and accessible cloud environments with comprehensive unit and integration testing coverages."
    ],
    'datascience': [
      "Highly proficient in Python pipelines, advanced SQL analytics, pandas manipulation, and deploying neural models in production.",
      "Strong background in mathematical modeling, experimental validation designs, data preprocessing, and building interactive dashboard matrices.",
      "Experienced in predictive analytics, statistical inferences, cloud data Warehouses, and engineering clean model pipelines."
    ],
    'product': [
      "Skilled in Agile scrum environments, managing high-budget roadmaps, gathering metrics, and driving feature launches successfully.",
      "Proven track record of coordinating multi-functional designer and engineering sprints, minimizing technical debt, and maximizing user retention.",
      "Expert at defining core product KPIs, conducting market research, and transforming ambiguous ideas into strict functional specs."
    ],
    'design': [
      "Proficient in Figma design system management, visual user testing, mock prototyping, and conducting qualitative user research sessions.",
      "Expert at constructing responsive wireframes, mapping friction points in user flows, and conducting direct usability validation.",
      "Focused on atomic layout standards, modern mobile-first interfaces, and building smooth collaborative interactions with engineers."
    ],
    'marketing': [
      "Proficient in SEO architectures, scaling search rankings, optimizing paid-ad acquisition budgets, and constructing data-driven CRM campaigns.",
      "Expertise in analytics tracking, optimizing landing conversion metrics, constructing social funnels, and planning growth operations.",
      "Dedicated to growing organic click-through yields, performing high-fidelity search keyword audits, and tracking multi-channel attributions."
    ]
  };

  const closings = {
    'Junior': [
      "Eager to contribute fresh perspectives and technical skills to a highly collaborative and growth-focused environment.",
      "Highly motivated to leverage modern skills in a professional, fast-moving software engineering environment.",
      "Passionate about continuous learning and contributing directly to business objectives while building beautiful products."
    ],
    'Mid': [
      "Dedicated to scaling software performance, mentoring junior builders, and driving continuous process improvements.",
      "Proven ability to deliver complex projects on schedule while maintaining exceptionally clean code structures.",
      "Brings a balanced mix of technical leadership, business awareness, and strict visual aesthetics to development pipelines."
    ],
    'Senior': [
      "A proactive mentor with a strong focus on team cohesion, product alignment, and modern architecture scalability.",
      "Committed to leading engineering workflows, engineering solid frameworks, and delivering high ROI business products.",
      "Expert at helping enterprises bridge product gaps, scaling tech capabilities, and fostering exceptional technical standards."
    ],
    'Executive': [
      "An inspiring technology leader focused on fostering design systems, accelerating delivery lifecycles, and scaling product-led growth.",
      "Dedicated to transforming technological capabilities, building highly cohesive global engineering networks, and maximizing revenue strategies.",
      "Aligns technical decisions directly with broad corporate strategies to ensure bulletproof delivery, scale, and customer happiness."
    ]
  };

  // Generate 3 unique combinations
  const opList = openings[domain];
  const coList = cores[domain];
  const clList = closings[seniority];

  const opt1 = `${opList[0]} ${coList[0]} ${clList[0]}`;
  const opt2 = `${opList[1]} ${coList[1]} ${clList[1]}`;
  const opt3 = `${opList[2]} ${coList[2]} ${clList[2]}`;

  return [opt1, opt2, opt3];
}

function applySummary(optionNum) {
  const text = document.getElementById(`ai-text-option${optionNum}`).innerText;
  const textarea = document.getElementById('input-summary');
  textarea.value = text;
  resumeData.personal.summary = text;
  document.getElementById('summary-char-count').innerText = `${text.length} chars`;

  saveToLocalStorage();
  renderResume();
  updateATSScore();

  // Highlight successfully updated summary with brief animation
  textarea.classList.add('ring-2', 'ring-emerald-500');
  setTimeout(() => textarea.classList.remove('ring-2', 'ring-emerald-500'), 1500);
}

// ATS SCORE OPTIMIZATION CHECKER ENGINE
function updateATSScore() {
  let score = 30; // base score

  const hasSummary = (resumeData.personal.summary || '').trim().length > 15;
  const hasContact = (resumeData.personal.email || '').trim().length > 4 && 
                     (resumeData.personal.phone || '').trim().length > 4 &&
                     (resumeData.personal.location || '').trim().length > 4;
  
  // Experience Check
  let hasExp = false;
  let healthyExpBullets = false;
  if (resumeData.experience && resumeData.experience.length > 0) {
    const validExp = resumeData.experience.filter(item => (item.company || '').trim().length > 1 && (item.position || '').trim().length > 1);
    if (validExp.length > 0) {
      hasExp = true;
      // Check if description has content (bullets)
      const bullets = validExp.map(e => (e.description || '').trim()).filter(d => d.length > 20);
      if (bullets.length > 0) {
        healthyExpBullets = true;
      }
    }
  }

  // Education Check
  let hasEdu = false;
  if (resumeData.education && resumeData.education.length > 0) {
    const validEdu = resumeData.education.filter(item => (item.school || '').trim().length > 1 && (item.degree || '').trim().length > 1);
    if (validEdu.length > 0) {
      hasEdu = true;
    }
  }

  // Projects Check
  let hasProjects = false;
  if (resumeData.projects && resumeData.projects.length > 0) {
    const validProj = resumeData.projects.filter(item => (item.name || '').trim().length > 1);
    if (validProj.length > 0) {
      hasProjects = true;
    }
  }

  // Skills Check
  const skillsCount = resumeData.skills.length;

  // Add Scores
  if (hasSummary) score += 15;
  if (hasContact) score += 10;
  if (hasExp) score += 15;
  if (healthyExpBullets) score += 5;
  if (hasEdu) score += 15;
  if (hasProjects) score += 10;
  
  if (skillsCount >= 5) score += 15;
  else if (skillsCount >= 2) score += 10;
  else if (skillsCount >= 1) score += 5;

  // Limit max score
  score = Math.min(score, 100);

  // Update Score Circle and Text
  document.getElementById('score-text').innerText = `${score}%`;
  const ring = document.getElementById('score-ring');
  
  // stroke-dasharray is 163.3 (2 * PI * r) where r is 26
  const dashoffset = 163.3 - (163.3 * score) / 100;
  ring.style.strokeDashoffset = dashoffset;

  // Change Colors based on progress
  if (score < 50) {
    ring.setAttribute('stroke', '#f43f5e'); // Rose 500
    document.getElementById('badge-optimization').innerText = 'Needs Review';
    document.getElementById('badge-optimization').className = 'px-2 py-0.5 text-[10px] font-bold rounded bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400';
    document.getElementById('score-subtext').innerText = 'Include work history, academic degrees, and skills to boost optimization.';
  } else if (score < 80) {
    ring.setAttribute('stroke', '#f59e0b'); // Amber 500
    document.getElementById('badge-optimization').innerText = 'Improving';
    document.getElementById('badge-optimization').className = 'px-2 py-0.5 text-[10px] font-bold rounded bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400';
    document.getElementById('score-subtext').innerText = 'Add descriptions to your projects & expand on experiences for senior screening.';
  } else {
    ring.setAttribute('stroke', '#10b981'); // Emerald 500
    document.getElementById('badge-optimization').innerText = 'Optimized';
    document.getElementById('badge-optimization').className = 'px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400';
    document.getElementById('score-subtext').innerText = 'Excellent. Your resume is fully complete, detailed, and completely ATS-optimized!';
  }

  // Update Checklist Feedback Icons
  updateChecklistItem('chk-summary', hasSummary);
  updateChecklistItem('chk-experience', hasExp);
  updateChecklistItem('chk-education', hasEdu);
  updateChecklistItem('chk-skills', skillsCount >= 3);
}

function updateChecklistItem(elementId, isComplete) {
  const el = document.getElementById(elementId);
  if (!el) return;
  
  const label = el.querySelector('span');
  if (isComplete) {
    label.className = 'text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5';
    label.innerHTML = `<i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-500"></i> ${label.innerText.replace(/.*?(Summary Bio|Work History|Academic Details|Skills Keywords)/, '$1')}`;
  } else {
    label.className = 'text-slate-400 dark:text-slate-500 flex items-center gap-1.5';
    label.innerHTML = `<i data-lucide="circle-dashed" class="w-3.5 h-3.5 text-slate-300 dark:text-slate-700"></i> ${label.innerText.replace(/.*?(Summary Bio|Work History|Academic Details|Skills Keywords)/, '$1')}`;
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// THEME ACCENT PICKER
function setThemeAccent(hexColor, name) {
  themeAccent = hexColor;
  themeAccentName = name;
  
  // Set in resume print container CSS Variable
  const printContainer = document.getElementById('resume-container-print');
  if (printContainer) {
    printContainer.style.setProperty('--preview-accent', hexColor);
  }

  // Update Active Dot Borders
  const dots = document.querySelectorAll('.theme-accent-dot');
  dots.forEach(d => d.classList.remove('active'));
  
  const activeDot = document.getElementById(`accent-${name}`);
  if (activeDot) {
    activeDot.classList.add('active');
  }

  renderResume();
}

// CHANGE RESUME PREVIEW TYPOGRAPHY FONT FAMILY
function changeResumeFont() {
  const fontSelect = document.getElementById('select-font');
  const target = document.getElementById('resume-container-print');
  
  // Remove existing fonts
  target.classList.remove('font-sans', 'font-serif', 'font-display', 'font-mono');
  
  // Add selected
  selectedFont = fontSelect.value;
  target.classList.add(selectedFont);
}

// SAMPLE DATA LOADING FUNCTION
function loadSampleData() {
  resumeData = {
    personal: {
      name: "Alex Morgan",
      title: "Senior Full-Stack Developer",
      email: "alex.morgan@gmail.com",
      phone: "+1 (555) 349-2018",
      location: "San Francisco, CA",
      website: "https://alexmorgan.dev",
      linkedin: "linkedin.com/in/alexmorgan",
      github: "github.com/alexmorgan",
      summary: "Innovative and results-driven Senior Full-Stack Engineer with over 7 years of expertise in designing, building, and deploying scalable web architectures. Specialized in React.js, Node.js, and cloud systems, with a passion for optimizing performance and building accessible user-centric platforms. Proven track record of leading cross-functional teams and translating complex business requirements into clean, high-impact technical solutions."
    },
    experience: [
      {
        company: "TechCorp Solutions",
        position: "Lead Full-Stack Developer",
        dates: "2022 - Present",
        location: "San Francisco, CA",
        description: "• Architected and engineered a scalable enterprise React web application, boosting customer checkout conversions by 24%.\n• Spearheaded high-velocity migration to Node.js backend microservices, boosting API response speeds by 35%.\n• Led, coached, and mentored a team of 6 engineers using Agile methodology practices.\n• Integrated headless Stripe checkout flows with full analytics tracing setups."
      },
      {
        company: "InnovateLabs Inc",
        position: "Software Engineer II",
        dates: "2019 - 2022",
        location: "Austin, TX",
        description: "• Maintained core React dashboard architectures, ensuring an overall crash-free rate of 99.9%.\n• Sliced search queries times by 45% through implementation of Redis caching tiers."
      }
    ],
    education: [
      {
        school: "University of California, Berkeley",
        degree: "B.S. in Computer Science",
        dates: "2015 - 2019",
        grade: "GPA 3.82/4.00, Honors",
        description: "Focus fields: Advanced Web Design, Relational Database Architectures, and Computer Vision models."
      }
    ],
    projects: [
      {
        name: "ResumAI SaaS Engine",
        tech: "React, Node.js, TailwindCSS",
        link: "https://github.com/alexmorgan/resumai",
        date: "2024",
        description: "• Developed a fully responsive offline-first resume design panel with interactive canvas rendering modules.\n• Standardized custom PDF exports avoiding bloated third party service calls."
      },
      {
        name: "Docker Container Monitor",
        tech: "Go, Prometheus, Grafana",
        link: "https://github.com/alexmorgan/monitor",
        date: "2023",
        description: "• Engineered daemon metrics system handling up to 50k telemetry metrics with sub-second polling speeds."
      }
    ],
    skills: ["HTML5", "CSS3", "JavaScript", "TypeScript", "React.js", "Node.js", "Express.js", "Tailwind CSS", "PostgreSQL", "AWS", "Docker", "Git", "REST APIs", "System Design"],
    certifications: [
      {
        name: "AWS Certified Solutions Architect",
        authority: "Amazon Web Services (AWS)",
        date: "2024"
      },
      {
        name: "Certified ScrumMaster (CSM)",
        authority: "Scrum Alliance",
        date: "2023"
      }
    ]
  };

  populateFormFromState();
  updateSkillsUI();
  updateRecommendedSkills();
  renderResume();
  updateATSScore();

  // Switch to personal tab first to see changes
  switchTab('personal');
}

function clearResumeData() {
  if (confirm("Are you sure you want to reset your workspace? Your current details will be erased.")) {
    loadEmptyState();
  }
}

// RESUME PREVIEW TEMPLATE RENDERING MATRIX
function renderResume() {
  const target = document.getElementById('dynamic-resume-target');
  currentTemplate = document.getElementById('select-template').value;
  
  // Guard check: is anything typed at least?
  const hasContent = resumeData.personal.name || resumeData.personal.title || resumeData.personal.summary || 
                    resumeData.experience.length > 0 || resumeData.education.length > 0;
  
  if (!hasContent) {
    target.innerHTML = `
      <div class="flex flex-col items-center justify-center py-32 text-center text-slate-400">
        <i data-lucide="file-text" class="w-16 h-16 stroke-1 text-slate-300 mb-4 animate-pulse"></i>
        <p class="font-semibold text-slate-500">Your Resume Preview is Empty</p>
        <p class="text-xs text-slate-400 max-w-xs mt-1">Begin typing your professional details in the left workspace or click 'Load Sample' to inspect instant mock content.</p>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    return;
  }

  if (currentTemplate === 'minimal') {
    renderMinimalTemplate(target);
  } else if (currentTemplate === 'creative') {
    renderCreativeTemplate(target);
  } else if (currentTemplate === 'executive') {
    renderExecutiveTemplate(target);
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// TEMPLATE 1: MINIMALIST (Clean modern grid)
function renderMinimalTemplate(target) {
  const p = resumeData.personal;
  
  // Format contacts list
  const contactItems = [];
  if (p.email) contactItems.push(`<span class="flex items-center gap-1"><i data-lucide="mail" class="w-3.5 h-3.5"></i>${p.email}</span>`);
  if (p.phone) contactItems.push(`<span class="flex items-center gap-1"><i data-lucide="phone" class="w-3.5 h-3.5"></i>${p.phone}</span>`);
  if (p.location) contactItems.push(`<span class="flex items-center gap-1"><i data-lucide="map-pin" class="w-3.5 h-3.5"></i>${p.location}</span>`);
  if (p.website) contactItems.push(`<span class="flex items-center gap-1"><i data-lucide="globe" class="w-3.5 h-3.5"></i>${p.website.replace(/^https?:\/\//, '')}</span>`);
  if (p.linkedin) contactItems.push(`<span class="flex items-center gap-1"><i data-lucide="linkedin" class="w-3.5 h-3.5"></i>${p.linkedin}</span>`);
  if (p.github) contactItems.push(`<span class="flex items-center gap-1"><i data-lucide="github" class="w-3.5 h-3.5"></i>${p.github}</span>`);

  const contactHTML = contactItems.length > 0 
    ? `<div class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 font-medium mt-3 border-t border-slate-100 pt-3">${contactItems.join('')}</div>`
    : '';

  // Summary
  const summaryHTML = p.summary 
    ? `<div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Professional Summary</h3>
        <div class="section-title-line"></div>
        <p class="text-xs text-slate-600 leading-relaxed text-justify">${p.summary}</p>
       </div>`
    : '';

  // Experience
  let expHTML = '';
  const validExp = resumeData.experience.filter(e => e.company || e.position);
  if (validExp.length > 0) {
    const items = validExp.map(item => {
      const bulletPoints = (item.description || '').split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0)
        .map(b => `<li class="bullet-item text-xs text-slate-600 leading-relaxed pl-4 mb-1 text-left">${b.replace(/^•\s*/, '')}</li>`)
        .join('');

      return `
        <div class="mb-4">
          <div class="flex flex-wrap justify-between items-baseline mb-1">
            <h4 class="text-xs font-bold text-slate-800">${item.position || 'Job Position'}</h4>
            <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.dates || ''}</span>
          </div>
          <div class="flex justify-between text-xs text-slate-500 font-medium mb-2">
            <span>${item.company || 'Company'}</span>
            <span class="italic text-[11px]">${item.location || ''}</span>
          </div>
          ${bulletPoints ? `<ul class="list-none space-y-0.5">${bulletPoints}</ul>` : ''}
        </div>
      `;
    }).join('');

    expHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Work Experience</h3>
        <div class="section-title-line"></div>
        <div class="space-y-4">${items}</div>
      </div>
    `;
  }

  // Education
  let eduHTML = '';
  const validEdu = resumeData.education.filter(e => e.school || e.degree);
  if (validEdu.length > 0) {
    const items = validEdu.map(item => `
      <div class="mb-3">
        <div class="flex justify-between items-baseline">
          <h4 class="text-xs font-bold text-slate-800">${item.degree || 'Degree'}</h4>
          <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.dates || ''}</span>
        </div>
        <div class="flex justify-between text-xs text-slate-500 font-medium">
          <span>${item.school || 'University'}</span>
          <span class="text-[11px] font-semibold">${item.grade || ''}</span>
        </div>
        ${item.description ? `<p class="text-[11px] text-slate-500 mt-1 leading-relaxed text-left">${item.description}</p>` : ''}
      </div>
    `).join('');

    eduHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Education</h3>
        <div class="section-title-line"></div>
        <div class="space-y-3">${items}</div>
      </div>
    `;
  }

  // Projects
  let projHTML = '';
  const validProj = resumeData.projects.filter(p => p.name);
  if (validProj.length > 0) {
    const items = validProj.map(item => {
      const bullets = (item.description || '').split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0)
        .map(b => `<li class="bullet-item text-xs text-slate-600 pl-4 leading-relaxed">${b.replace(/^•\s*/, '')}</li>`)
        .join('');

      return `
        <div class="mb-3">
          <div class="flex justify-between items-baseline mb-1">
            <h4 class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              ${item.name}
              ${item.link ? `<span class="text-[10px] text-slate-400 font-normal hover:underline flex items-center gap-0.5"><i data-lucide="external-link" class="w-2.5 h-2.5"></i>Link</span>` : ''}
            </h4>
            <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.date || ''}</span>
          </div>
          <p class="text-[11px] text-slate-400 font-semibold uppercase tracking-wider mb-1.5">${item.tech || ''}</p>
          ${bullets ? `<ul class="list-none space-y-0.5">${bullets}</ul>` : ''}
        </div>
      `;
    }).join('');

    projHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Key Projects</h3>
        <div class="section-title-line"></div>
        <div class="space-y-3">${items}</div>
      </div>
    `;
  }

  // Skills
  let skillsHTML = '';
  if (resumeData.skills.length > 0) {
    const badges = resumeData.skills.map(s => `<span class="px-2 py-0.5 bg-slate-100 rounded text-slate-700 text-xs font-medium">${s}</span>`).join('');
    skillsHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Skills Index</h3>
        <div class="section-title-line"></div>
        <div class="flex flex-wrap gap-1.5">${badges}</div>
      </div>
    `;
  }

  // Certifications
  let certsHTML = '';
  const validCerts = resumeData.certifications.filter(c => c.name);
  if (validCerts.length > 0) {
    const list = validCerts.map(c => `
      <div class="flex justify-between items-baseline text-xs mb-1">
        <div>
          <span class="font-bold text-slate-800">${c.name}</span>
          <span class="text-slate-400 mx-1">•</span>
          <span class="text-slate-500 font-medium">${c.authority || ''}</span>
        </div>
        <span class="text-[10px] font-semibold text-slate-400 font-mono">${c.date || ''}</span>
      </div>
    `).join('');

    certsHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Certifications</h3>
        <div class="section-title-line"></div>
        <div class="space-y-1.5">${list}</div>
      </div>
    `;
  }

  // Assemble
  target.innerHTML = `
    <div class="animate-fade-in text-left">
      <!-- HEADER -->
      <div class="flex flex-col">
        <h1 class="text-3xl font-extrabold tracking-tight text-slate-900">${p.name || 'Your Full Name'}</h1>
        <h2 class="text-sm font-bold uppercase tracking-wider mt-1" style="color: var(--preview-accent)">${p.title || 'Your Target Role'}</h2>
        ${contactHTML}
      </div>

      <!-- MAIN SUMMARY -->
      ${summaryHTML}

      <!-- EXPERIENCE -->
      ${expHTML}

      <!-- EDUCATION -->
      ${eduHTML}

      <!-- PROJECTS -->
      ${projHTML}

      <!-- SKILLS -->
      ${skillsHTML}

      <!-- CERTS -->
      ${certsHTML}
    </div>
  `;
}

// TEMPLATE 2: CREATIVE (Dynamic Split Sidebar)
function renderCreativeTemplate(target) {
  const p = resumeData.personal;

  // Format Contacts for Left Column
  const contactHTML = `
    <div class="space-y-2 text-slate-200">
      <h3 class="text-xs font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1.5 mb-3">Contact</h3>
      ${p.email ? `<div class="flex items-center gap-2 text-xs"><i data-lucide="mail" class="w-3.5 h-3.5 opacity-80"></i><span class="break-all">${p.email}</span></div>` : ''}
      ${p.phone ? `<div class="flex items-center gap-2 text-xs"><i data-lucide="phone" class="w-3.5 h-3.5 opacity-80"></i><span>${p.phone}</span></div>` : ''}
      ${p.location ? `<div class="flex items-center gap-2 text-xs"><i data-lucide="map-pin" class="w-3.5 h-3.5 opacity-80"></i><span>${p.location}</span></div>` : ''}
      ${p.website ? `<div class="flex items-center gap-2 text-xs"><i data-lucide="globe" class="w-3.5 h-3.5 opacity-80"></i><span class="break-all">${p.website.replace(/^https?:\/\//, '')}</span></div>` : ''}
      ${p.linkedin ? `<div class="flex items-center gap-2 text-xs"><i data-lucide="linkedin" class="w-3.5 h-3.5 opacity-80"></i><span class="break-all">${p.linkedin}</span></div>` : ''}
      ${p.github ? `<div class="flex items-center gap-2 text-xs"><i data-lucide="github" class="w-3.5 h-3.5 opacity-80"></i><span class="break-all">${p.github}</span></div>` : ''}
    </div>
  `;

  // Skills as White Badges on Left
  let skillsHTML = '';
  if (resumeData.skills.length > 0) {
    const badges = resumeData.skills.map(s => `<span class="px-2 py-0.5 bg-white/10 hover:bg-white/15 transition-colors border border-white/10 rounded text-slate-100 text-[11px] font-medium whitespace-nowrap">${s}</span>`).join('');
    skillsHTML = `
      <div class="space-y-2 mt-6">
        <h3 class="text-xs font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1.5 mb-3">Skills</h3>
        <div class="flex flex-wrap gap-1.5">${badges}</div>
      </div>
    `;
  }

  // Certifications list in Left Column
  let certsLeftHTML = '';
  const validCerts = resumeData.certifications.filter(c => c.name);
  if (validCerts.length > 0) {
    const list = validCerts.map(c => `
      <div class="text-xs text-slate-200">
        <div class="font-bold text-white">${c.name}</div>
        <div class="opacity-80 mt-0.5">${c.authority || ''}</div>
        <div class="text-[10px] opacity-60 mt-0.5 font-mono">${c.date || ''}</div>
      </div>
    `).join('');

    certsLeftHTML = `
      <div class="space-y-2 mt-6">
        <h3 class="text-xs font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1.5 mb-3">Certifications</h3>
        <div class="space-y-3">${list}</div>
      </div>
    `;
  }

  // Left Column Complete HTML
  const leftColumnHTML = `
    <div class="col-span-4 p-6 text-white space-y-6 flex flex-col h-full select-text rounded-l-lg" style="background-color: var(--preview-accent)">
      <div class="flex flex-col items-center text-center py-4 border-b border-white/10 mb-2">
        <div class="w-16 h-16 rounded-full bg-white/10 border-2 border-white/30 flex items-center justify-center text-white font-extrabold text-2xl tracking-wider uppercase mb-3">
          ${p.name ? p.name.split(' ').map(n=>n[0]).join('').substring(0,2) : 'A'}
        </div>
        <h2 class="font-bold text-base tracking-tight">${p.name || 'Your Full Name'}</h2>
        <span class="text-[11px] font-bold uppercase tracking-wider opacity-90 mt-1">${p.title || 'Target Role'}</span>
      </div>
      ${contactHTML}
      ${skillsHTML}
      ${certsLeftHTML}
    </div>
  `;

  // Right Column Content Summary
  const summaryHTML = p.summary 
    ? `<div class="mb-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Professional Summary</h3>
        <div class="section-title-line"></div>
        <p class="text-xs text-slate-600 leading-relaxed text-justify">${p.summary}</p>
       </div>`
    : '';

  // Experience
  let expHTML = '';
  const validExp = resumeData.experience.filter(e => e.company || e.position);
  if (validExp.length > 0) {
    const items = validExp.map(item => {
      const bullets = (item.description || '').split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0)
        .map(b => `<li class="bullet-item text-xs text-slate-600 leading-relaxed pl-4 mb-1 text-left">${b.replace(/^•\s*/, '')}</li>`)
        .join('');

      return `
        <div class="mb-4">
          <div class="flex justify-between items-baseline mb-1">
            <h4 class="text-xs font-bold text-slate-800">${item.position || 'Job Role'}</h4>
            <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.dates || ''}</span>
          </div>
          <div class="flex justify-between text-xs text-slate-500 font-medium mb-2">
            <span class="font-bold">${item.company || 'Company'}</span>
            <span class="italic text-[11px]">${item.location || ''}</span>
          </div>
          ${bullets ? `<ul class="list-none space-y-0.5">${bullets}</ul>` : ''}
        </div>
      `;
    }).join('');

    expHTML = `
      <div class="mb-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Work Experience</h3>
        <div class="section-title-line"></div>
        <div class="space-y-4">${items}</div>
      </div>
    `;
  }

  // Education
  let eduHTML = '';
  const validEdu = resumeData.education.filter(e => e.school || e.degree);
  if (validEdu.length > 0) {
    const items = validEdu.map(item => `
      <div class="mb-3">
        <div class="flex justify-between items-baseline">
          <h4 class="text-xs font-bold text-slate-800">${item.degree || 'Degree'}</h4>
          <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.dates || ''}</span>
        </div>
        <div class="flex justify-between text-xs text-slate-500 font-medium">
          <span>${item.school || 'University'}</span>
          <span class="text-[11px] font-semibold">${item.grade || ''}</span>
        </div>
        ${item.description ? `<p class="text-[11px] text-slate-500 mt-1 leading-relaxed text-left">${item.description}</p>` : ''}
      </div>
    `).join('');

    eduHTML = `
      <div class="mb-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Academic History</h3>
        <div class="section-title-line"></div>
        <div class="space-y-3">${items}</div>
      </div>
    `;
  }

  // Projects
  let projHTML = '';
  const validProj = resumeData.projects.filter(p => p.name);
  if (validProj.length > 0) {
    const items = validProj.map(item => {
      const bullets = (item.description || '').split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0)
        .map(b => `<li class="bullet-item text-xs text-slate-600 pl-4 leading-relaxed">${b.replace(/^•\s*/, '')}</li>`)
        .join('');

      return `
        <div class="mb-3">
          <div class="flex justify-between items-baseline mb-1">
            <h4 class="text-xs font-bold text-slate-800 flex items-center gap-1">
              ${item.name}
            </h4>
            <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.date || ''}</span>
          </div>
          <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">${item.tech || ''}</p>
          ${bullets ? `<ul class="list-none space-y-0.5">${bullets}</ul>` : ''}
        </div>
      `;
    }).join('');

    projHTML = `
      <div class="mb-4">
        <h3 class="text-[11px] font-bold tracking-wider uppercase" style="color: var(--preview-accent)">Key Projects</h3>
        <div class="section-title-line"></div>
        <div class="space-y-3">${items}</div>
      </div>
    `;
  }

  // Right Column Complete HTML
  const rightColumnHTML = `
    <div class="col-span-8 p-6 text-left select-text">
      ${summaryHTML}
      ${expHTML}
      ${eduHTML}
      ${projHTML}
    </div>
  `;

  // Assemble Left and Right columns into main parent grid container
  target.innerHTML = `
    <div class="grid grid-cols-12 min-h-[285mm] border border-slate-100 rounded-lg shadow-inner animate-fade-in -mx-10 -my-10">
      ${leftColumnHTML}
      ${rightColumnHTML}
    </div>
  `;
}

// TEMPLATE 3: EXECUTIVE (Serif typography traditional centered)
function renderExecutiveTemplate(target) {
  const p = resumeData.personal;

  // Header Centered Info
  const contactsList = [];
  if (p.email) contactsList.push(`<span>${p.email}</span>`);
  if (p.phone) contactsList.push(`<span>${p.phone}</span>`);
  if (p.location) contactsList.push(`<span>${p.location}</span>`);
  if (p.website) contactsList.push(`<span>${p.website.replace(/^https?:\/\//, '')}</span>`);
  if (p.linkedin) contactsList.push(`<span>${p.linkedin}</span>`);
  if (p.github) contactsList.push(`<span>${p.github}</span>`);

  const contactCenteredHTML = contactsList.length > 0
    ? `<div class="flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-medium italic mt-2.5">
        ${contactsList.join('<span class="text-slate-300 font-normal">|</span>')}
       </div>`
    : '';

  // Professional Summary
  const summaryHTML = p.summary
    ? `<div class="mt-5 text-center">
        <h3 class="text-[11px] font-bold tracking-wider uppercase text-slate-800" style="color: var(--preview-accent)">Executive Profile</h3>
        <div class="h-px bg-slate-200 w-full mt-1.5 mb-2.5"></div>
        <p class="text-xs text-slate-600 leading-relaxed text-justify italic">${p.summary}</p>
       </div>`
    : '';

  // Experience (Aligned Left with bold headers)
  let expHTML = '';
  const validExp = resumeData.experience.filter(e => e.company || e.position);
  if (validExp.length > 0) {
    const items = validExp.map(item => {
      const bullets = (item.description || '').split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0)
        .map(b => `<li class="bullet-item text-xs text-slate-600 leading-relaxed pl-4 mb-0.5 text-left">${b.replace(/^•\s*/, '')}</li>`)
        .join('');

      return `
        <div class="mb-4">
          <div class="flex justify-between items-baseline">
            <h4 class="text-xs font-bold text-slate-900">${item.position || 'Position'}</h4>
            <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.dates || ''}</span>
          </div>
          <div class="flex justify-between text-[11px] text-slate-500 font-semibold mb-2">
            <span>${item.company || 'Company'}</span>
            <span class="italic text-[10px]">${item.location || ''}</span>
          </div>
          ${bullets ? `<ul class="list-none space-y-0.5">${bullets}</ul>` : ''}
        </div>
      `;
    }).join('');

    expHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase text-slate-800 text-center" style="color: var(--preview-accent)">Work History</h3>
        <div class="h-px bg-slate-200 w-full mt-1.5 mb-2.5"></div>
        <div class="space-y-4">${items}</div>
      </div>
    `;
  }

  // Education
  let eduHTML = '';
  const validEdu = resumeData.education.filter(e => e.school || e.degree);
  if (validEdu.length > 0) {
    const items = validEdu.map(item => `
      <div class="mb-2">
        <div class="flex justify-between items-baseline">
          <h4 class="text-xs font-bold text-slate-900">${item.degree || 'Degree'}</h4>
          <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.dates || ''}</span>
        </div>
        <div class="flex justify-between text-[11px] text-slate-500 font-medium">
          <span>${item.school || 'University'}</span>
          <span class="text-[11px] font-semibold">${item.grade || ''}</span>
        </div>
        ${item.description ? `<p class="text-[11px] text-slate-500 mt-1 leading-relaxed text-left">${item.description}</p>` : ''}
      </div>
    `).join('');

    eduHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase text-slate-800 text-center" style="color: var(--preview-accent)">Education</h3>
        <div class="h-px bg-slate-200 w-full mt-1.5 mb-2.5"></div>
        <div class="space-y-3">${items}</div>
      </div>
    `;
  }

  // Projects
  let projHTML = '';
  const validProj = resumeData.projects.filter(p => p.name);
  if (validProj.length > 0) {
    const items = validProj.map(item => {
      const bullets = (item.description || '').split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0)
        .map(b => `<li class="bullet-item text-xs text-slate-600 pl-4 leading-relaxed">${b.replace(/^•\s*/, '')}</li>`)
        .join('');

      return `
        <div class="mb-3">
          <div class="flex justify-between items-baseline">
            <h4 class="text-xs font-bold text-slate-900">${item.name}</h4>
            <span class="text-[11px] font-semibold text-slate-400 font-mono">${item.date || ''}</span>
          </div>
          <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1.5">${item.tech || ''}</p>
          ${bullets ? `<ul class="list-none space-y-0.5">${bullets}</ul>` : ''}
        </div>
      `;
    }).join('');

    projHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase text-slate-800 text-center" style="color: var(--preview-accent)">Key Projects</h3>
        <div class="h-px bg-slate-200 w-full mt-1.5 mb-2.5"></div>
        <div class="space-y-3">${items}</div>
      </div>
    `;
  }

  // Skills
  let skillsHTML = '';
  if (resumeData.skills.length > 0) {
    const skillList = resumeData.skills.join('  •  ');
    skillsHTML = `
      <div class="mt-6 text-center">
        <h3 class="text-[11px] font-bold tracking-wider uppercase text-slate-800" style="color: var(--preview-accent)">Core Competencies</h3>
        <div class="h-px bg-slate-200 w-full mt-1.5 mb-2.5"></div>
        <p class="text-xs text-slate-700 leading-relaxed font-semibold italic px-4">${skillList}</p>
      </div>
    `;
  }

  // Certifications
  let certsHTML = '';
  const validCerts = resumeData.certifications.filter(c => c.name);
  if (validCerts.length > 0) {
    const list = validCerts.map(c => `
      <div class="flex justify-between items-baseline text-xs mb-1">
        <div>
          <span class="font-bold text-slate-900">${c.name}</span>
          <span class="text-slate-400 mx-1">/</span>
          <span class="text-slate-500 font-medium">${c.authority || ''}</span>
        </div>
        <span class="text-[10px] font-semibold text-slate-400 font-mono">${c.date || ''}</span>
      </div>
    `).join('');

    certsHTML = `
      <div class="mt-6">
        <h3 class="text-[11px] font-bold tracking-wider uppercase text-slate-800 text-center" style="color: var(--preview-accent)">Certifications</h3>
        <div class="h-px bg-slate-200 w-full mt-1.5 mb-2.5"></div>
        <div class="space-y-1.5">${list}</div>
      </div>
    `;
  }

  // Assemble centered serif body layout
  target.innerHTML = `
    <div class="animate-fade-in text-center font-serif">
      <!-- HEADER -->
      <div class="flex flex-col items-center">
        <h1 class="text-3xl font-extrabold tracking-wide text-slate-900 font-serif leading-none">${p.name || 'Your Full Name'}</h1>
        <h2 class="text-[11px] font-bold uppercase tracking-widest mt-2 bg-slate-100 dark:bg-slate-800/40 px-3 py-1 rounded" style="color: var(--preview-accent)">${p.title || 'Target Role'}</h2>
        ${contactCenteredHTML}
      </div>

      <!-- MAIN SUMMARY -->
      ${summaryHTML}

      <!-- WORK HISTORY -->
      ${expHTML}

      <!-- EDUCATION -->
      ${eduHTML}

      <!-- PROJECTS -->
      ${projHTML}

      <!-- SKILLS -->
      ${skillsHTML}

      <!-- CERTS -->
      ${certsHTML}
    </div>
  `;
}

// TOGGLE VIEW ON MOBILE DEVICES (Form vs Preview)
let showMobilePreview = false;
function toggleMobileView() {
  const panelEditor = document.querySelector('#view-editor > section:first-of-type');
  const panelPreview = document.querySelector('#view-editor > section:last-of-type');
  const eyeIcon = document.getElementById('mobile-eye-icon');
  const editIcon = document.getElementById('mobile-edit-icon');

  showMobilePreview = !showMobilePreview;

  if (showMobilePreview) {
    // Show Preview Section
    panelEditor.classList.add('hidden');
    panelEditor.classList.remove('w-full');
    panelPreview.classList.remove('hidden');
    panelPreview.classList.add('w-full');

    eyeIcon.classList.add('hidden');
    editIcon.classList.remove('hidden');
  } else {
    // Show Form Editor Section
    panelEditor.classList.remove('hidden');
    panelEditor.classList.add('w-full');
    panelPreview.classList.add('hidden');
    panelPreview.classList.remove('w-full');

    eyeIcon.classList.remove('hidden');
    editIcon.classList.add('hidden');
  }
}

// CLIENT-SIDE PDF COMPILER EXPORT (html2pdf.js)
function downloadPDF() {
  const element = document.getElementById('resume-container-print');
  const personalName = resumeData.personal.name || 'My';
  const cleanName = personalName.trim().replace(/\s+/g, '_');
  
  // Create optimization config for html2pdf
  const opt = {
    margin: 0, // Zero outer margins to let element dimensions fully occupy target
    filename: `${cleanName}_AI_Resume.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true,
      letterRendering: true
    },
    jsPDF: { 
      unit: 'mm', 
      format: 'a4', 
      orientation: 'portrait' 
    }
  };

  // Temporarily adjust scale and overflow values during compilation to avoid cuts
  const originTransform = element.style.transform;
  element.style.transform = 'none';

  // Run html2pdf compiler promise chain
  html2pdf().set(opt).from(element).save().then(() => {
    // Restore layout styles post-compile
    element.style.transform = originTransform;
  }).catch(err => {
    console.error('PDF compiling failed', err);
    alert('PDF compilation failed. Please use "Print -> Save as PDF" as a high-fidelity backup.');
  });
}

// NATIVE BROWSER PRINT TRIGGER
function printResume() {
  window.print();
}
