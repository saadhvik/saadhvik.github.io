export const profile = {
  name: "Saadhvik Muddana",
  fullName: "Venkata Krishna Saadhvik Muddana",
  title: "AI engineer",
  site: "https://saadhvik.github.io",
  emails: { school: "muddanvk@mail.uc.edu", personal: "muddanasaadhvik2004@gmail.com" },
  linkedin: "https://www.linkedin.com/in/venkatakrishnasaadhvikmuddana",
  github: "https://github.com/saadhvik",
  place: "Cincinnati, Ohio",
  available: "June 2027",
  resume: "/Saadhvik-Muddana-Resume.pdf",
};

export const work = [
  {
    years: "September 2025 to May 2026",
    place: "University of Cincinnati",
    role: "Research assistant",
    did: "Built PyTorch and scikit-learn models that stand in for a physics simulation. A run went from 8 hours to under a second, and 85% of candidate designs were screened out early. Drift and anomaly checks across more than 200 tables cut out-of-spec records by 25%.",
  },
  {
    years: "May 2024 to July 2025",
    place: "Infosys, Bengaluru",
    role: "Data scientist and engineer (intern)",
    did: "Built and deployed a machine learning platform, made of microservices with H2O and NIA, for corporate data scientists to build and train models. Analyzed large datasets in Spark and Hive to improve technician safety.",
  },
  {
    years: "2022 to 2024",
    place: "Hispec Lab, SRM University AP",
    role: "Research assistant",
    did: "Compared 25 deep learning and ensemble models for hyperspectral images, which record far more colors than a camera. An automatic labeler (LSTM and PCA) saved more than 4 months of hand labeling.",
  },
];

export const education = [
  { years: "2025 to 2027", place: "University of Cincinnati", degree: "M.S., Computer and Information Science", note: "Expected May 2027" },
  { years: "2021 to 2025", place: "SRM University AP", degree: "B.Tech, Computer Science (AI and machine learning)", note: "GPA 3.57 of 4.0" },
];

export const papers = [
  {
    year: "2025",
    title: "Efficient Hyperspectral Image Classification of the Krishna River Basin in Andhra Pradesh Using Hybrid Ensemble Learning Models",
    where: "Optica Imaging Congress",
    role: "First author",
    href: "https://opg.optica.org/abstract.cfm?uri=3D-2025-3Tu3A.5",
  },
  {
    year: "2025",
    title: "Hyperspectral Image Classification with Deep Learning: Unleashed by Feature Selection and Extraction",
    where: "Hybrid Intelligent Systems, Springer",
    role: "First author",
    href: "https://link.springer.com/chapter/10.1007/978-3-031-78925-0_40",
  },
  {
    year: "2024",
    title: "Non-Invasive Oral Cancer Detection Using Hyperspectral Imaging and Advanced Spectral Unmixing Models",
    where: "IEEE ICEC conference",
    role: "Co-author",
    href: "https://ieeexplore.ieee.org/document/10837017/",
  },
];

export const patents = [
  { title: "Automated Label Generation", number: "IN202641066945 A1" },
  { title: "Real-Time Food Contamination Detection", number: "IN202441100125" },
];

export const certificates = [
  "Oracle Cloud Infrastructure 2025 Certified Generative AI Professional",
  "Oracle Cloud Infrastructure 2025 Certified Data Science Professional",
];

export const skills = [
  { group: "Languages", items: "Python, SQL, R" },
  { group: "Machine learning", items: "PyTorch, scikit-learn, TensorFlow, XGBoost, LightGBM, ONNX, MLflow" },
  { group: "LLM systems", items: "LangGraph, retrieval (BM25, dense, re-ranking), LoRA, MCP, evaluation, red teaming" },
  { group: "Data", items: "dbt, DuckDB, PostgreSQL, Spark, Hive, Dagster, Great Expectations, Databricks, Snowflake" },
  { group: "Cloud and reporting", items: "AWS, Terraform, Docker, GitHub Actions, Power BI, Tableau, Metabase" },
];

/** Real misses, each from a project's own results. */
export const misses = [
  {
    what: "My first invoice approver broke its own limit.",
    then: "I’d set 0.5% as the most bad invoices it could pay. It came in at 0.97%. I didn’t adjust it on the same data. I changed the method, wrote that down, then tested it on data that didn’t exist yet. It passed at 0.10%.",
    slug: "ap-three-way-match",
    name: "AP Three-Way Match",
  },
  {
    what: "I trained a small model to copy a big one. It got worse.",
    then: "That’s the usual way to shrink a model, and it cost me 1 point of accuracy. The version I shipped learned from the real labels instead.",
    slug: "orbit-8",
    name: "Orbit-8",
  },
  {
    what: "I added a popular re-ranker, and search quality fell.",
    then: "The score dropped by 0.083. A smaller name, trained on medical text, raised it by 0.068. I kept both results in the write-up.",
    slug: "clinical-trial-match",
    name: "Clinical Trial Match",
  },
  {
    what: "FixReferee still can’t decide on half of what it sees.",
    then: "It sent 22 of 40 fixes to a person. I also built it on the same data changes I scored it on, and my answer key shares its main rule. It’s a first result, not proof.",
    slug: "fixreferee",
    name: "FixReferee",
  },
];
