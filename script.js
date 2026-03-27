/* ==========================================================
   Startup Planner — Script complet v2
   - IA Claude intégrée directement (Anthropic API)
   - Dashboard avec stats
   - Gestion projets (bugs corrigés)
   - Import / Export JSON
   - Historique des simulations
   - Toasts, dark/light mode, sidebar mobile
========================================================== */

// ─── STATE ───────────────────────────────────────────────
let projects = [];
let simulations = [];
let editingIndex = null;
let currentLastPlanHtml = '';

// ─── INIT ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadStorage();
  loadTheme();
  initNav();
  initProjectForm();
  initSimulatorForm();
  initSearch();
  renderDashboard();
  renderProjects();
  renderHistory();
  setCurrentDate();
});

// ─── STORAGE ──────────────────────────────────────────────
function loadStorage() {
  try {
    projects    = JSON.parse(localStorage.getItem('sp_projects'))    || [];
    simulations = JSON.parse(localStorage.getItem('sp_simulations')) || [];
  } catch(e) {
    projects = []; simulations = [];
  }
}
function saveProjects()    { localStorage.setItem('sp_projects', JSON.stringify(projects)); }
function saveSimulations() { localStorage.setItem('sp_simulations', JSON.stringify(simulations)); }

// ─── UTILS ────────────────────────────────────────────────
function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function formatFCFA(n) {
  return Number(Math.round(n)).toLocaleString('fr-FR') + ' FCFA';
}
function setCurrentDate() {
  const el = document.getElementById('currentDate');
  if (el) el.textContent = new Date().toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
}

// ─── TOAST ────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i><span>${escHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ─── THEME ────────────────────────────────────────────────
function loadTheme() {
  const saved = localStorage.getItem('sp_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeBtn(saved);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('sp_theme', next);
  updateThemeBtn(next);
}
function updateThemeBtn(theme) {
  const icon  = document.getElementById('themeIcon');
  const label = document.getElementById('themeLabel');
  if (icon)  icon.className  = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  if (label) label.textContent = theme === 'dark' ? 'Mode Clair' : 'Mode Sombre';
}

// ─── SIDEBAR MOBILE ───────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ─── NAVIGATION ───────────────────────────────────────────
function initNav() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      switchTab(tab);
      // Close sidebar on mobile
      document.getElementById('sidebar').classList.remove('open');
    });
  });
}
function switchTab(tab) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const panel = document.getElementById(`tab-${tab}`);
  if (panel) panel.classList.add('active');
  const btn = document.querySelector(`.nav-item[data-tab="${tab}"]`);
  if (btn) btn.classList.add('active');
  const titles = { dashboard: 'Dashboard', projects: 'Mes Projets', simulator: 'Simulateur IA', history: 'Historique' };
  const topbar = document.getElementById('topbarTitle');
  if (topbar) topbar.textContent = titles[tab] || '';
}

// ─── DASHBOARD ────────────────────────────────────────────
function renderDashboard() {
  const total    = projects.length;
  const ideas    = projects.filter(p => p.category === 'Idée').length;
  const dev      = projects.filter(p => p.category === 'En développement').length;
  const launched = projects.filter(p => p.category === 'Lancé').length;

  setText('statTotal',    total);
  setText('statIdea',     ideas);
  setText('statDev',      dev);
  setText('statLaunched', launched);
  setText('statSims',     simulations.length);

  renderRecentProjects();
}
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
function renderRecentProjects() {
  const container = document.getElementById('recentProjectsList');
  if (!container) return;
  const recent = [...projects].slice(-5).reverse();
  if (!recent.length) {
    container.innerHTML = '<p style="color:var(--text-dim);font-size:14px;text-align:center;padding:20px">Aucun projet encore — <button class="btn-ghost" onclick="switchTab(\'projects\')">Ajouter le premier</button></p>';
    return;
  }
  const colorMap = { 'Idée': '#f97316', 'En développement': '#06b6d4', 'Lancé': '#10b981' };
  container.innerHTML = recent.map(p => `
    <div class="recent-item">
      <div class="recent-dot" style="background:${colorMap[p.category] || '#6c63ff'}"></div>
      <span class="recent-name">${escHtml(p.name)}</span>
      <span class="recent-cat">${escHtml(p.category)}</span>
    </div>
  `).join('');
}

