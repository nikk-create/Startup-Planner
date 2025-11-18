/* ---------------------------
  Startup Planner - Plan mix complet
  - Génération hors-ligne (templates avancés)
  - Option IA via endpoint serveur (ex: /api/generate-plan)
  - Export imprimable (print->PDF)
----------------------------*/

// --- éléments existants (adapte si IDs différents) ---
const simulatorForm = document.getElementById("simulatorForm");
const simulationResult = document.getElementById("simulationResult");
const exportPlanBtn = document.getElementById("exportPlanBtn");
const useAiCheckbox = document.getElementById("useAiCheckbox");

// Restaurer les éléments manquants pour la gestion des projets
const form = document.getElementById("projectForm");
const nameInput = document.getElementById("projectName");
const descInput = document.getElementById("projectDesc");
const listContainer = document.getElementById("projectList");
const searchInput = document.getElementById("searchInput");
const exportBtn = document.getElementById("exportBtn");

// Charger les projets sauvegardés
let projects = JSON.parse(localStorage.getItem("projects")) || [];

// Endpoint serveur que tu devras créer pour appeler OpenAI de façon sécurisée.
// Exemple: '/api/generate-plan' — le serveur prend la payload { domain, capital, duration, objective, extras }
// et renvoie { planText: "..." }
// Si tu ne veux pas implémenter de serveur, laisse endpoint vide et on utilisera seulement le plan hors-ligne.
const SERVER_ENDPOINT = "http://localhost:3000/api/generate-plan"; // <-- change si nécessaire (ou laisse "" pour désactiver IA)

// --- données domaine enrichies (tu peux étendre) ---
const domainData = {
  "Mode": {
    tags: ["design", "production", "photo"],
    quickIdeas: [
      "Atelier sur commande + micro-collection",
      "Accessoires upcyclés",
      "Location tenues événementielles"
    ]
  },
  "Cosmétique": {
    tags: ["formulation", "packaging", "réglementation"],
    quickIdeas: [
      "Savons naturels locaux",
      "Huiles & baumes artisanaux",
      "Box beauté étudiant"
    ]
  },
  "Food": {
    tags: ["cuisine", "logistique", "hygiène"],
    quickIdeas: [
      "Stand snack campus",
      "Préparations repas abonnements",
      "Jus & smoothies"
    ]
  },
  "Services": {
    tags: ["prestation", "RH", "outils"],
    quickIdeas: [
      "Micro-agence graphisme",
      "Tutorat et cours",
      "Coiffure mobile"
    ]
  },
  "Littérature / Art": {
    tags: ["création", "édition", "galerie"],
    quickIdeas: [
      "Livret de poèmes illustrés",
      "Ateliers payants",
      "Commissions personnalisées"
    ]
  },
  "Tech simple": {
    tags: ["dev", "maintenance", "hébergement"],
    quickIdeas: [
      "Sites vitrines pour commerces",
      "Maintenance & dépannage",
      "Mini-apps pour PME"
    ]
  },
  "Commerce": {
    tags: ["stock", "vente", "logistique"],
    quickIdeas: [
      "Revente de gadgets",
      "Boutique mobile",
      "Kiosque campus"
    ]
  }
};

// --- utilitaires ---
function formatFCFA(n){ return (Math.round(n)).toLocaleString() + " FCFA"; }
function safeText(s){ return String(s || "").replace(/\n/g, "<br>"); }

