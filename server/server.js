import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

app.post("/api/generate-plan", async (req, res) => {
  try {
    const { domain, capital, duration, objective, projectName } = req.body;

    const prompt = `
Tu es un expert en création d'entreprise au Bénin.
Crée un business plan complet et détaillé comprenant :

1. Executive Summary (clair et concis)
2. Description du projet
3. Étude du marché local (Bénin)
4. Plan marketing détaillé
5. Plan d'action mois par mois (sur ${duration} mois)
6. Budget complet (répartition du capital ${capital} FCFA)
7. Prévisions financières
8. Stratégie de croissance
9. Risques et mitigations

Détails fournis :
- Domaine : ${domain}
- Capital : ${capital} FCFA
- Objectif du projet : ${objective}
- Nom du projet : ${projectName || "Projet sans nom"}

Donne un plan extrêmement professionnel, structuré et bien rédigé.
    `;

    const result = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Tu es un assistant expert en business plan." },
          { role: "user", content: prompt }
        ],
        max_tokens: 1500,
      }),
    });

    const json = await result.json();
    const text = json?.choices?.[0]?.message?.content || "Erreur IA";

    res.json({
      planHtml: `<pre style="white-space:pre-wrap;font-size:15px;">${text}</pre>`,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors de l'appel à l'IA" });
  }
});

app.listen(3000, () => {
  console.log("🚀 Serveur IA démarré sur http://localhost:3000");
});
