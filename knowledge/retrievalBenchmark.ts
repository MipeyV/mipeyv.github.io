import type { Language } from './schema'

export type RetrievalQuestion = {
  id: string; language: Language; question: string; relevant: readonly string[]
}
const pair=(id:string,fr:string,en:string,relevant:readonly string[]):RetrievalQuestion[]=>[
  {id:`${id}-fr`,language:'fr',question:fr,relevant},
  {id:`${id}-en`,language:'en',question:en,relevant},
]
// Annotated against the public catalogue before implementing the ranker.
// Equivalent FR/EN questions belong to the same split.
export const developmentQuestions = [
  ...pair('dev01','Quelle est son expérience en MLOps ?','What is his experience in MLOps?',['experience:applied-ml','skill:mlops','project:notebook-to-kedro']),
  ...pair('dev02','Quels projets de Deep Learning a-t-il réalisés ?','What deep learning projects has he completed?',['project:fgi-deepfake']),
  ...pair('dev03','Quelles sont ses compétences en mathématiques appliquées ?','What are his skills in applied mathematics?',['education:engineering-degree-mathematics','education:engineering-degree','skill:applied-maths','transferable:applied-maths','skill:optimization','skill:statistics','education:ats']),
  ...pair('dev04','Quel est son niveau déclaré en SQL ?','What is his self-assessed level in SQL?',['assessment:sql']),
  ...pair('dev05','Quel est son niveau déclaré en Python ?','What is his declared Python proficiency?',[]),
  ...pair('dev06','Quel est son salaire chez Direct Assurance ?','What is his salary at Direct Assurance?',[]),
  ...pair('dev07','Quel projet convertit des notebooks en pipelines Kedro ?','Which project converts notebooks into Kedro pipelines?',['project:notebook-to-kedro']),
  ...pair('dev08','Quels enseignements en IA et informatique a-t-il suivis ?','What AI and computer science coursework has he taken?',['education:engineering-degree-ai-computing','education:engineering-degree']),
]
export const evaluationQuestions = [
  ...pair('eval01','Comment a-t-il industrialisé des pipelines ML ?','How has he productionised ML pipelines?',['experience:applied-ml','skill:mlops','project:notebook-to-kedro']),
  ...pair('eval02','Quelle expérience a-t-il en conduite de travaux ?','What experience does he have in construction site management?',['experience:site-management','experience:site-work']),
  ...pair('eval03','Quel projet concerne la prévision de volatilité financière ?','Which project forecasts financial volatility?',['project:financial-mdl']),
  ...pair('eval04','Quel projet traite de la détection de deepfakes audio-visuels ?','Which project investigates audiovisual deepfake detection?',['project:fgi-deepfake']),
  ...pair('eval05','Quelle formation a-t-il en génie civil ?','What education does he have in civil engineering?',['education:civil-engineering']),
  ...pair('eval06','Quelles langues parle-t-il ?','Which languages does he speak?',['profile:languages']),
  ...pair('eval07','Quel bénévolat est mentionné dans le CV ?','What volunteering is listed in his CV?',['interest:community-engagement']),
  ...pair('eval08','Quelle est son autoévaluation PyTorch ?','What is his PyTorch self-assessment?',['assessment:pytorch']),
  ...pair('eval09','Quel est son niveau d’autonomie en MLOps sans IA ?','What is his autonomous proficiency in MLOps without AI?',[]),
  ...pair('eval10','Combien d’années d’expérience a-t-il en Python ?','How many years of Python experience does he have?',[]),
  ...pair('eval11','A-t-il travaillé chez Google ?','Has he worked at Google?',[]),
  ...pair('eval12','Où trouver son profil GitHub ?','Where can I find his GitHub profile?',['profile:professional-links']),
]
// Independent expected primary sources for annotated concepts. These are source
// identifiers rather than ranker-generated expectations.
export const expectedCitations:Record<string,string> = {
  'experience:applied-ml':'portfolio:experience:applied-ml',
  'skill:mlops':'portfolio:opportunities',
  'project:notebook-to-kedro':'portfolio:project:notebook-to-kedro',
  'project:fgi-deepfake':'portfolio:project:fgi-deepfake',
  'project:financial-mdl':'portfolio:project:financial-mdl',
  'education:engineering-degree-mathematics':'cv',
  'education:engineering-degree-ai-computing':'cv',
  'education:engineering-degree':'portfolio:education:engineering-degree',
  'education:ats':'portfolio:education:ats',
  'skill:applied-maths':'portfolio:skills',
  'transferable:applied-maths':'portfolio:opportunities',
  'skill:optimization':'portfolio:skills','skill:statistics':'portfolio:skills',
  'assessment:sql':'portfolio:assessments','assessment:pytorch':'portfolio:assessments',
  'experience:site-management':'portfolio:experience:site-management','experience:site-work':'portfolio:experience:site-work',
  'education:civil-engineering':'portfolio:education:civil-engineering',
  'profile:languages':'cv','interest:community-engagement':'cv','profile:professional-links':'portfolio:contact',
}