// --- Générateur hors-ligne : crée un plan détaillé multi-sections ---
function generateDetailedPlanOffline({ domain, capital, duration, objective, projectName }) {
  // heuristiques & allocations
  const cap = Number(capital) || 0;
  const dur = Math.max(1, Number(duration) || 1);

  // Allocation par poste (ajustable)
  let alloc = {
    production: Math.round(cap * 0.40),
    marketing: Math.round(cap * 0.18),
    equipement: Math.round(cap * 0.18),
    operations: Math.round(cap * 0.12),
    imprévus: Math.round(cap * 0.12)
  };

  // ajustements par domaine
  if(domain === "Tech simple") {
    alloc = { production: Math.round(cap*0.25), equipement: Math.round(cap*0.35), marketing: Math.round(cap*0.20), operations: Math.round(cap*0.10), imprévus: Math.round(cap*0.10) };
  }
  if(domain === "Food") {
    alloc = { production: Math.round(cap*0.50), marketing: Math.round(cap*0.15), equipement: Math.round(cap*0.10), operations: Math.round(cap*0.15), imprévus: Math.round(cap*0.10) };
  }

  // ROI heuristique simple
  let baseRate = 0.25;
  if(domain === "Tech simple") baseRate = 0.45;
  if(domain === "Food") baseRate = 0.35;
  if(objective === "visibilité") baseRate *= 0.6;
  if(objective === "test") baseRate *= 0.45;
  const estimatedProfit = Math.round(cap * baseRate * Math.max(0.6, Math.min(1.4, 1 + (dur-3)/12)));

  // Plan mensuel (ex: actions par mois)
  const monthlyPlan = [];
  for(let m=1; m<=dur; m++){
    const month = { month: m, actions: [] };
    if(m===1) {
      month.actions.push("Validation d'idée : interviews / sondages auprès de 10 clients potentiels");
      month.actions.push("Prototype / production initiale (MVP)");
    } else if(m===2) {
      month.actions.push("Test ventes sur terrain (WhatsApp, marchés, pop-up)");
      month.actions.push("Collecte feedback et ajustements produit/prix");
    } else {
      month.actions.push("Optimisation process & montée en volume");
      month.actions.push("Campagne marketing ciblée (réseaux locaux, micro-influence)");
    }
    // domain-specific tip
    if(domain === "Mode" && m===1) month.actions.push("Sélectionner 3 modèles basiques à produire en priorité");
    if(domain === "Cosmétique" && m===1) month.actions.push("Réaliser tests basiques & packaging sample");
    if(domain === "Tech simple" && m===1) month.actions.push("Créer landing page + système de feedback");
    monthlyPlan.push(month);
  }

  // Marketing plan (canaux & budget)
  const marketingPlan = [
    { channel:"WhatsApp & Réseaux locaux", reason:"Faible coût, direct, conversion rapide", suggested: Math.round(alloc.marketing * 0.4) },
    { channel:"TikTok / Reels", reason:"Viralité sur jeunes, parfait pour mode & food", suggested: Math.round(alloc.marketing * 0.35) },
    { channel:"Affichage local / Flyers", reason:"Visibilité terrain (marchés / campus)", suggested: Math.round(alloc.marketing * 0.25) }
  ];

  // Risques & mitigations
  const risks = [];
  if(cap < 20000) risks.push({ r:"Capital faible", m:"Prioriser MVP, ventes directes et éviter stocks volumineux" });
  if(domain === "Food") risks.push({ r:"Périssabilité", m:"Contrôler stock, travailler en flux tendu" });
  if(domain === "Tech simple") risks.push({ r:"Adoption lente", m:"Focus sur clients pilotes et retours rapides" });

  // Business model suggestions
  const bm = [];
  if(domain === "Mode") bm.push("Vente directe + commandes personnalisées + location événementielle");
  if(domain === "Cosmétique") bm.push("Vente en ligne + revente en boutiques locales + box d'abonnement");
  if(domain === "Food") bm.push("Ventes sur place + abonnements repas + livraison localisée");
  if(domain === "Tech simple") bm.push("Site vitrine payant + maintenance mensuelle");
  if(bm.length===0) bm.push("Vente directe + canaux digitaux + partenariat local");

  // Construction du texte final (HTML friendly)
  let html = `<h3>Plan mix complet — ${projectName ? escapeHtml(projectName) + " | " : ""}${escapeHtml(domain)}</h3>`;
  html += `<p><strong>Objectif :</strong> ${escapeHtml(objective)} — <strong>Durée :</strong> ${dur} mois</p>`;
  html += `<h4>Résumé financier</h4>`;
  html += `<p>Capital de départ : <strong>${formatFCFA(cap)}</strong> — Bénéfice estimé : <strong>${formatFCFA(estimatedProfit)}</strong></p>`;
  html += `<ul>`;
  for(const k of Object.keys(alloc)){
    html += `<li><strong>${k} :</strong> ${formatFCFA(alloc[k])}</li>`;
  }
  html += `</ul>`;

  html += `<h4>Plan d'action par mois</h4>`;
  monthlyPlan.forEach(m=>{
    html += `<strong>Mois ${m.month} :</strong><ul>`;
    m.actions.forEach(a => html += `<li>${escapeHtml(a)}</li>`);
    html += `</ul>`;
  });

  html += `<h4>Plan marketing & répartition suggérée</h4>`;
  html += `<ul>`;
  marketingPlan.forEach(mp => html += `<li><strong>${escapeHtml(mp.channel)}:</strong> ${escapeHtml(mp.reason)} — Budget suggéré: ${formatFCFA(mp.suggested)}</li>`);
  html += `</ul>`;

  html += `<h4>Business models suggérés</h4><ul>`;
  bm.forEach(b=> html += `<li>${escapeHtml(b)}</li>`);
  html += `</ul>`;

  html += `<h4>Risques & Mitigations</h4><ul>`;
  risks.forEach(r=> html += `<li><strong>${escapeHtml(r.r)}:</strong> ${escapeHtml(r.m)}</li>`);
  html += `</ul>`;

  html += `<h4>Checklist opérationnelle (prioritaire)</h4><ol>`;
  html += `<li>Valider le produit auprès d'au moins 10 clients.</li>`;
  html += `<li>Lancer MVP et assurer distribution via WhatsApp/points de vente.</li>`;
  html += `<li>Mesurer, itérer, optimiser coûts & prix.</li>`;
  html += `<li>Allouer budget marketing pour au moins 30 jours de test.</li>`;
  html += `</ol>`;

  html += `<p style="font-size:13px;color:#666">Plan généré hors-ligne — pour un plan plus détaillé et rédigé (exécutive summary, prévisions financières, tableaux), active l'option IA et configure ton endpoint serveur.</p>`;

  return { html, alloc, estimatedProfit };
}

