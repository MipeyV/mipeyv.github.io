// Operational self-assessments explicitly approved for publication by Mickaël VO.
// AI assistance may have been used. No assessment dates, autonomous levels or
// independent academy results were supplied with this calibration.
export const approvedOperationalLevels: Readonly<Record<string, number>> = {
  sql: 70, pyspark: 70, databricks: 80, kedro: 85, mlflow: 85,
  mlops: 85, 'azure-devops': 80, 'ci-cd': 80, 'model-monitoring': 70,
  'machine-learning': 85, 'predictive-modelling': 90, 'model-evaluation': 85,
  'scikit-learn': 90, xgboost: 85, catboost: 85, 'deep-learning': 80,
  multimodal: 80, pytorch: 80, tensorflow: 60, 'computer-vision': 80,
  nlp: 65, optuna: 80, opencv: 60, langchain: 80, ollama: 75, numpy: 80, pandas: 85,
}

export type ApprovedAssessment = {
  operational_proficiency: number
  assessmentDate?: string
  documentedExperienceMonths?: number
  conceptual_proficiency?: number
  autonomous_proficiency?: number
  ai_augmented_proficiency?: number
  academy?: { reference: string; assessmentDate?: string }
}

export const approvedAssessments: Readonly<Partial<Record<string, ApprovedAssessment>>> = Object.fromEntries(
  Object.entries(approvedOperationalLevels).map(([id, level]) => [id, { operational_proficiency: level }]),
)
