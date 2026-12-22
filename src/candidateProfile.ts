import { profile } from './profile'
import type { Language } from './profile'

export type EvidenceKind = 'experience' | 'education' | 'project' | 'declared-skill' | 'aspiration'
export type Evidence = {
  id: string
  kind: EvidenceKind
  title: string
  description: string
  href: string
}
export type Capability = {
  id: string
  label: string
  relation: 'documented' | 'transferable'
  sourceIds: readonly string[]
}

// This index only uses content approved for the public portfolio.
// A documented claim is not a quantified proficiency assessment.
const capabilities = [
  { id: 'predictive-modelling', label: { fr: 'Modélisation prédictive', en: 'Predictive modelling' }, relation: 'documented', sourceIds: ['applied-ml', 'financial-mdl'] },
  { id: 'model-evaluation', label: { fr: 'Évaluation de modèles', en: 'Model evaluation' }, relation: 'documented', sourceIds: ['applied-ml', 'financial-mdl', 'fgi-deepfake'] },
  { id: 'mlops', label: { fr: 'Industrialisation de pipelines ML', en: 'ML pipeline engineering' }, relation: 'documented', sourceIds: ['applied-ml', 'notebook-to-kedro'] },
  { id: 'deep-learning', label: { fr: 'Deep learning multimodal', en: 'Multimodal deep learning' }, relation: 'documented', sourceIds: ['fgi-deepfake'] },
  { id: 'applied-maths', label: { fr: 'Mathématiques appliquées et optimisation', en: 'Applied mathematics and optimisation' }, relation: 'transferable', sourceIds: ['engineering-degree', 'ats', 'financial-mdl'] },
  { id: 'experimentation', label: { fr: 'Démarche expérimentale', en: 'Experimental methodology' }, relation: 'transferable', sourceIds: ['financial-mdl', 'fgi-deepfake'] },
  { id: 'practical-problem-solving', label: { fr: 'Résolution de problèmes concrets', en: 'Practical problem-solving' }, relation: 'transferable', sourceIds: ['civil-engineering', 'site-management', 'site-work'] },
] as const

export function candidateProfile(language: Language) {
  const copy = profile[language]
  const interests = copy.profile.find(item => item.label === (language === 'fr' ? 'Intérêts' : 'Interests'))
  const evidence: Evidence[] = [
    ...copy.experience.map(entry => ({
      id: entry.id, kind: 'experience' as const, title: entry.title,
      description: entry.description, href: '#' + entry.id,
    })),
    ...copy.education.map(entry => ({
      id: entry.id, kind: 'education' as const, title: entry.title,
      description: entry.description, href: '#' + entry.id,
    })),
    ...copy.projects.map(project => ({
      id: project.id, kind: 'project' as const, title: project.title,
      description: [project.description, project.tools.join(' · ')].join(' — '), href: project.url,
    })),
    { id: 'skills', kind: 'declared-skill', title: copy.nav.skills, description: copy.skills.flatMap(group => group.items).join(' · '), href: '#skills' },
    { id: 'aspirations', kind: 'aspiration', title: copy.aboutTitle, description: copy.about, href: '#about' },
    ...(interests ? [{ id: 'career-interests', kind: 'aspiration' as const, title: interests.label, description: interests.value, href: '#top' }] : []),
  ]
  return {
    evidence,
    capabilities: capabilities.map((capability): Capability => ({
      id: capability.id, label: capability.label[language], relation: capability.relation, sourceIds: capability.sourceIds,
    })),
    declaredSkills: copy.skills.flatMap(group => group.items),
    aspirations: { description: copy.about, sourceId: 'aspirations' },
    // No target or skill gap should be inferred without an actual opportunity and review.
    developmentTargets: [] as string[],
  }
}
