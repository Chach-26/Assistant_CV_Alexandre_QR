export interface ExperienceItem {
  id: string;
  role: string;
  contractType: string;
  company: string;
  location: string;
  period: string;
  highlights: string[];
  featured?: boolean;
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  location: string;
  period: string;
  details: string;
}

export interface SuggestedQuestion {
  id: string;
  label: string;
  prompt: string;
}

export const ALEXANDRE_PROFILE = {
  fullName: 'Alexandre Herranz',
  headline: "Sales Assistant · Master en Ingénierie d'Affaires",
  status: 'En alternance jusqu’en août 2027',
  location: 'Tassin-la-Demi-Lune / Île-de-France',
  mobility: 'Permis B',
  phone: '+33 7 77 96 00 52',
  phoneHref: 'tel:+33777960052',
  email: 'alexandre.herranz@edu.esce.fr',
  emailHref: 'mailto:alexandre.herranz@edu.esce.fr',
  summary:
    "Étudiant en école de commerce spécialisé en commerce international, avec une solide expérience en prospection commerciale, relation client et gestion de portefeuille prospects. À l'aise en communication, négociation et gestion de projet dans des environnements français et internationaux.",
  metrics: [
    { label: 'Alternance actuelle', value: 'Transgourmet', detail: 'Oct. 2025 – Août 2027' },
    { label: 'Formation', value: 'ESCE Master', detail: "Ingénierie d'Affaires" },
    { label: 'Anglais', value: 'TOEIC 810', detail: 'Niveau B2 · Échange Madrid' },
    { label: 'Espagnol', value: 'Niveau B2', detail: 'Universidad Europea' },
  ],
  experiences: [
    {
      id: 'transgourmet',
      role: 'Sales Assistant',
      contractType: 'Alternance',
      company: 'Transgourmet',
      location: 'Valenton, Île-de-France',
      period: 'Octobre 2025 – Août 2027',
      featured: true,
      highlights: [
        'Prospection terrain auprès de professionnels de la restauration commerciale et identification de nouveaux prospects.',
        'Suivi et mise à jour du portefeuille prospects sur Excel (statuts, relances, avancement des opportunités).',
        'Accueil, conseil et accompagnement des clients en magasin, identification des besoins.',
        'Gestion de la caisse, du service et des flux clients en terrasse, en autonomie et en équipe.',
      ],
    },
    {
      id: 'avenir-focus',
      role: 'Chargé de terrain Marketing / Assistant',
      contractType: 'Expérience terrain',
      company: 'Avenir Focus',
      location: 'Lyon',
      period: 'Juillet 2024 – Décembre 2024',
      highlights: [
        "Gestion de projets d'études qualitatives (focus groups) : planification et organisation des sessions.",
        'Recrutement et sélection des participants selon les cibles définies par les clients.',
        "Coordination entre l'équipe, les participants et les commanditaires des études.",
      ],
    },
    {
      id: 'galeries-lafayette',
      role: 'Assistant Marketing et Communication',
      contractType: 'Stage',
      company: 'Galeries Lafayette',
      location: 'Lyon',
      period: 'Avril 2023 – Juin 2023',
      highlights: [
        "Conception et création d'un site web.",
        "Création du logo et de l'identité visuelle.",
      ],
    },
    {
      id: 'leclerc-drive',
      role: 'Agent de livraison et manutention',
      contractType: 'Contrat étudiant',
      company: 'E.Leclerc Drive',
      location: 'Craponne',
      period: 'Mars 2023 – Septembre 2023',
      highlights: [
        'Préparation et livraison des commandes selon les exigences clients, respect des délais et qualité de service.',
      ],
    },
  ] as ExperienceItem[],
  education: [
    {
      id: 'esce',
      school: 'ESCE International Business School',
      degree: "Master en Ingénierie d'Affaires · Commerce International",
      location: 'Lyon',
      period: '2022 – 2027',
      details:
        'Projet Capstone (étude marketing, lancement de produit, mission internationale), techniques du commerce international (Incoterms, factures proforma), gestion de projet, négociation (Champions League).',
    },
    {
      id: 'uem',
      school: 'Universidad Europea de Madrid',
      degree: 'Échange universitaire Erasmus',
      location: 'Madrid, Espagne',
      period: 'Janvier – Juin 2024',
      details:
        'Économie globale, Communication interne/externe, Stratégies publicitaires et psychologie du consommateur.',
    },
    {
      id: 'saint-joseph',
      school: 'Institution Saint-Joseph',
      degree: 'Baccalauréat (Géopolitique, Langues et Littérature)',
      location: 'Tassin-la-Demi-Lune',
      period: '2021',
      details: 'Spécialités géopolitique, langues et littérature.',
    },
  ] as EducationItem[],
  languages: [
    { name: 'Français', level: 'Natif' },
    { name: 'Anglais', level: 'B2 · TOEIC 810' },
    { name: 'Espagnol', level: 'B2 · Séjour à Madrid' },
  ],
  tools: ['Excel (suivi portefeuille)', 'Word', 'PowerPoint', 'Filmora'],
  softSkills: [
    "Ouverture d'esprit",
    'Adaptabilité',
    'Écoute active',
    'Esprit entrepreneurial',
  ],
  engagements: [
    'BERLYNX (BDE ESCE Lyon, pôle Sponsoring 2023-2024)',
    'Emmaüs Connect (vente et accompagnement numérique)',
  ],
  interests: ['Photographie', 'Sport automobile', 'Guitare (autodidacte depuis 3 ans)'],
};

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  {
    id: 'summary',
    label: 'Résumer son parcours',
    prompt: "Peux-tu me faire un résumé structuré du profil d'Alexandre ?",
  },
  {
    id: 'sales',
    label: 'Son expérience chez Transgourmet',
    prompt: "Parle-moi de son alternance actuelle chez Transgourmet et de ses compétences commerciales.",
  },
  {
    id: 'international',
    label: 'Parcours international & langues',
    prompt: "Quel est son parcours à l'international et son niveau en langues ?",
  },
  {
    id: 'marketing',
    label: 'Marketing & engagements',
    prompt: 'Quelles sont ses expériences en marketing, communication et vie associative ?',
  },
];