// petit escape
function escapeHtml(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'<').replace(/>/g,'>'); }

// --- Fonction qui tente d'appeler le serveur IA (attend JSON { planText }) ---
async function callServerAI(payload){
  if(!SERVER_ENDPOINT) throw new Error("Server endpoint non configuré.");
  const res = await fetch(SERVER_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if(!res.ok){
    const txt = await res.text();
    throw new Error('Erreur serveur IA : ' + txt);
  }
  const data = await res.json();
  // server should return { planHtml: "...", plainText: "...", metadata: {...} } ideally
  return data;
}

// --- gestion soumission simulateur (intégration mix) ---
simulatorForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  // récupérer valeurs
  const domain = document.getElementById("domainSelect").value;
  const capital = parseFloat(document.getElementById("capitalInput").value || 0);
  const duration = parseInt(document.getElementById("durationInput").value || 1);
  const objective = document.getElementById("objectiveSelect").value;
  const projectName = document.getElementById("simulatorProjectName") ? document.getElementById("simulatorProjectName").value : "";

  // validations simples
  if(!domain){ alert("Sélectionne un domaine."); return; }
  if(isNaN(capital) || capital <= 0){ alert("Capital invalide."); return; }
  if(isNaN(duration) || duration <= 0){ alert("Durée invalide."); return; }
  if(!objective){ alert("Sélectionne un objectif."); return; }

  // Afficher loader léger
  simulationResult.innerHTML = `<p>Génération du plan…</p>`;
  exportPlanBtn.style.display = 'none';

  // 1) Générer plan hors-ligne immédiat
  const offline = generateDetailedPlanOffline({ domain, capital, duration, objective, projectName });

  // 2) Si user veut IA et serveur configuré, on appelle l'API puis on affiche la réponse IA
  if(useAiCheckbox && useAiCheckbox.checked && SERVER_ENDPOINT){
    try {
      // payload envoyé au serveur ; le serveur devra relayer vers OpenAI et renvoyer planHtml
      const payload = {
        domain, capital, duration, objective, projectName,
        note: "Genere un business plan complet + executive summary + prévisions sur 3 mois + plan marketing + tableau des coûts. Langue: Français, contexte: Bénin."
      };
      const aiResp = await callServerAI(payload);
      // si le server renvoie planHtml, on l'utilise ; sinon fallback sur planText
      const planHtml = aiResp.planHtml || (`<pre style="white-space:pre-wrap;">${escapeHtml(aiResp.plainText||aiResp.planText||'')}</pre>`);
      simulationResult.innerHTML = `<div>${planHtml}</div><hr><div><h4>Plan hors-ligne (résumé)</h4>${offline.html}</div>`;
      // rendre export possible
      exportPlanBtn.style.display = 'inline-block';
      // stocker dernier plan pour export
      exportPlanBtn.dataset.lastPlan = planHtml;
    } catch(err){
      console.error("IA error:", err);
      // fallback : afficher offline + message
      simulationResult.innerHTML = `<div style="color:orange;"><strong>Impossible d'utiliser l'IA :</strong> ${escapeHtml(err.message)}. Affichage du plan hors-ligne ci-dessous.</div><hr>${offline.html}`;
      exportPlanBtn.style.display = 'inline-block';
      exportPlanBtn.dataset.lastPlan = offline.html;
    }
  } else {
    // IA non utilisée => afficher offline
    simulationResult.innerHTML = offline.html;
    exportPlanBtn.style.display = 'inline-block';
    exportPlanBtn.dataset.lastPlan = offline.html;
  }
});