// ─── PROJECT FORM ─────────────────────────────────────────
function initProjectForm() {
  const form = document.getElementById('projectForm');
  if (!form) return;
  form.addEventListener('submit', handleProjectSubmit);
}

function handleProjectSubmit(e) {
  e.preventDefault();
  const name     = document.getElementById('projectName').value.trim();
  const desc     = document.getElementById('projectDesc').value.trim();
  const category = document.getElementById('projectCategory').value;

  if (!name || !desc) { showToast('Remplis tous les champs obligatoires.', 'error'); return; }

  if (editingIndex !== null) {
    projects[editingIndex] = { name, desc, category, updatedAt: new Date().toISOString() };
    saveProjects();
    showToast('Projet mis à jour !', 'success');
    cancelEdit();
  } else {
    projects.push({ name, desc, category, createdAt: new Date().toISOString() });
    saveProjects();
    showToast('Projet ajouté !', 'success');
    e.target.reset();
  }

  renderProjects();
  renderDashboard();
}

function editProject(index) {
  const project = projects[index];
  if (!project) return;
  editingIndex = index;

  document.getElementById('projectName').value     = project.name;
  document.getElementById('projectDesc').value     = project.desc;
  document.getElementById('projectCategory').value = project.category || 'Idée';

  document.getElementById('formTitle').innerHTML   = '<i class="fas fa-pen"></i> Modifier le projet';
  document.getElementById('projectSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Mettre à jour';
  document.getElementById('cancelEditBtn').style.display = 'inline-flex';

  document.getElementById('projectFormCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEdit() {
  editingIndex = null;
  document.getElementById('projectForm').reset();
  document.getElementById('formTitle').innerHTML   = '<i class="fas fa-plus-circle"></i> Nouveau projet';
  document.getElementById('projectSubmitBtn').innerHTML = '<i class="fas fa-plus"></i> Ajouter le projet';
  document.getElementById('cancelEditBtn').style.display = 'none';
}

function deleteProject(index) {
  if (!confirm(`Supprimer "${projects[index]?.name}" ?`)) return;
  projects.splice(index, 1);
  saveProjects();
  renderProjects();
  renderDashboard();
  showToast('Projet supprimé.', 'info');
}

// ─── RENDER PROJECTS ──────────────────────────────────────
function renderProjects() {
  const query    = (document.getElementById('searchInput')?.value || '').toLowerCase();
  const category = document.getElementById('filterCategory')?.value || '';

  let filtered = projects.filter((p, i) => {
    const matchSearch = p.name.toLowerCase().includes(query) || p.desc.toLowerCase().includes(query);
    const matchCat    = !category || p.category === category;
    return matchSearch && matchCat;
  });

  const list      = document.getElementById('projectList');
  const empty     = document.getElementById('emptyState');
  if (!list) return;

  list.innerHTML = '';

  if (!filtered.length) {
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  // Build real index map: filtered item -> original projects index
  const indexMap = filtered.map(fp => projects.indexOf(fp));

  filtered.forEach((project, fi) => {
    const realIndex = indexMap[fi];
    const catClass  = project.category === 'Idée' ? 'idee' : project.category === 'En développement' ? 'dev' : 'lance';
    const catEmoji  = project.category === 'Idée' ? '💡' : project.category === 'En développement' ? '🔧' : '🚀';

    const card = document.createElement('div');
    card.className = 'project-card';
    card.innerHTML = `
      <div class="project-card-header">
        <h3>${escHtml(project.name)}</h3>
      </div>
      <p class="project-desc">${escHtml(project.desc)}</p>
      <div class="project-card-footer">
        <span class="status-badge ${catClass}">${catEmoji} ${escHtml(project.category)}</span>
        <div class="project-actions">
          <button class="btn-icon" title="Modifier" onclick="editProject(${realIndex})"><i class="fas fa-pen"></i></button>
          <button class="btn-icon danger" title="Supprimer" onclick="deleteProject(${realIndex})"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    `;
    list.appendChild(card);
  });
}

// ─── SEARCH ───────────────────────────────────────────────
function initSearch() {
  const si = document.getElementById('searchInput');
  if (si) si.addEventListener('input', renderProjects);
}

// ─── EXPORT / IMPORT ──────────────────────────────────────
function exportProjects() {
  const data    = JSON.stringify(projects, null, 2);
  const uri     = 'data:application/json;charset=utf-8,' + encodeURIComponent(data);
  const a       = document.createElement('a');
  a.href        = uri;
  a.download    = `startup-planner-projets-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  showToast('Export réussi !', 'success');
}

function importProjects(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error('Format invalide');
      if (!confirm(`Importer ${data.length} projet(s) ? Ils seront ajoutés à vos projets existants.`)) return;
      projects = [...projects, ...data];
      saveProjects();
      renderProjects();
      renderDashboard();
      showToast(`${data.length} projet(s) importés avec succès !`, 'success');
    } catch(err) {
      showToast('Fichier JSON invalide.', 'error');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

// ─── SIMULATOR FORM ───────────────────────────────────────
function initSimulatorForm() {
  // Objective buttons
  document.querySelectorAll('.obj-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.obj-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      document.getElementById('objectiveSelect').value = btn.dataset.value;
    });
  });

  const form = document.getElementById('simulatorForm');
  if (form) form.addEventListener('submit', handleSimulatorSubmit);
}

async function handleSimulatorSubmit(e) {
  e.preventDefault();

  const domain      = document.getElementById('domainSelect').value;
  const capital     = parseFloat(document.getElementById('capitalInput').value || 0);
  const duration    = parseInt(document.getElementById('durationInput').value || 1);
  const objective   = document.getElementById('objectiveSelect').value;
  const projectName = (document.getElementById('simulatorProjectName')?.value || '').trim();
  const extraNotes  = (document.getElementById('extraNotes')?.value || '').trim();

  if (!domain)               { showToast('Sélectionne un domaine.', 'error'); return; }
  if (!capital || capital<1) { showToast('Entre un capital valide.', 'error'); return; }
  if (!duration||duration<1) { showToast('Entre une durée valide.', 'error'); return; }
  if (!objective)            { showToast('Sélectionne un objectif.', 'error'); return; }

  // Show loading
  const placeholder = document.getElementById('simPlaceholder');
  const result      = document.getElementById('simulationResult');
  const actions     = document.getElementById('simActions');
  placeholder.style.display = 'none';
  result.style.display = 'block';
  actions.style.display = 'none';
  result.innerHTML = `
    <div class="ai-loading">
      <div class="spinner"></div>
      <p>Claude génère ton plan personnalisé…</p>
    </div>
  `;

  try {
    const planHtml = await generatePlanWithClaude({ domain, capital, duration, objective, projectName, extraNotes });
    result.innerHTML = planHtml;
    actions.style.display = 'flex';
    currentLastPlanHtml = planHtml;
    showToast('Plan généré avec succès !', 'success');
  } catch(err) {
    console.error(err);
    // Fallback to offline plan
    const offlinePlan = generatePlanOffline({ domain, capital, duration, objective, projectName });
    result.innerHTML = offlinePlan;
    actions.style.display = 'flex';
    currentLastPlanHtml = offlinePlan;
    showToast('Plan généré (mode hors-ligne).', 'info');
  }
}

// ─── CLAUDE AI PLAN GENERATOR ─────────────────────────────
async function generatePlanWithClaude({ domain, capital, duration, objective, projectName, extraNotes }) {
  const prompt = `Tu es un expert en entrepreneuriat africain, spécialisé dans le contexte béninois (Cotonou, Bénin).

Génère un business plan complet et actionnable en JSON structuré avec cette structure EXACTE (ne retourne RIEN d'autre que le JSON pur):

{
  "title": "Titre du plan",
  "summary": "Executive summary court (2-3 phrases)",
  "finances": {
    "capital": ${capital},
    "production": <montant>,
    "marketing": <montant>,
    "equipement": <montant>,
    "operations": <montant>,
    "imprevus": <montant>,
    "estimatedProfit": <montant estimé>
  },
  "monthlyPlan": [
    {"month": 1, "title": "Titre du mois", "actions": ["action 1", "action 2", "action 3"]},
    {"month": 2, "title": "Titre du mois", "actions": ["action 1", "action 2"]}
  ],
  "marketing": [
    {"channel": "Nom du canal", "why": "Pourquoi ce canal", "budget": <montant>}
  ],
  "businessModel": "Description du business model adapté",
  "risks": [
    {"risk": "Risque", "solution": "Solution"}
  ],
  "checklist": ["action prioritaire 1", "action 2", "action 3", "action 4", "action 5"]
}

Paramètres du projet:
- Domaine: ${domain}
- Capital: ${formatFCFA(capital)}
- Durée: ${duration} mois
- Objectif: ${objective}
${projectName ? `- Nom du projet: ${projectName}` : ''}
${extraNotes ? `- Notes: ${extraNotes}` : ''}

Adapte TOUT au contexte béninois (prix en FCFA, canaux locaux WhatsApp/réseaux, marchés, campus UAC, etc.).
Retourne UNIQUEMENT le JSON valide, sans backticks ni commentaires.`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1800,
      messages: [{ role: 'user', content: prompt }]
    })
  });

  if (!response.ok) throw new Error('API error: ' + response.status);

  const data = await response.json();
  const raw  = data.content?.find(b => b.type === 'text')?.text || '';

  let plan;
  try {
    const cleaned = raw.replace(/```json|```/g, '').trim();
    plan = JSON.parse(cleaned);
  } catch(e) {
    throw new Error('Parsing JSON failed');
  }

  return buildPlanHtml(plan, { domain, capital, duration, objective, projectName });
}

// ─── OFFLINE PLAN GENERATOR ───────────────────────────────
function generatePlanOffline({ domain, capital, duration, objective, projectName }) {
  const cap = Number(capital) || 0;
  const dur = Math.max(1, Number(duration) || 1);

  let alloc = {
    production: Math.round(cap * 0.40),
    marketing:  Math.round(cap * 0.18),
    equipement: Math.round(cap * 0.18),
    operations: Math.round(cap * 0.12),
    imprevus:   Math.round(cap * 0.12),
  };
  if (domain === 'Tech simple') {
    alloc = { production: Math.round(cap*0.25), equipement: Math.round(cap*0.35), marketing: Math.round(cap*0.20), operations: Math.round(cap*0.10), imprevus: Math.round(cap*0.10) };
  }
  if (domain === 'Food') {
    alloc = { production: Math.round(cap*0.50), marketing: Math.round(cap*0.15), equipement: Math.round(cap*0.10), operations: Math.round(cap*0.15), imprevus: Math.round(cap*0.10) };
  }

  let baseRate = 0.25;
  if (domain === 'Tech simple') baseRate = 0.45;
  if (domain === 'Food')        baseRate = 0.35;
  if (objective === 'visibilité') baseRate *= 0.6;
  if (objective === 'test')       baseRate *= 0.45;
  const estimatedProfit = Math.round(cap * baseRate * Math.max(0.6, Math.min(1.4, 1 + (dur-3)/12)));

  const monthlyPlan = [];
  for (let m = 1; m <= Math.min(dur, 6); m++) {
    const month = { month: m, title: `Mois ${m}`, actions: [] };
    if (m === 1) {
      month.title = 'Validation & Lancement MVP';
      month.actions = ['Sondages auprès de 10 clients potentiels', 'Production prototype / MVP', 'Création comptes réseaux sociaux'];
    } else if (m === 2) {
      month.title = 'Tests terrain & ajustements';
      month.actions = ['Ventes tests via WhatsApp & bouche-à-oreille', 'Collecte feedback & ajustements prix/produit'];
    } else {
      month.title = 'Montée en puissance';
      month.actions = ['Optimisation processus production', 'Campagne marketing ciblée réseaux locaux'];
    }
    monthlyPlan.push(month);
  }

  const risks = [];
  if (cap < 50000) risks.push({ risk: 'Capital faible', solution: 'Prioriser MVP, ventes directes, éviter stocks importants' });
  if (domain === 'Food') risks.push({ risk: 'Périssabilité des produits', solution: 'Travailler en flux tendu, commander selon commandes reçues' });
  if (domain === 'Tech simple') risks.push({ risk: 'Adoption client lente', solution: 'Focus clients pilotes avec accompagnement personnalisé' });
  if (risks.length === 0) risks.push({ risk: 'Concurrence locale', solution: 'Se différencier par la qualité et le service client' });

  const bmMap = {
    'Mode':           'Vente directe + commandes personnalisées + location tenues événementielles',
    'Cosmétique':     'Vente en ligne + revente boutiques + box abonnement mensuelle',
    'Food':           'Ventes sur place + abonnements repas + livraison locale',
    'Tech simple':    'Site vitrine payant + maintenance mensuelle + formations basiques',
    'Services':       'Prestation à la demande + forfaits mensuels + partenariats',
    'Commerce':       'Revente avec marge + boutique mobile + kiosque campus',
    'Littérature / Art': 'Vente directe + ateliers payants + commissions personnalisées',
  };

  const plan = {
    title:         projectName ? `Plan — ${projectName}` : `Plan ${domain}`,
    summary:       `Projet ${domain} sur ${dur} mois avec un capital de ${formatFCFA(cap)}. Objectif : ${objective}. Ce plan hors-ligne te guide pas à pas pour maximiser tes chances de succès dans le contexte béninois.`,
    finances:      { capital: cap, ...alloc, estimatedProfit },
    monthlyPlan,
    marketing: [
      { channel: 'WhatsApp & réseaux locaux', why: 'Faible coût, direct, conversion rapide', budget: Math.round(alloc.marketing * 0.4) },
      { channel: 'TikTok / Instagram Reels',  why: 'Viralité jeunes, parfait pour mode & food', budget: Math.round(alloc.marketing * 0.35) },
      { channel: 'Flyers & affichage terrain',why: 'Visibilité physique marchés & campus', budget: Math.round(alloc.marketing * 0.25) },
    ],
    businessModel: bmMap[domain] || 'Vente directe + canaux digitaux + partenariat local',
    risks,
    checklist: [
      'Valider le produit auprès d\'au moins 10 clients réels',
      'Lancer MVP et distribuer via WhatsApp / points de vente locaux',
      'Mesurer les retours, itérer rapidement',
      'Allouer budget marketing pour 30 jours de test minimum',
      'Tenir un carnet de comptes dès le premier jour',
    ],
  };

  return buildPlanHtml(plan, { domain, capital, duration, objective, projectName });
}

// ─── BUILD PLAN HTML ──────────────────────────────────────
function buildPlanHtml(plan, meta) {
  const { domain, capital, duration, objective, projectName } = meta;
  const finances = plan.finances || {};

  const financeItems = [
    { label: 'Capital',          val: finances.capital,        color: '#6c63ff' },
    { label: 'Production',       val: finances.production,     color: '#f97316' },
    { label: 'Marketing',        val: finances.marketing,      color: '#06b6d4' },
    { label: 'Équipement',       val: finances.equipement,     color: '#8b5cf6' },
    { label: 'Opérations',       val: finances.operations,     color: '#10b981' },
    { label: 'Imprévus',         val: finances.imprevus,       color: '#f59e0b' },
    { label: 'Bénéfice estimé',  val: finances.estimatedProfit,color: '#10b981' },
  ].filter(f => f.val != null && !isNaN(f.val));

  const months = (plan.monthlyPlan || []).map(m => `
    <div style="margin-bottom:14px">
      <strong style="color:var(--text);display:block;margin-bottom:6px">
        Mois ${m.month} — ${escHtml(m.title || '')}
      </strong>
      <ul>${(m.actions||[]).map(a => `<li>${escHtml(a)}</li>`).join('')}</ul>
    </div>
  `).join('');

  const marketingItems = (plan.marketing || []).map(m => `
    <li>
      <strong>${escHtml(m.channel)}</strong> — ${escHtml(m.why)}
      ${m.budget ? `<span style="color:var(--accent);font-weight:600;margin-left:6px">${formatFCFA(m.budget)}</span>` : ''}
    </li>
  `).join('');

  const risks = (plan.risks || []).map(r => `
    <li>
      <strong>${escHtml(r.risk)} :</strong> ${escHtml(r.solution)}
    </li>
  `).join('');

  const checklist = (plan.checklist || []).map(c => `
    <li>${escHtml(c)}</li>
  `).join('');

  return `
    <h2>${escHtml(plan.title || 'Business Plan')}</h2>
    <div class="sim-meta">
      <span class="sim-tag"><i class="fas fa-tag"></i> ${escHtml(domain)}</span>
      <span class="sim-tag"><i class="fas fa-coins"></i> ${formatFCFA(capital)}</span>
      <span class="sim-tag"><i class="fas fa-clock"></i> ${escHtml(String(duration))} mois</span>
      <span class="sim-tag"><i class="fas fa-bullseye"></i> ${escHtml(objective)}</span>
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-quote-left"></i> Résumé exécutif</h3>
      <p>${escHtml(plan.summary || '')}</p>
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-chart-bar"></i> Répartition financière</h3>
      <div class="finance-grid">
        ${financeItems.map(f => `
          <div class="finance-item">
            <div class="fi-val" style="color:${f.color}">${formatFCFA(f.val)}</div>
            <div class="fi-label">${escHtml(f.label)}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-calendar-alt"></i> Plan d'action par mois</h3>
      ${months}
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-bullhorn"></i> Plan marketing</h3>
      <ul>${marketingItems}</ul>
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-store"></i> Business model suggéré</h3>
      <p>${escHtml(plan.businessModel || '')}</p>
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-shield-alt"></i> Risques & Mitigations</h3>
      <ul>${risks}</ul>
    </div>

    <div class="plan-section">
      <h3><i class="fas fa-list-check"></i> Checklist opérationnelle</h3>
      <ol>${checklist}</ol>
    </div>

    <p style="font-size:12px;color:var(--text-dim);margin-top:16px">
      Généré le ${new Date().toLocaleString('fr-FR')}
    </p>
  `;
}

// ─── HISTORY ──────────────────────────────────────────────
function saveSimToHistory() {
  if (!currentLastPlanHtml) return;
  const domain    = document.getElementById('domainSelect').value;
  const projectName = document.getElementById('simulatorProjectName')?.value || '';
  const capital   = document.getElementById('capitalInput').value;
  const sim = {
    id:          Date.now(),
    title:       projectName || `Plan ${domain}`,
    domain,
    capital:     parseFloat(capital) || 0,
    date:        new Date().toISOString(),
    html:        currentLastPlanHtml
  };
  simulations.unshift(sim);
  if (simulations.length > 20) simulations = simulations.slice(0, 20); // keep max 20
  saveSimulations();
  renderDashboard();
  renderHistory();
  showToast('Plan sauvegardé dans l\'historique !', 'success');
}

function renderHistory() {
  const list  = document.getElementById('historyList');
  const empty = document.getElementById('historyEmpty');
  if (!list) return;
  list.innerHTML = '';

  if (!simulations.length) {
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  simulations.forEach((sim, i) => {
    const date = new Date(sim.date).toLocaleDateString('fr-FR', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
    const card = document.createElement('div');
    card.className = 'history-card';
    card.innerHTML = `
      <div class="history-header" onclick="toggleHistoryItem(${i})">
        <div class="stat-icon" style="background:var(--accent-soft);color:var(--accent);width:36px;height:36px;border-radius:8px;font-size:14px">
          <i class="fas fa-file-lines"></i>
        </div>
        <div class="history-header-info">
          <h3>${escHtml(sim.title)}</h3>
          <span>${escHtml(sim.domain)} · ${formatFCFA(sim.capital)} · ${date}</span>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn-icon" title="Imprimer" onclick="event.stopPropagation(); printHistorySim(${i})"><i class="fas fa-print"></i></button>
          <button class="btn-icon danger" title="Supprimer" onclick="event.stopPropagation(); deleteHistorySim(${i})"><i class="fas fa-trash"></i></button>
          <i class="fas fa-chevron-down" style="color:var(--text-muted);padding:8px;font-size:12px"></i>
        </div>
      </div>
      <div class="history-body" id="historyBody-${i}">
        <div style="padding-top:16px">${sim.html}</div>
      </div>
    `;
    list.appendChild(card);
  });
}

function toggleHistoryItem(i) {
  const body = document.getElementById(`historyBody-${i}`);
  if (body) body.classList.toggle('open');
}

function deleteHistorySim(i) {
  if (!confirm('Supprimer cette simulation ?')) return;
  simulations.splice(i, 1);
  saveSimulations();
  renderHistory();
  renderDashboard();
  showToast('Simulation supprimée.', 'info');
}

function printHistorySim(i) {
  const sim = simulations[i];
  if (!sim) return;
  printPlan(sim.html, sim.title);
}

// ─── EXPORT / PRINT PLAN ──────────────────────────────────
function exportPlanPrint() {
  const title = document.getElementById('simulatorProjectName')?.value || 'Business Plan';
  printPlan(currentLastPlanHtml, title);
}

function printPlan(html, title) {
  const printHtml = `
    <!doctype html><html><head>
    <meta charset="utf-8">
    <title>${escHtml(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
    <style>
      body { font-family: 'DM Sans', sans-serif; padding: 32px; max-width: 800px; margin: 0 auto; color: #111; }
      h1, h2, h3 { font-family: 'Syne', sans-serif; }
      h2 { color: #1e1b4b; margin-bottom: 4px; }
      h3 { color: #4c1d95; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-top: 24px; }
      .sim-meta { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0 20px; }
      .sim-tag { font-size: 12px; background: #f3f4f6; padding: 3px 10px; border-radius: 20px; }
      .finance-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 12px 0; }
      .finance-item { background: #f9fafb; padding: 12px; border-radius: 8px; text-align: center; border: 1px solid #e5e7eb; }
      .fi-val { font-weight: 700; color: #4c1d95; }
      .fi-label { font-size: 11px; color: #6b7280; text-transform: uppercase; }
      li { margin-bottom: 4px; line-height: 1.6; }
      @media print { @page { margin: 20mm; } }
    </style>
    </head><body>
    <h1>${escHtml(title)}</h1>
    ${html}
    <script>window.print();<\/script>
    </body></html>
  `;
  const w = window.open('', '_blank');
  if (!w) { showToast('Autorise les popups pour imprimer.', 'error'); return; }
  w.document.open();
  w.document.write(printHtml);
  w.document.close();
}