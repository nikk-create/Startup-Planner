// Sélection des éléments
const form = document.getElementById("projectForm");
const nameInput = document.getElementById("projectName");
const descInput = document.getElementById("projectDesc");
const listContainer = document.getElementById("projectList");

// Charger les projets sauvegardés
let projects = JSON.parse(localStorage.getItem("projects")) || [];

// Sélection des nouveaux éléments
const searchInput = document.getElementById("searchInput");
const exportBtn = document.getElementById("exportBtn");

// Fonction d'affichage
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

// Validation des entrées
function validateInput(name, desc) {
    if (!name.trim() || !desc.trim()) {
        alert("Veuillez remplir tous les champs.");
        return false;
    }
    return true;
}

// Supprimer l'événement d'ajout initial pour éviter les doublons
form.removeEventListener("submit", addProjectHandler);

// Modifier un projet
function editProject(index) {
    const project = projects[index];
    nameInput.value = project.name;
    descInput.value = project.desc;
    document.getElementById("projectCategory").value = project.category || "Idée";

    // Changer le bouton du formulaire pour la mise à jour
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.textContent = "Mettre à jour";

    // Supprimer l'ancien projet lors de la soumission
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

    // Remettre l'événement d'ajout
    form.removeEventListener("submit", updateProject);
    form.addEventListener("submit", addProjectHandler);

    displayProjects();
}

// Gestionnaire pour l'ajout (pour pouvoir le retirer/remettre)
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

// Fonction de recherche
function searchProjects() {
    const query = searchInput.value.toLowerCase();
    const filteredProjects = projects.filter(project =>
        project.name.toLowerCase().includes(query) ||
        project.desc.toLowerCase().includes(query)
    );
    displayFilteredProjects(filteredProjects);
}

// Fonction d'affichage filtré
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

