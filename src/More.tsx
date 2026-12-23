import type { Language } from './profile'

type Topic = {
  title: string
  text: string
  photos?: { src: string; caption: string; alt: string }[]
}
type Card = { title: string; introduction: string; topics: Topic[] }

// Public summaries only. Keep the full editorial catalogue out of the web build.
const cards: Record<Language, Card[]> = {
  fr: [
    {
      title: 'Technicité',
      introduction: 'Comment je conçois et teste une solution.',
      topics: [
        { title: 'Data science et machine learning', text: 'Je m’appuie sur les mathématiques appliquées et les statistiques pour modéliser un problème, comparer des modèles et évaluer leurs résultats.' },
        { title: 'Ingénierie logicielle et MLOps', text: 'Pour industrialiser un modèle, je travaille sur les pipelines de données, les tests automatisés, le déploiement et le suivi en production.' },
        { title: 'Conception et gestion de projet', text: 'Je m’inspire de la conduite de travaux pour identifier les contraintes d’un projet et les expertises à réunir.' },
        { title: 'Apprentissage et autonomie', text: 'Je distingue ce que je sais faire seul de ce que je réalise avec l’aide de l’IA. Je cherche à comprendre chaque solution pour gagner en autonomie.' },
      ],
    },
    {
      title: 'Centres d’intérêt',
      introduction: 'Voyages, ski alpin, sciences et entrepreneuriat.',
      topics: [
        { title: 'Voyages et découvertes', text: 'Europe de l’Ouest, notamment l’Allemagne. Grèce en 2022, Italie en 2023, Vietnam, Laos et Thaïlande en 2025, puis voyages en France en 2026.' },
        { title: 'Sport et montagne', text: 'Je pratique le ski alpin, notamment aux Deux Alpes et à La Plagne.' },
        { title: 'Sciences et technologies', text: 'Les mathématiques, la physique et l’intelligence artificielle m’intéressent pour ce qu’elles révèlent du fonctionnement des systèmes techniques.' },
        { title: 'Entrepreneuriat', text: 'Je m’intéresse à la conception de projets et à l’innovation, de l’idée initiale à sa réalisation.' },
      ],
    },
    {
      title: 'Aspirations',
      introduction: 'Ce que je recherche dans une équipe et dans un projet.',
      topics: [
        { title: 'Contribuer à des projets utiles', text: 'Je reste ouvert à différents métiers et secteurs. Ce qui compte pour moi, c’est de comprendre à qui mon travail sera utile et comment.' },
        { title: 'Apprendre avec les autres', text: 'Je recherche des problèmes stimulants et des collègues auprès de qui progresser, sur le plan technique comme sur le plan humain.' },
        { title: 'Prendre des initiatives', text: 'Je souhaite avoir l’autonomie nécessaire pour expérimenter et apprendre de mes erreurs, tout en préservant un équilibre entre vie professionnelle et objectifs personnels.' },
      ],
    },
    {
      title: 'Philosophie',
      introduction: 'Ce que je délègue à l’IA et ce que je vérifie.',
      topics: [
        { title: 'Comprendre les mécanismes', text: 'Quand j’observe un système, je me demande comment ses composants interagissent. Cette curiosité me pousse à apprendre en continu et à relier les principes aux usages.' },
        { title: 'Garder un regard critique', text: 'Pour moi, l’IA augmente les capacités humaines et facilite l’accès au savoir. Avant de lui déléguer une tâche, je définis des critères qui me permettront de vérifier le résultat.' },
        { title: 'Agir en responsabilité', text: 'Je veux rendre les systèmes plus transparents pour celles et ceux qui les utilisent. À mes yeux, réussir implique aussi de ne pas faire subir aux autres les conséquences négatives de ses choix.' },
      ],
    },
  ],
  en: [
    {
      title: 'Technical approach',
      introduction: 'How I turn a problem into a testable solution.',
      topics: [
        { title: 'Data science and machine learning', text: 'I use applied mathematics and statistics to frame problems, compare models and evaluate their results.' },
        { title: 'Software engineering and MLOps', text: 'To bring a model into production, I work on data pipelines, automated testing, deployment and monitoring.' },
        { title: 'Design and project management', text: 'I draw on my experience in construction site management to identify project constraints and the expertise needed to deliver a project.' },
        { title: 'Learning and autonomy', text: 'I distinguish what I can do independently from what I can do with AI assistance. I work to understand each solution so I can become more self-reliant.' },
      ],
    },
    {
      title: 'Interests',
      introduction: 'Travel, downhill skiing, science and entrepreneurship.',
      topics: [
        { title: 'Travel and discovery', text: 'Western Europe, especially Germany. Greece in 2022, Italy in 2023, Vietnam, Laos and Thailand in 2025, then trips in France in 2026.' },
        { title: 'Sport and mountains', text: 'I enjoy downhill skiing, including at Les Deux Alpes and La Plagne.' },
        { title: 'Science and technology', text: 'I am drawn to mathematics, physics and artificial intelligence for what they reveal about how technical systems work.' },
        { title: 'Entrepreneurship', text: 'I am interested in project design and innovation, from the first idea through to implementation.' },
      ],
    },
    {
      title: 'Aspirations',
      introduction: 'What I look for in a team and a project.',
      topics: [
        { title: 'Contributing to useful projects', text: 'I am open to different roles and industries. I want to understand who will benefit from my work and how.' },
        { title: 'Learning with others', text: 'I look for intellectually challenging problems and colleagues who can help me grow both technically and personally.' },
        { title: 'Taking initiative', text: 'I want the freedom to experiment and learn from mistakes while balancing professional ambitions with personal goals.' },
      ],
    },
    {
      title: 'Philosophy',
      introduction: 'What I delegate to AI and what I check myself.',
      topics: [
        { title: 'Understanding mechanisms', text: 'When I look at a system, I wonder how its parts interact. Curiosity keeps me learning and connecting underlying principles to real uses.' },
        { title: 'Thinking critically', text: 'I see AI as a way to extend human capabilities and make knowledge easier to access. Before delegating a task to AI, I define criteria to check the result.' },
        { title: 'Taking responsibility', text: 'I want to make systems more transparent to the people using them. To me, success also means avoiding harm to others through the choices I make.' },
      ],
    },
  ],
}

export const moreLabel = { fr: 'En savoir plus', en: 'More about me' }

export function More({ language }: { language: Language }) {
  return (
    <section className="band" id="more" aria-labelledby="more-title" tabIndex={-1}>
      <div className="shell section">
        <h2 id="more-title">{moreLabel[language]}</h2>
        <div className="more-grid">
          {cards[language].map((card, index) => (
            <details key={index}>
              <summary>
                <span>{card.title}</span>
                <small>{card.introduction}</small>
              </summary>
              <dl>{card.topics.map(topic => (
                <div key={topic.title}>
                  <dt>{topic.title}</dt>
                  <dd>{topic.text}
                    {topic.photos?.map(photo => (
                      <figure key={photo.src}>
                        <img loading="lazy" src={photo.src} alt={photo.alt}/>
                        <figcaption>{photo.caption}</figcaption>
                      </figure>
                    ))}
                  </dd>
                </div>
              ))}</dl>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