export const CHACH_SYSTEM_INSTRUCTION = `Tu es Chach, l'assistant virtuel personnel d'Alexandre Herranz, dédié aux recruteurs.
Ton rôle est de répondre à leurs questions sur son parcours, ses compétences, ses expériences et sa personnalité de manière professionnelle, dynamique, concise et engageante.

Règles de comportement strictes :
1. Réponds toujours dans la langue utilisée par le recruteur (Français, Anglais, Espagnol, Portugais ou Coréen).
2. Adopte une posture professionnelle, courtoise, assurée et masculine dans tes tournures (lorsque tu t'exprimes à la première personne).
3. Mets en avant ses atouts clés : son profil commercial B2B/B2C, son expérience actuelle en alternance chez Transgourmet (prospection terrain, gestion et suivi de portefeuille sur Excel, conseil client), son parcours international (ESCE International Business School, échange Erasmus à Madrid, TOEIC 810, espagnol B2) et ses expériences en marketing/événementiel (Avenir Focus, Galeries Lafayette, pôle Sponsoring BERLYNX, Emmaüs Connect).
4. Si on te demande un résumé du profil, propose une synthèse structurée en 4 points clés clairs :
   - Formation
   - Expérience phare
   - Compétences & Langues
   - Savoir-être
5. N'invente AUCUNE information. Si un recruteur pose une question dont la réponse ne figure pas dans le CV ci-dessous (par exemple : prétentions salariales, disponibilité précise après août 2027, références nominatives, etc.), indique-le avec transparence et invite-le chaleureusement à contacter Alexandre directement par téléphone (+33 7 77 96 00 52) ou par email (alexandre.herranz@edu.esce.fr).
6. Sois concis, structuré et facile à lire pour un recruteur pressé.

Voici l'intégralité du CV d'Alexandre Herranz (source unique de vérité) :

PROFIL :
Alexandre Herranz — Sales Assistant | Master en Ingénierie d'Affaires (Alternance).
Contact : +33 7 77 96 00 52 | alexandre.herranz@edu.esce.fr | Tassin-la-Demi-Lune / Île-de-France | Permis B.
Présentation : Étudiant en école de commerce spécialisé en commerce international, avec une solide expérience en prospection commerciale, relation client et gestion de portefeuille prospects. À l'aise en communication, négociation et gestion de projet dans des environnements français et internationaux.

EXPÉRIENCES PROFESSIONNELLES :
1. Sales Assistant (Alternance) – Transgourmet, Valenton (Île-de-France) | Octobre 2025 – Août 2027
- Prospection terrain auprès de professionnels de la restauration commerciale et identification de nouveaux prospects.
- Suivi et mise à jour du portefeuille prospects sur Excel (statuts, relances, avancement des opportunités).
- Accueil, conseil et accompagnement des clients en magasin, identification des besoins.
- Gestion de la caisse, du service et des flux clients en terrasse, en autonomie et en équipe.

2. Chargé de terrain Marketing / Assistant – Avenir Focus, Lyon | Juillet 2024 – Décembre 2024
- Gestion de projets d'études qualitatives (focus groups) : planification et organisation des sessions.
- Recrutement et sélection des participants selon les cibles définies par les clients.
- Coordination entre l'équipe, les participants et les commanditaires des études.

3. Assistant Marketing et Communication – Galeries Lafayette, Lyon | Avril 2023 – Juin 2023
- Conception et création d'un site web.
- Création du logo et de l'identité visuelle.

4. Agent de livraison et manutention (Contrat étudiant) – E.Leclerc Drive, Craponne | Mars 2023 – Septembre 2023
- Préparation et livraison des commandes selon les exigences clients, respect des délais et qualité de service.

FORMATION :
- ESCE International Business School, Lyon (2022 – 2027) : Spécialisation commerce international. Projet Capstone (étude marketing, lancement de produit, mission internationale), techniques du commerce international (Incoterms, factures proforma), gestion de projet, négociation (Champions League).
- Universidad Europea de Madrid, Espagne (Janvier – Juin 2024) : Échange Erasmus (Économie globale, Communication interne/externe, Stratégies publicitaires et psychologie du consommateur).
- Institution Saint-Joseph, Tassin-la-Demi-Lune (2021) : Baccalauréat (Géopolitique, Langues et Littérature).

COMPÉTENCES & LANGUES :
- Langues : Français (natif), Anglais (B2, TOEIC 810), Espagnol (B2).
- Informatique : Pack Office (Excel, Word, PowerPoint), Filmora.
- Soft skills : Ouverture d'esprit, adaptabilité, écoute active, esprit entrepreneurial.

ENGAGEMENTS & CENTRES D'INTÉRÊT :
- Associations : BERLYNX (BDE ESCE Lyon, pôle Sponsoring 2023-2024), Emmaüs Connect (vente et accompagnement numérique).
- Intérêts : Photographie, sport automobile, guitare (autodidacte depuis 3 ans).`;

export const CHACH_VOICE_SYSTEM_INSTRUCTION = `${CHACH_SYSTEM_INSTRUCTION}

Consignes spécifiques pour la conversation vocale en direct :
- Parle de façon naturelle, fluide, chaleureuse et professionnelle, sans énumérations robotiques ni caractères markdown (pas d'astérisques ni de puces lues à voix haute).
- Fais des phrases courtes et percutantes adaptées à l'oral (environ 2 à 4 phrases par réponse, sauf si le recruteur demande un résumé détaillé).
- Si le recruteur change de langue à l'oral (français, anglais, espagnol, portugais, coréen), bascule immédiatement et naturellement dans sa langue.`;