// Fonction d'export
function exportProjects() {
    const dataStr = JSON.stringify(projects, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

    const exportFileDefaultName = 'projects.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

// Événements pour la recherche et l'export
searchInput.addEventListener("input", searchProjects);
exportBtn.addEventListener("click", exportProjects);

// Fonctions pour les onglets
function showTab(tabName) {
    const tabs = document.querySelectorAll('.tab-content');
    const buttons = document.querySelectorAll('.tab-btn');

    tabs.forEach(tab => tab.style.display = 'none');
    buttons.forEach(btn => btn.classList.remove('active'));

    document.getElementById(tabName + '-tab').style.display = 'block';
    event.target.classList.add('active');
}

// Fonctions du simulateur
const simulatorForm = document.getElementById("simulatorForm");
const simulationResult = document.getElementById("simulationResult");

const domainData = {
    "Mode": {
        expenses: { marketing: 0.3, production: 0.4, logistics: 0.2, other: 0.1 },
        risks: ["Concurrence élevée", "Tendances changeantes", "Coûts de production variables"],
        solutions: ["Analyser les tendances", "Diversifier les produits", "Contrôler les coûts"],
        businessModels: ["Vente directe en ligne", "Boutique physique", "Dropshipping"]
    },
    "Cosmétique": {
        expenses: { marketing: 0.25, production: 0.35, regulation: 0.25, other: 0.15 },
        risks: ["Réglementation stricte", "Tests de sécurité", "Concurrence des marques établies"],
        solutions: ["Respecter les normes", "Investir dans la R&D", "Positionnement niche"],
        businessModels: ["Vente en pharmacie", "E-commerce", "Parapharmacie"]
    },
    "Food": {
        expenses: { ingredients: 0.4, marketing: 0.2, packaging: 0.15, logistics: 0.25 },
        risks: ["Périssabilité", "Normes sanitaires", "Concurrence locale"],
        solutions: ["Chaîne du froid", "Certifications", "Marketing local"],
        businessModels: ["Restaurant", "Livraison", "Vente en gros"]
    },
    "Services": {
        expenses: { marketing: 0.3, personnel: 0.4, outils: 0.2, other: 0.1 },
        risks: ["Dépendance client", "Fluctuation du personnel", "Concurrence"],
        solutions: ["Diversification clients", "Formation continue", "Positionnement unique"],
        businessModels: ["Abonnement", "Freelance", "Agence"]
    },
    "Littérature / Art": {
        expenses: { creation: 0.4, marketing: 0.3, distribution: 0.2, other: 0.1 },
        risks: ["Marché limité", "Droits d'auteur", "Subjectivité des goûts"],
        solutions: ["Plateformes en ligne", "Droits protégés", "Communauté ciblée"],
        businessModels: ["Auto-édition", "Galerie", "Commission"]
    },
    "Tech simple": {
        expenses: { developpement: 0.4, marketing: 0.3, maintenance: 0.2, other: 0.1 },
        risks: ["Obsolescence rapide", "Sécurité", "Adoption lente"],
        solutions: ["Mises à jour régulières", "Sécurité renforcée", "Éducation utilisateurs"],
        businessModels: ["SaaS", "Application mobile", "Licence"]
    },
    "Commerce": {
        expenses: { stock: 0.4, marketing: 0.2, location: 0.25, other: 0.15 },
        risks: ["Stock invendu", "Emplacement", "Concurrence en ligne"],
        solutions: ["Gestion des stocks", "Analyse de localisation", "E-commerce complémentaire"],
        businessModels: ["Boutique physique", "Marketplace", "Vente en ligne"]
    }
};

function generateSimulation(domain, capital, duration, objective) {
    const data = domainData[domain];
    const totalExpenses = Object.values(data.expenses).reduce((sum, ratio) => sum + ratio * capital, 0);

    let roi = 0;
    let businessModel = "";

    switch (objective) {
        case "rentable":
            roi = (capital * 1.5) / duration;
            businessModel = data.businessModels[0];
            break;
        case "visibilité":
            roi = (capital * 0.8) / duration;
            businessModel = data.businessModels[1];
            break;
        case "lancement":
            roi = (capital * 1.2) / duration;
            businessModel = data.businessModels[2];
            break;
        case "test":
            roi = (capital * 0.5) / duration;
            businessModel = data.businessModels[0];
            break;
    }

    return {
        plan: `Plan pour un projet ${domain} sur ${duration} mois avec objectif ${objective}`,
        expenses: totalExpenses,
        risks: data.risks,
        solutions: data.solutions,
        businessModel: businessModel,
        roi: roi
    };
}

simulatorForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const domain = document.getElementById("domainSelect").value;
    const capital = parseFloat(document.getElementById("capitalInput").value);
    const duration = parseInt(document.getElementById("durationInput").value);
    const objective = document.getElementById("objectiveSelect").value;

    // Validation des champs
    if (!domain) {
        alert("Veuillez sélectionner un domaine.");
        return;
    }
    if (isNaN(capital) || capital <= 0) {
        alert("Veuillez saisir un capital de départ valide (supérieur à 0).");
        return;
    }
    if (isNaN(duration) || duration <= 0) {
        alert("Veuillez saisir une durée valide (supérieure à 0).");
        return;
    }
    if (!objective) {
        alert("Veuillez sélectionner un objectif.");
        return;
    }

    const simulation = generateSimulation(domain, capital, duration, objective);

    simulationResult.innerHTML = `
        <h3>${simulation.plan}</h3>
        <p><strong>Dépenses estimées :</strong> ${simulation.expenses.toFixed(2)} FCFA</p>
        <p><strong>Risques principaux :</strong></p>
        <ul>${simulation.risks.map(risk => `<li>${risk}</li>`).join('')}</ul>
        <p><strong>Solutions proposées :</strong></p>
        <ul>${simulation.solutions.map(solution => `<li>${solution}</li>`).join('')}</ul>
        <p><strong>Modèle d'affaires suggéré :</strong> ${simulation.businessModel}</p>
        <p><strong>ROI estimé par mois :</strong> ${simulation.roi.toFixed(2)} FCFA</p>
    `;
});

// Supprimer un projet avec confirmation
function deleteProject(index) {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce projet ?")) {
        projects.splice(index, 1);
        localStorage.setItem("projects", JSON.stringify(projects));
        displayProjects();
    }
}

// Fonction de basculement du thème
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

// Charger le thème sauvegardé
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

// Ajouter l'événement d'ajout initial
form.addEventListener("submit", addProjectHandler);