// --- Export imprimable (ouvre nouvelle fenêtre imprimable) ---
exportPlanBtn.addEventListener('click', () => {
  const planHtml = exportPlanBtn.dataset.lastPlan || simulationResult.innerHTML;
  const title = "Plan - " + (document.getElementById('simulatorProjectName')?.value || 'Projet');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
    <style>body{font-family:Arial;padding:20px;color:#111}h1{color:#0b3a82}h3{color:#1e40af}ul{line-height:1.5}pre{white-space:pre-wrap}</style>
    </head><body><h1>${escapeHtml(title)}</h1>${planHtml}<p style="color:#666;font-size:12px;margin-top:18px">Généré le ${new Date().toLocaleString()}</p>
    <script>window.print();</script></body></html>`;
  const w = window.open('', '_blank');
  w.document.open();
  w.document.write(html);
  w.document.close();
});

// Restaurer les fonctions manquantes pour la gestion des projets
function displayProjects() {
    listContainer.innerHTML = "";

    projects.forEach((project, index) => {
        const card = document.createElement("div");
        card.classList.add("project-card");

        const categoryClass = project.category.toLowerCase().replace(' ', '-');
        card.innerHTML = `
            <h3>${project.name}</h3>
            <p>${project.desc}</p>
            <span class="category-badge ${categoryClass}">${project.category}</span>
            <button class="edit-btn" onclick="editProject(${index})"><i class="fas fa-edit"></i> Modifier</button>
            <button class="delete-btn" onclick="deleteProject(${index})"><i class="fas fa-trash"></i> Supprimer</button>
        `;

        listContainer.appendChild(card);
    });
}

function validateInput(name, desc) {
    if (!name.trim() || !desc.trim()) {
        alert("Veuillez remplir tous les champs.");
        return false;
    }
    return true;
}

function editProject(index) {
    const project = projects[index];
    nameInput.value = project.name;
    descInput.value = project.desc;
    document.getElementById("projectCategory").value = project.category || "Idée";

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.textContent = "Mettre à jour";

    form.removeEventListener("submit", addProjectHandler);
    form.addEventListener("submit", (e) => updateProject(e, index));
}

function updateProject(e, index) {
    e.preventDefault();

    const name = nameInput.value.trim();
    const desc = descInput.value.trim();
    const category = document.getElementById("projectCategory").value;

    if (!validateInput(name, desc)) return;

    projects[index] = { name, desc, category };
    localStorage.setItem("projects", JSON.stringify(projects));

    form.reset();
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.textContent = "Ajouter Projet";

    form.removeEventListener("submit", updateProject);
    form.addEventListener("submit", addProjectHandler);

    displayProjects();
}

const addProjectHandler = (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const desc = descInput.value.trim();
    const category = document.getElementById("projectCategory").value;

    if (!validateInput(name, desc)) return;

    const newProject = { name, desc, category };
    projects.push(newProject);
    localStorage.setItem("projects", JSON.stringify(projects));

    form.reset();
    displayProjects();
};

function searchProjects() {
    const query = searchInput.value.toLowerCase();
    const filteredProjects = projects.filter(project =>
        project.name.toLowerCase().includes(query) ||
        project.desc.toLowerCase().includes(query)
    );
    displayFilteredProjects(filteredProjects);
}

function displayFilteredProjects(filteredProjects) {
    listContainer.innerHTML = "";

    filteredProjects.forEach((project, index) => {
        const card = document.createElement("div");
        card.classList.add("project-card");

        const categoryClass = project.category.toLowerCase().replace(' ', '-');
        card.innerHTML = `
            <h3>${project.name}</h3>
            <p>${project.desc}</p>
            <span class="category-badge ${categoryClass}">${project.category}</span>
            <button class="edit-btn" onclick="editProject(${index})"><i class="fas fa-edit"></i> Modifier</button>
            <button class="delete-btn" onclick="deleteProject(${index})"><i class="fas fa-trash"></i> Supprimer</button>
        `;

        listContainer.appendChild(card);
    });
}

function exportProjects() {
    const dataStr = JSON.stringify(projects, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

    const exportFileDefaultName = 'projects.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

searchInput.addEventListener("input", searchProjects);
exportBtn.addEventListener("click", exportProjects);

function showTab(tabName) {
    const tabs = document.querySelectorAll('.tab-content');
    const buttons = document.querySelectorAll('.tab-btn');

    tabs.forEach(tab => tab.style.display = 'none');
    buttons.forEach(btn => btn.classList.remove('active'));

    document.getElementById(tabName + '-tab').style.display = 'block';
    event.target.classList.add('active');
}

function deleteProject(index) {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce projet ?")) {
        projects.splice(index, 1);
        localStorage.setItem("projects", JSON.stringify(projects));
        displayProjects();
    }
}

function toggleTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('themeToggle');
    const currentTheme = body.getAttribute('data-theme');

    if (currentTheme === 'dark') {
        body.removeAttribute('data-theme');
        themeBtn.innerHTML = '<i class="fas fa-moon"></i> Mode Sombre';
        localStorage.setItem('theme', 'light');
    } else {
        body.setAttribute('data-theme', 'dark');
        themeBtn.innerHTML = '<i class="fas fa-sun"></i> Mode Clair';
        localStorage.setItem('theme', 'dark');
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    const themeBtn = document.getElementById('themeToggle');

    if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeBtn.innerHTML = '<i class="fas fa-sun"></i> Mode Clair';
    } else {
        themeBtn.innerHTML = '<i class="fas fa-moon"></i> Mode Sombre';
    }
}

// Premier affichage
displayProjects();
loadTheme();

// Ajouter l'événement d'ajout initial
form.addEventListener("submit", addProjectHandler);

// ---------------------------
// Option : petit serveur minimal (exemple, à placer côté serveur — Node.js/Express)
// ---------------------------
/*
Exemple (server.js) — NE PAS METTRE LA CLE DANS LE CLIENT :

const express = require('express');
const fetch = require('node-fetch'); // ou axios
const app = express();
app.use(express.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY; // mettre dans .env

app.post('/api/generate-plan', async (req, res) => {
  const { domain, capital, duration, objective, projectName, note } = req.body;
  const prompt = `
Tu es un expert entrepreneur et rédiges un business plan complet (français),
contexte: Bénin. Donne:
- Executive summary court
- Plan d'action mois par mois (au moins 3 mois)
- Plan marketing (canaux, budget)
- Prévisions financières simples (coûts et bénéfice estimé)
- Checklist opérationnelle
Utilise les données: Domaine: ${domain}, Capital: ${capital}, Durée: ${duration}, Objectif: ${objective}, Nom: ${projectName}.
${note || ''}
  `;

  try {
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type':'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini', // ou autre modèle
        messages: [{ role:'system', content:'Tu es un assistant qui génère des business plans détaillés.' },
                   { role:'user', content: prompt }],
        max_tokens: 1400
      })
    });
    const data = await openaiRes.json();
    const planText = data.choices?.[0]?.message?.content || JSON.stringify(data);
    // Tu peux faire du HTML simple côté serveur ou renvoyer le texte brut et le transformer côté client
    res.json({ planText, planHtml: '<pre style="white-space:pre-wrap;">' + planText + '</pre>' });
  } catch(e){
    console.error(e);
    res.status(500).send('Erreur génération IA');
  }
});

app.listen(3000, ()=> console.log('Server running on 3000'));
*/

// --- Fin du script ---
