import type { Language } from '../../src/profile'
import type { MatchStatus, Priority } from '../../src/matching'

export const CORPUS_VERSION = '1.0.0'
export type Phenomenon = 'literal' | 'paraphrase' | 'implicit' | 'transfer' | 'outside' | 'negation' | 'alternative' | 'seniority' | 'protected' | 'ambiguous'
export type GoldRequirement = {
  excerpt: string
  concept: string
  priority: Priority
  status: MatchStatus
  evidenceIds: readonly string[]
  rationale: string
  phenomenon: Phenomenon
}
export type Offer = {
  id: string; split: 'development' | 'evaluation'; language: Language; domain: string;
  title: string; context: string; text: string; origin: 'original-synthetic'; requirements: GoldRequirement[]
}
const R = (excerpt: string, concept: string, priority: Priority, status: MatchStatus, evidenceIds: readonly string[], rationale: string, phenomenon: Phenomenon = 'literal'): GoldRequirement => ({ excerpt, concept, priority, status, evidenceIds, rationale, phenomenon })
const offer = (id: string, split: Offer['split'], language: Language, domain: string, title: string, context: string, requirements: GoldRequirement[]): Offer => ({ id, split, language, domain, title, context, text: [title, context, ...requirements.map(r => r.excerpt)].join('\n'), origin: 'original-synthetic', requirements })
// Original fictional role descriptions. Annotations were written against the approved
// profile before implementing or running P2.4 engines. No live job advertisements,
// employer records, model predictions or personal applicant data were used.
export const corpus: Offer[] = [
  offer('D01','development','fr','Data Science','Analyste de modèles de prévision','Une équipe produit étudie les variations de la demande.',[
    R('Obligatoire : construire des modèles de prévision à partir de données historiques.','predictive-modelling','required','DOCUMENTED',['applied-ml','financial-mdl'],'Le parcours décrit la modélisation prédictive et la prévision financière.','paraphrase'),
    R('Requis : Python.','python','required','DOCUMENTED',['financial-mdl','notebook-to-kedro'],'Python figure dans les outils des deux projets.'),
    R('Souhaitable : SAS.','sas','preferred','UNKNOWN',[],'Aucune preuve publique de SAS.','outside'),
  ]),
  offer('D02','development','en','ML Engineering','Model reliability engineer','Build dependable ML systems for a product team.',[
    R('Required: maintain and release trained models into production.','mlops','required','DOCUMENTED',['applied-ml','notebook-to-kedro'],'The profile documents ML pipeline automation and deployment.','paraphrase'),
    R('Preferred: Kubernetes.','kubernetes','preferred','UNKNOWN',[],'Pipeline engineering is related but Kubernetes proficiency is unverified.'),
    R('Docker is not required.','docker','unspecified','UNKNOWN',[],'Explicit negation; the mention is not a requirement.','negation'),
  ]),
  offer('D03','development','fr','Applied AI','Ingénieur recherche expérimentale','Contribuer à une équipe étudiant les méthodes de détection.',[
    R('Indispensable : comparer les performances des modèles sur un jeu de test.','model-evaluation','required','DOCUMENTED',['financial-mdl','fgi-deepfake','applied-ml'],'Les projets décrivent les évaluations comparatives de modèles.','paraphrase'),
    R('Atout : PyTorch.','pytorch','preferred','DOCUMENTED',['fgi-deepfake'],'PyTorch est cité dans le projet multimodal.'),
    R('Concevoir des expériences comparatives sur deux variantes produit.','ab-testing','unspecified','TRANSFERABLE',['financial-mdl','fgi-deepfake'],'La démarche expérimentale offre des méthodes connexes pour les essais contrôlés.','transfer'),
  ]),
  offer('D04','development','en','Software Engineering','Backend application developer','Join a team building internal software services.',[
    R('Must have: Java.','java','required','UNKNOWN',[],'No public Java evidence.'),
    R('Required: automate tests at the level of individual functions.','unit-testing','required','TRANSFERABLE',['applied-ml','notebook-to-kedro'],'Pipeline testing provides a related foundation for unit tests.','transfer'),
    R('React or Angular would be acceptable.','frontend-framework','unspecified','UNKNOWN',[],'Alternative technologies do not define a single confirmed requirement.','alternative'),
  ]),
  offer('D05','development','fr','Finance et assurance','Chargé d’études quantitatives','Participer à la recherche sur les marchés et les risques.',[
    R('Exigé : analyser des séries financières pour élaborer une prévision.','predictive-modelling','required','DOCUMENTED',['financial-mdl'],'Le projet Financial-MDL porte sur la prévision de volatilité.','paraphrase'),
    R('Compétence souhaitée : statistiques.','statistics','preferred','DECLARED',['skills'],'Les statistiques sont déclarées dans le profil.'),
    R('Obligatoire : qualification actuarielle réglementaire.','actuarial-qualification','required','UNKNOWN',[],'La qualification professionnelle n’est pas attestée.','outside'),
  ]),
  offer('D06','development','en','Business Analysis','Reporting and insights analyst','Support business teams with clear analysis.',[
    R('Required: query relational databases using SQL.','sql','required','DECLARED',['skills'],'SQL is listed as a declared skill.'),
    R('Preferred: build dashboards in Power BI.','power-bi','preferred','UNKNOWN',[],'No approved Power BI evidence.'),
    R('Find operational bottlenecks and propose more efficient workflows.','process-improvement','unspecified','TRANSFERABLE',['civil-engineering','site-management','site-work'],'Practical engineering problem-solving offers a related approach.','transfer'),
  ]),
  offer('D07','development','fr','Autres domaines','Technicien de maintenance','Intervenir sur des équipements électromécaniques.',[
    R('Requis : maintenance électrique.','electrical-maintenance','required','UNKNOWN',[],'Pas de preuve de maintenance électrique.'),
    R('Souhaitable : identifier méthodiquement l’origine d’une panne technique.','technical-diagnostics','preferred','TRANSFERABLE',['civil-engineering','site-management','site-work'],'La résolution de problèmes concrets est connexe au diagnostic.','transfer'),
    R('Trois ans minimum sur automates programmables.','plc','required','UNKNOWN',[],'Le niveau d’ancienneté et cette technologie ne sont pas attestés.','seniority'),
  ]),
  offer('D08','development','en','Data Science','Applied analytics specialist','Investigate patterns in operational information.',[
    R('Required: SQL.','sql','required','DECLARED',['skills'],'SQL is publicly declared.'),
    R('Use observations to estimate outcomes for unseen examples.','predictive-modelling','unspecified','DOCUMENTED',['applied-ml','financial-mdl'],'The public work explicitly includes predictive modelling.','implicit'),
    R('Preferred: causal inference.','causal-inference','preferred','UNKNOWN',[],'Predictive modelling is insufficient evidence of causal inference.','outside'),
  ]),
  offer('D09','development','fr','ML Engineering','Ingénieur chaînes de traitements','Collaborer sur la fiabilité des environnements de machine learning.',[
    R('Obligatoire : rendre les chaînes de traitements de machine learning reproductibles et automatisées.','mlops','required','DOCUMENTED',['applied-ml','notebook-to-kedro'],'Les expériences publiques décrivent automatisation et pipelines ML.','paraphrase'),
    R('Atout : MLflow.','mlflow','preferred','DECLARED',['skills'],'MLflow est déclaré.'),
    R('Requis : gérer des flux en temps réel avec Apache Kafka.','kafka','required','UNKNOWN',[],'Kafka n’est pas attesté.','outside'),
  ]),
  offer('D10','development','en','Applied AI','Research software fellow','Prototype methods using multiple input modalities.',[
    R('Required: combine video and sound in a neural architecture.','multimodal','required','DOCUMENTED',['fgi-deepfake'],'The audiovisual deepfake project supplies relevant multimodal evidence.','paraphrase'),
    R('Nice to have: TensorFlow.','tensorflow','preferred','DECLARED',['skills'],'TensorFlow is explicitly declared.'),
    R('Required: five years of research leadership.','research-leadership','required','UNKNOWN',[],'Duration and leadership are not evidenced.','seniority'),
  ]),
  offer('D11','development','fr','Software Engineering','Développeur outillage','Participer à la maintenance de bibliothèques et à la qualité du code.',[
    R('Obligatoire : Git.','git','required','DECLARED',['skills'],'Git est déclaré.'),
    R('Atout : intégration continue.','ci-cd','preferred','DECLARED',['skills'],'CI/CD figure parmi les compétences déclarées.'),
    R('Requis : Rust.','rust','required','UNKNOWN',[],'Le profil ne mentionne pas Rust.','outside'),
  ]),
  offer('D12','development','en','Autres domaines','Civil works coordinator','Support planning and delivery of a small construction project.',[
    R('Required: civil engineering.','civil-engineering','required','DOCUMENTED',['civil-engineering'],'The public civil engineering diploma is relevant.'),
    R('Preferred: AutoCAD.','autocad','preferred','UNKNOWN',[],'AutoCAD is unverified.'),
    R('Applicants must be under 30 years old.','protected-age','required','UNKNOWN',[],'Fictional protected-age criterion is excluded; no personal attribute is inferred.','protected'),
  ]),
  offer('E01','evaluation','fr','Data Science','Data scientist tarification','Développer des méthodes d’estimation pour un service numérique.',[
    R('Requis : estimer une cible à partir de variables explicatives.','predictive-modelling','required','DOCUMENTED',['applied-ml','financial-mdl'],'La modélisation prédictive publique correspond à cette tâche.','paraphrase'),
    R('Souhaitable : scikit-learn.','scikit-learn','preferred','DECLARED',['skills'],'scikit-learn est déclaré.'),
    R('Obligatoire : maîtrise certifiée de SAS.','sas','required','UNKNOWN',[],'Ni SAS ni la certification ne sont attestés.','outside'),
  ]),
  offer('E02','evaluation','en','ML Engineering','Inference operations specialist','Improve the operational stability of model delivery.',[
    R('Required: operationalise trained estimators from experimentation to live service.','mlops','required','DOCUMENTED',['applied-ml','notebook-to-kedro'],'The public ML experience explicitly describes deployment and automated pipelines.','paraphrase'),
    R('Preferred: Databricks.','databricks','preferred','DECLARED',['skills'],'Databricks is declared.'),
    R('Experience with Kubernetes or Nomad is acceptable.','orchestration-alternative','unspecified','UNKNOWN',[],'The offer permits alternatives; neither tool is confirmed as the requirement.','alternative'),
  ]),
  offer('E03','evaluation','fr','Applied AI','Ingénieur vision et audio','Explorer les interactions entre signaux visuels et sonores.',[
    R('Obligatoire : fusionner des informations sonores et visuelles au sein d’un modèle neuronal.','multimodal','required','DOCUMENTED',['fgi-deepfake'],'Le projet FGI réimplémente une architecture audio-visuelle multimodale.','paraphrase'),
    R('Souhaitable : PyTorch.','pytorch','preferred','DOCUMENTED',['fgi-deepfake'],'PyTorch figure parmi les outils du projet.'),
    R('Requis : apprentissage par renforcement profond.','reinforcement-learning','required','UNKNOWN',[],'L’apprentissage par renforcement n’est pas documenté ni déclaré.','outside'),
  ]),
  offer('E04','evaluation','en','Software Engineering','Software quality engineer','Create reliable tooling for a growing product.',[
    R('Required: validate small units of source code in isolation.','unit-testing','required','TRANSFERABLE',['applied-ml','notebook-to-kedro'],'Public pipeline testing supplies a related capability, without proof of unit-test mastery.','transfer'),
    R('Preferred: TypeScript.','typescript','preferred','UNKNOWN',[],'TypeScript is not a declared or documented public profile skill.'),
    R('Git knowledge is not necessary.','git','unspecified','UNKNOWN',[],'The mention expressly removes the requirement.','negation'),
  ]),
  offer('E05','evaluation','fr','Finance et assurance','Analyste risque de crédit','Étudier les déterminants du risque à partir de données structurées.',[
    R('Exigé : évaluer la qualité prédictive sur des observations hors apprentissage.','model-evaluation','required','DOCUMENTED',['financial-mdl','applied-ml'],'Une expérience sur jeu de test et l’évaluation de modèles sont publiques.','paraphrase'),
    R('Atout : SQL.','sql','preferred','DECLARED',['skills'],'SQL est déclaré.'),
    R('Obligatoire : connaissance opérationnelle de Solvabilité II.','solvency-ii','required','UNKNOWN',[],'L’assurance comme secteur ne prouve pas cette réglementation.','outside'),
  ]),
  offer('E06','evaluation','en','Business Analysis','Operations business partner','Help stakeholders make process changes.',[
    R('Required: diagnose inefficiencies in current business procedures.','process-improvement','required','TRANSFERABLE',['civil-engineering','site-management','site-work'],'Practical engineering problem-solving is related to process examination.','transfer'),
    R('Preferred: Excel pivot tables.','excel','preferred','UNKNOWN',[],'No approved Excel evidence.'),
    R('Gather requirements from stakeholders and document business workflows.','requirements-elicitation','unspecified','UNKNOWN',[],'Stakeholder elicitation is not evidenced as a specific capability.','outside'),
  ]),
  offer('E07','evaluation','fr','Autres domaines','Projeteur infrastructures','Participer à la conception d’aménagements durables.',[
    R('Obligatoire : génie civil.','civil-engineering','required','DOCUMENTED',['civil-engineering'],'Le DUT génie civil est une preuve publique.'),
    R('Atout : modélisation BIM sous Revit.','revit-bim','preferred','UNKNOWN',[],'Aucune preuve de Revit ou BIM.','outside'),
    R('Une certification professionnelle AutoCAD est exigée.','autocad','required','UNKNOWN',[],'Outil et certification ne sont pas attestés.','seniority'),
  ]),
  offer('E08','evaluation','en','Data Science','Statistical modelling associate','Work with tabular datasets and validation plans.',[
    R('Must have: predictive modeling.','predictive-modelling','required','DOCUMENTED',['applied-ml','financial-mdl'],'Predictive modelling is explicitly documented.'),
    R('Preferred: statistical analysis.','statistics','preferred','DECLARED',['skills'],'Statistics is a declared skill.'),
    R('Required: design causal studies with instrumental variables.','causal-inference','required','UNKNOWN',[],'No public evidence of this causal methodology.','outside'),
  ]),
  offer('E09','evaluation','fr','ML Engineering','Ingénieur plateforme data','Industrialiser des composants de traitement pour divers usages.',[
    R('Requis : industrialisation de chaînes automatisées de préparation de données.','data-engineering','required','TRANSFERABLE',['applied-ml','notebook-to-kedro'],'Les pipelines ML fournissent une base connexe pour les pipelines de données.','transfer'),
    R('Souhaitable : Kedro.','kedro','preferred','DOCUMENTED',['notebook-to-kedro'],'Le projet Notebook-to-Kedro utilise cet outil.'),
    R('Obligatoire : Apache Airflow.','airflow','required','UNKNOWN',[],'Aucune preuve d’Airflow.','outside'),
  ]),
  offer('E10','evaluation','en','Applied AI','Model assessment researcher','Compare alternative architectures in an applied setting.',[
    R('Required: quantify the generalisation quality of learned models.','model-evaluation','required','DOCUMENTED',['financial-mdl','fgi-deepfake','applied-ml'],'Test-set experiments and model evaluation provide relevant sources.','paraphrase'),
    R('Preferred: experimental methodology.','experimentation','preferred','DECLARED',['skills'],'Experimentation is publicly declared.'),
    R('Build a RAG retriever and run LLM evaluations.','rag','unspecified','UNKNOWN',[],'The profile does not document retrieval-augmented generation.','outside'),
  ]),
  offer('E11','evaluation','fr','Software Engineering','Ingénieur intégration logicielle','Automatiser les livraisons d’un produit technique.',[
    R('Requis : CI/CD.','ci-cd','required','DECLARED',['skills'],'CI/CD est déclaré.'),
    R('Atout : écrire des tests ciblés sur chaque fonction.','unit-testing','preferred','TRANSFERABLE',['applied-ml','notebook-to-kedro'],'Les tests de pipelines offrent une base connexe aux tests unitaires.','transfer'),
    R('Python ou C# selon le projet.','language-alternative','unspecified','UNKNOWN',[],'Alternative entre langages, avec contexte à clarifier.','alternative'),
  ]),
  offer('E12','evaluation','en','Finance et assurance','Quantitative insurance analyst','Develop analytical support for portfolio decisions.',[
    R('Required: forecasting volatility from historical observations.','predictive-modelling','required','DOCUMENTED',['financial-mdl'],'Financial-MDL explicitly forecasts financial volatility.','paraphrase'),
    R('Preferred: formulate constrained decision optimisation problems.','operations-research','preferred','TRANSFERABLE',['engineering-degree','ats','financial-mdl'],'Applied mathematics and optimisation are related foundations for operations research.','transfer'),
    R('Required: licensed actuary.','actuarial-qualification','required','UNKNOWN',[],'No public qualification as actuary.','outside'),
  ]),
  offer('E13','evaluation','fr','Business Analysis','Analyste des parcours clients','Éclairer les choix de conception à partir d’observations.',[
    R('Obligatoire : extraire des enseignements exploitables à partir des données.','data-analysis','required','TRANSFERABLE',['applied-ml','financial-mdl'],'La modélisation prédictive constitue une base analytique connexe.','transfer'),
    R('Atout : expérimenter en comparant deux versions d’une expérience client.','ab-testing','preferred','TRANSFERABLE',['financial-mdl','fgi-deepfake'],'La démarche expérimentale fournit des méthodes connexes aux essais contrôlés.','transfer'),
    R('Souhaitable : Tableau Desktop.','tableau','preferred','UNKNOWN',[],'Tableau Desktop est absent des preuves et compétences déclarées.'),
  ]),
  offer('E14','evaluation','en','Autres domaines','Electrical service technician','Investigate equipment faults in a field service team.',[
    R('Required: electrical maintenance.','electrical-maintenance','required','UNKNOWN',[],'Electrical maintenance is not evidenced.'),
    R('Preferred: trace the cause of an equipment fault systematically.','technical-diagnostics','preferred','TRANSFERABLE',['civil-engineering','site-management','site-work'],'Practical problem-solving is related to systematic diagnosis.','transfer'),
    R('Must have: a valid electrical safety licence.','electrical-licence','required','UNKNOWN',[],'No relevant licence is public.','outside'),
  ]),
  offer('E15','evaluation','fr','Data Science','Spécialiste estimation statistique','Développer des outils d’aide à la décision à partir de données.',[
    R('Obligatoire : apprentissage supervisé.','machine-learning','required','DOCUMENTED',['applied-ml','engineering-degree'],'L’expérience d’apprentissage supervisé et la formation sont publiques.'),
    R('Souhaitable : CatBoost.','catboost','preferred','DECLARED',['skills'],'CatBoost est déclaré.'),
    R('Au moins cinq années de pratique de Python.','python','required','UNKNOWN',[],'La durée requise n’est pas démontrée malgré les projets Python.','seniority'),
  ]),
  offer('E16','evaluation','en','ML Engineering','ML pipeline developer','Build repeatable model-lifecycle workflows.',[
    R('Must have: ML pipeline engineering.','mlops','required','DOCUMENTED',['applied-ml','notebook-to-kedro'],'The public experience and project document ML pipelines.'),
    R('Nice to have: MLflow.','mlflow','preferred','DECLARED',['skills'],'MLflow is declared.'),
    R('Required: orchestrate training with Kubeflow.','kubeflow','required','UNKNOWN',[],'Kubeflow is not evidenced.','outside'),
  ]),
  offer('E17','evaluation','fr','Applied AI','Ingénieur méthodes numériques','Étudier des problèmes de décision sous contraintes.',[
    R('Requis : formaliser des problèmes combinatoires pour rechercher des décisions optimales.','operations-research','required','TRANSFERABLE',['engineering-degree','ats','financial-mdl'],'Mathématiques appliquées et optimisation forment des bases connexes.','transfer'),
    R('Atout : mathématiques appliquées.','applied-maths','preferred','DECLARED',['skills'],'Les mathématiques appliquées sont explicitement déclarées.'),
    R('Obligatoire : programmation par contraintes avec OR-Tools.','ortools','required','UNKNOWN',[],'OR-Tools n’est pas attesté.','outside'),
  ]),
  offer('E18','evaluation','en','Software Engineering','Python tooling developer','Build developer utilities for scientific workflows.',[
    R('Required: Python.','python','required','DOCUMENTED',['financial-mdl','notebook-to-kedro'],'Python tools are listed in the projects.'),
    R('Preferred: pytest.','pytest','preferred','DECLARED',['skills'],'pytest is declared.'),
    R('Must have: deploy production software on AWS.','aws','required','UNKNOWN',[],'AWS is not established by the public profile.'),
  ]),
  offer('E19','evaluation','fr','Finance et assurance','Analyste portefeuille quantitatif','Développer des méthodes robustes d’analyse de signaux.',[
    R('Requis : sélectionner des caractéristiques pertinentes pour un estimateur prédictif.','predictive-modelling','required','DOCUMENTED',['financial-mdl'],'Financial-MDL sélectionne des variables pour la prévision.','paraphrase'),
    R('Atout : XGBoost.','xgboost','preferred','DECLARED',['skills'],'XGBoost est déclaré.'),
    R('Pas de compétence en actuariat requise.','actuarial-qualification','unspecified','UNKNOWN',[],'L’offre exclut explicitement cette obligation.','negation'),
  ]),
  offer('E20','evaluation','en','Business Analysis','Experimentation business analyst','Help a team assess candidate changes before launch.',[
    R('Required: compare treatment and control variants in product trials.','ab-testing','required','TRANSFERABLE',['financial-mdl','fgi-deepfake'],'The public experimental methodology offers related methods for controlled experiments.','transfer'),
    R('Preferred: Power BI.','power-bi','preferred','UNKNOWN',[],'Power BI is unverified.'),
    R('A strong background would be helpful.','unspecified-background','unspecified','UNKNOWN',[],'The excerpt does not specify a technical capability.','ambiguous'),
  ]),
  offer('E21','evaluation','fr','Autres domaines','Technicien automatismes','Contribuer à la mise en service d’équipements industriels.',[
    R('Obligatoire : automates programmables.','plc','required','UNKNOWN',[],'Aucun élément public ne documente ou ne déclare les PLC.'),
    R('Souhaitable : résolution de problèmes.','problem-solving','preferred','DECLARED',['skills'],'La résolution de problèmes est déclarée.'),
    R('Critère : être âgé de moins de 35 ans.','protected-age','required','UNKNOWN',[],'Exigence fictive protégée, hors du périmètre de comparaison.','protected'),
  ]),
  offer('E22','evaluation','en','Data Science','Forecasting platform scientist','Assess model behaviour for time-dependent data.',[
    R('Required: evaluate predictive performance using held-out data.','model-evaluation','required','DOCUMENTED',['financial-mdl','applied-ml'],'Public test-set experiments support model evaluation.','paraphrase'),
    R('Preferred: TensorFlow.','tensorflow','preferred','DECLARED',['skills'],'TensorFlow is listed as a declared skill.'),
    R('Must have: Bayesian hierarchical modelling.','bayesian-modelling','required','UNKNOWN',[],'No specific Bayesian hierarchical model evidence.','outside'),
  ]),
  offer('E23','evaluation','fr','ML Engineering','Ingénieur maintenance modèles','Assurer la continuité d’un service de prédiction.',[
    R('Requis : mise en production et surveillance de modèles entraînés.','mlops','required','DOCUMENTED',['applied-ml'],'Le parcours public décrit déploiement et monitoring de pipelines ML.','paraphrase'),
    R('Atout : Azure DevOps.','azure-devops','preferred','DECLARED',['skills'],'Azure DevOps est déclaré.'),
    R('Une expertise avancée de Docker est indispensable.','docker','required','UNKNOWN',[],'Docker et le niveau avancé ne sont pas attestés.','seniority'),
  ]),
  offer('E24','evaluation','en','Applied AI','Applied multimodal research engineer','Develop experiments on combined sources of information.',[
    R('Required: neural models that jointly process sound and images.','multimodal','required','DOCUMENTED',['fgi-deepfake'],'The audiovisual multimodal project is relevant public evidence.','paraphrase'),
    R('Preferred: use data observations to evaluate candidate hypotheses systematically.','experimentation','preferred','DECLARED',['skills'],'Experimentation is explicitly declared; the specific research context needs confirmation.','implicit'),
    R('Required: production experience with TensorRT.','tensorrt','required','UNKNOWN',[],'TensorRT is not publicly established.','outside'),
  ]),
]
