export const navItems: { label: string; href: string; highlight?: boolean; dropdown?: { label: string; icon: string }[] }[] = [
  { label: "Home",       href: "/" },
  { label: "About Us",   href: "/about" },
  {
    label: "Services", href: "/services",
    dropdown: [
      { label: "Software Development",  icon: "💻" },
      { label: "Web Development",       icon: "🌐" },
      { label: "Mobile App Development",icon: "📱" },
      { label: "Cloud Solutions",       icon: "☁️" },
      { label: "AI & ML Solutions",     icon: "🤖" },
      { label: "Cyber Security",        icon: "🔒" },
      { label: "DevOps & Automation",   icon: "⚙️" },
      { label: "Data Analytics",        icon: "📊" },
    ],
  },
  {
    label: "Solutions", href: "/solutions",
    dropdown: [
      { label: "Digital Transformation", icon: "🚀" },
      { label: "Cloud Migration",        icon: "☁️" },
      { label: "AI Automation",          icon: "🤖" },
      { label: "ERP Solutions",          icon: "🏭" },
      { label: "HRMS Platform",          icon: "👥" },
    ],
  },
  { label: "Expertise", href: "/expertise" },
  { label: "Careers",   href: "/careers" },
  { label: "Contact US",href: "/contact" },
  { label: "Sign Up", href: "/register" },
  { label: "Admin Login", href: "/login", highlight: true },
];

export const heroSlides = [
  {
    id: 1,
    title: "Software",
    titleLine2: "Development",
    desc: "At PineXtoken Labs, we offer comprehensive software development services tailored to meet the unique needs of your business.",
    cta: "Read More",
  },
  {
    id: 2,
    title: "Cloud",
    titleLine2: "Solutions",
    desc: "Migrate, modernize, and manage your cloud infrastructure on AWS, Azure, and GCP with zero downtime and maximum efficiency.",
    cta: "Read More",
  },
  {
    id: 3,
    title: "AI & Machine",
    titleLine2: "Learning",
    desc: "Transform your business with intelligent automation, predictive analytics, and AI-powered solutions built for enterprise scale.",
    cta: "Read More",
  },
  {
    id: 4,
    title: "IT Consulting",
    titleLine2: "& Strategy",
    desc: "Expert technology advisory, digital roadmaps, and architecture consulting to accelerate your digital transformation journey.",
    cta: "Read More",
  },
  {
    id: 5,
    title: "Cyber",
    titleLine2: "Security",
    desc: "Protect your enterprise with comprehensive security audits, penetration testing, and ISO 27001 compliance implementation.",
    cta: "Read More",
  },
];

export const stats = [
  { value: 12,  suffix: "+", label: "Years Experience" },
  { value: 500, suffix: "+", label: "Projects Delivered" },
  { value: 150, suffix: "+", label: "Global Clients" },
  { value: 20,  suffix: "+", label: "Industries Served" },
];

export interface ServiceDetail {
  icon: string;
  title: string;
  subtitle: string;
  desc: string;
  color: string;
  intro: string;
  sections: { title: string; body: string; items: string[] }[];
  process: { step: string; title: string; desc: string; items?: string[] }[];
  technologies: { category: string; items: string[] }[];
  industries: string[];
  whyUs: string;
  stats: { value: string; label: string }[];
}

export const services: ServiceDetail[] = [
  {
    icon: "💻", title: "Software Development", color: "from-red-600 to-red-800",
    desc: "Custom web, mobile & enterprise applications built with modern frameworks for scale and performance.",
    subtitle: "Transforming Ideas into Intelligent Software Solutions",
    intro: "In today's rapidly evolving digital landscape, businesses require technology solutions that are innovative, scalable, and capable of adapting to changing market demands. At PineXtoken Labs, we specialize in delivering end-to-end software development services that empower organizations to streamline operations, improve customer experiences, and achieve sustainable business growth.\n\nOur team of experienced software engineers, UI/UX designers, architects, quality analysts, and project managers work collaboratively to develop customized software solutions that align perfectly with your business objectives. Whether you're a startup looking to build your first digital product, a growing enterprise seeking process automation, or a large organization modernizing legacy systems, we provide comprehensive software development services tailored to your unique requirements.\n\nWe believe software is more than just code — it's a strategic business asset that drives innovation, improves productivity, and creates long-term value.",
    sections: [
      {
        title: "Custom Software Development",
        body: "Every business has unique challenges that cannot always be solved with off-the-shelf software. Our custom software development services are designed to create personalized solutions that address your organization's specific workflows, business processes, and operational requirements. We build scalable, secure, and user-friendly applications that integrate seamlessly with your existing systems while providing flexibility for future enhancements.",
        items: ["Enterprise Resource Planning (ERP)", "Customer Relationship Management (CRM)", "Human Resource Management Systems (HRMS)", "Inventory Management Systems", "Billing & Accounting Software", "Hospital Management Systems", "School & College ERP", "Logistics Management Software", "Manufacturing Automation Solutions", "Project Management Systems"],
      },
      {
        title: "Web Application Development",
        body: "Your website or web application is often the first interaction customers have with your business. We build responsive, high-performance web applications that provide exceptional user experiences across desktops, tablets, and mobile devices. Using modern frontend and backend technologies, we ensure every application is optimized for speed, security, and scalability.",
        items: ["Corporate Websites", "Business Portals", "Customer Self-Service Portals", "SaaS Applications", "E-Commerce Platforms", "Marketplace Solutions", "Booking Systems", "Learning Management Systems", "Membership Platforms", "Real-Time Dashboards"],
      },
      {
        title: "Enterprise Software Development",
        body: "Digital transformation requires enterprise-grade software capable of managing complex business operations efficiently. Our enterprise software solutions help organizations automate processes, improve collaboration, enhance productivity, and gain valuable business insights.",
        items: ["Multi-user Architecture", "Role-Based Access Control", "Workflow Automation", "Business Intelligence", "Data Analytics", "API Integration", "Document Management", "Reporting Dashboards", "Audit Trails", "Enterprise Security"],
      },
      {
        title: "Mobile Application Development",
        body: "With millions of users relying on smartphones daily, mobile applications have become an essential part of modern businesses. We develop feature-rich mobile applications for Android, iOS, and cross-platform environments that deliver seamless user experiences and high performance.",
        items: ["Android App Development", "iOS App Development", "Flutter Development", "React Native Applications", "Enterprise Mobility Solutions", "Customer Engagement Apps", "Field Service Applications", "Healthcare Applications", "FinTech Mobile Apps", "E-Commerce Mobile Applications"],
      },
      {
        title: "Cloud-Based Software Solutions",
        body: "Cloud computing enables businesses to reduce infrastructure costs while improving scalability, flexibility, and accessibility. We develop cloud-native applications and migrate existing systems to cloud environments using industry-leading platforms.",
        items: ["Cloud Migration", "SaaS Development", "Cloud Infrastructure", "Database Migration", "Cloud Storage Solutions", "Serverless Applications", "Cloud Security", "Performance Optimization"],
      },
    ],
    process: [
      { step: "1", title: "Requirement Analysis", desc: "We begin by understanding your business objectives, operational challenges, target audience, and technical requirements. Our experts collaborate with stakeholders to define project scope, functionality, timelines, and success criteria.", items: [] },
      { step: "2", title: "Planning & Architecture", desc: "Our architects design scalable software architecture while selecting the most suitable technology stack, database structure, cloud infrastructure, and integration approach.", items: ["Technical Planning", "System Architecture", "Database Design", "API Planning", "Security Planning", "Risk Assessment"] },
      { step: "3", title: "UI/UX Design", desc: "An intuitive user experience is essential for successful software adoption. Our design team creates wireframes, interactive prototypes, and modern user interfaces focused on simplicity, accessibility, and business efficiency.", items: ["User Research", "Wireframes", "Interactive Prototypes", "Responsive Layouts", "User Journey Mapping", "Modern User Interfaces"] },
      { step: "4", title: "Software Development", desc: "Using Agile methodology, our developers build applications in iterative sprints, ensuring continuous improvements and regular client feedback.", items: ["Frontend Development", "Backend Development", "API Development", "Database Development", "Third-Party Integrations", "Cloud Services"] },
      { step: "5", title: "Quality Assurance & Testing", desc: "Quality is integrated into every stage of development. Our testing process ensures reliable, secure, and bug-free software.", items: ["Functional Testing", "Unit Testing", "Integration Testing", "Security Testing", "Performance Testing", "User Acceptance Testing", "Regression Testing"] },
      { step: "6", title: "Deployment", desc: "After successful testing, we deploy applications using modern DevOps practices.", items: ["Production Deployment", "Cloud Hosting", "CI/CD Pipelines", "Performance Monitoring", "SSL Configuration", "Backup & Recovery"] },
      { step: "7", title: "Maintenance & Support", desc: "Our relationship doesn't end after deployment. We provide continuous support to keep your software running at peak performance.", items: ["Bug Fixes", "Performance Optimization", "Feature Enhancements", "Security Updates", "System Monitoring", "Technical Support", "Version Upgrades"] },
    ],
    technologies: [
      { category: "Frontend", items: ["React.js", "Angular", "Vue.js", "Next.js", "HTML5", "CSS3", "JavaScript", "TypeScript", "Tailwind CSS"] },
      { category: "Backend", items: ["Node.js", "Express.js", "FastAPI", "Django", "Laravel", "Spring Boot", "ASP.NET Core", "PHP"] },
      { category: "Database", items: ["PostgreSQL", "MySQL", "MongoDB", "Microsoft SQL Server", "Firebase", "Supabase", "Redis"] },
      { category: "Mobile", items: ["Flutter", "React Native", "Kotlin", "Swift"] },
      { category: "Cloud & DevOps", items: ["AWS", "Microsoft Azure", "Google Cloud Platform", "Docker", "Kubernetes", "Jenkins", "GitHub Actions", "Nginx"] },
    ],
    industries: ["Banking & Financial Services", "Healthcare", "Education", "Manufacturing", "Retail & E-Commerce", "Logistics & Supply Chain", "Insurance", "Real Estate", "Hospitality", "Travel & Tourism", "Government", "Information Technology", "Telecommunications", "Pharmaceuticals", "Media & Entertainment"],
    whyUs: "Choosing the right technology partner is crucial to the success of any software project. At PineXtoken Labs, we combine technical excellence, business understanding, and customer-centric innovation to deliver software that creates measurable business value. Our commitment to quality, transparency, and continuous improvement enables us to build long-term partnerships with clients across industries. We focus on understanding your business goals, delivering solutions on time and within budget, and providing ongoing support to ensure your software continues to perform as your business evolves.",
    stats: [
      { value: "200+", label: "Apps Delivered" },
      { value: "98%", label: "On-time Delivery" },
      { value: "4.9★", label: "Client Rating" },
      { value: "12+", label: "Years Experience" },
    ],
  },
  {
    icon: "☁️", title: "Cloud Solutions", color: "from-blue-600 to-blue-800",
    desc: "End-to-end cloud migration, infrastructure management and optimization on AWS, Azure and GCP.",
    subtitle: "Accelerate Your Business with Scalable Cloud Infrastructure",
    intro: "Cloud computing has transformed the way businesses operate, enabling organizations to scale rapidly, reduce infrastructure costs, and improve operational efficiency. At PineXtoken Labs, we provide comprehensive cloud solutions that help businesses migrate, modernize, and manage their IT infrastructure on leading cloud platforms including AWS, Microsoft Azure, and Google Cloud Platform.\n\nOur certified cloud architects and engineers work closely with your team to design and implement cloud strategies that align with your business goals, security requirements, and budget constraints. Whether you are migrating from on-premise infrastructure, optimizing existing cloud environments, or building cloud-native applications, we deliver reliable, secure, and cost-effective cloud solutions.",
    sections: [
      {
        title: "Cloud Migration Services",
        body: "Migrating to the cloud requires careful planning, execution, and expertise to ensure business continuity and data integrity. Our cloud migration services cover the complete migration lifecycle — from assessment and planning to execution and post-migration optimization — ensuring a smooth transition with zero downtime.",
        items: ["Cloud Readiness Assessment", "Migration Strategy & Planning", "Lift-and-Shift Migration", "Re-platforming & Re-architecting", "Database Migration", "Application Migration", "Data Migration", "Hybrid Cloud Setup", "Post-Migration Optimization", "Performance Validation"],
      },
      {
        title: "Cloud Infrastructure Management",
        body: "Managing cloud infrastructure requires continuous monitoring, optimization, and governance to ensure performance, security, and cost efficiency. Our managed cloud services provide 24/7 monitoring, proactive maintenance, and expert support to keep your cloud environment running at peak performance.",
        items: ["Infrastructure Provisioning", "Auto-Scaling Configuration", "Load Balancing", "Disaster Recovery", "Backup Management", "Cost Optimization (FinOps)", "Security & Compliance", "Performance Monitoring", "Patch Management", "Incident Response"],
      },
      {
        title: "Cloud-Native Application Development",
        body: "Building applications natively for the cloud enables businesses to leverage the full power of cloud platforms — including serverless computing, managed databases, and AI/ML services. We design and develop cloud-native applications that are scalable, resilient, and optimized for cloud environments.",
        items: ["Microservices Architecture", "Serverless Applications", "Containerized Workloads", "API Gateway Integration", "Event-Driven Architecture", "Cloud Storage Solutions", "Managed Database Services", "CDN Integration", "Multi-Region Deployment", "Cloud Security Implementation"],
      },
      {
        title: "DevOps & Cloud Automation",
        body: "Automation is the key to maximizing cloud efficiency and accelerating software delivery. Our DevOps and cloud automation services help organizations implement CI/CD pipelines, infrastructure-as-code, and automated monitoring to streamline operations and reduce manual effort.",
        items: ["CI/CD Pipeline Setup", "Infrastructure as Code (Terraform)", "Configuration Management", "Automated Testing", "Container Orchestration (Kubernetes)", "GitOps Workflows", "Cloud Cost Automation", "Security Automation"],
      },
    ],
    process: [
      { step: "1", title: "Cloud Assessment", desc: "We evaluate your existing infrastructure, applications, and workloads to determine cloud readiness and identify the optimal migration strategy.", items: ["Infrastructure Audit", "Workload Analysis", "Cost Estimation", "Risk Assessment", "Compliance Review"] },
      { step: "2", title: "Strategy & Architecture Design", desc: "Our architects design a target cloud architecture tailored to your performance, security, and cost requirements.", items: ["Cloud Platform Selection", "Architecture Blueprint", "Security Design", "Network Design", "Disaster Recovery Planning"] },
      { step: "3", title: "Migration Execution", desc: "We execute the migration in phases to minimize risk and ensure business continuity throughout the process.", items: ["Phased Migration Plan", "Data Migration", "Application Migration", "Parallel Run Testing", "Cutover Planning"] },
      { step: "4", title: "Optimization & Monitoring", desc: "Post-migration, we continuously optimize your cloud environment for performance, security, and cost efficiency.", items: ["Cost Optimization", "Performance Tuning", "Security Hardening", "Auto-Scaling Setup", "24/7 Monitoring"] },
    ],
    technologies: [
      { category: "Cloud Platforms", items: ["Amazon Web Services (AWS)", "Microsoft Azure", "Google Cloud Platform (GCP)"] },
      { category: "Infrastructure as Code", items: ["Terraform", "AWS CloudFormation", "Azure Bicep", "Ansible", "Pulumi"] },
      { category: "Containers & Orchestration", items: ["Docker", "Kubernetes", "Amazon EKS", "Azure AKS", "Google GKE", "Helm"] },
      { category: "Monitoring & Security", items: ["Prometheus", "Grafana", "Datadog", "AWS CloudWatch", "Azure Monitor", "Splunk"] },
      { category: "CI/CD & Automation", items: ["Jenkins", "GitHub Actions", "GitLab CI", "ArgoCD", "Spinnaker"] },
    ],
    industries: ["Banking & Financial Services", "Healthcare", "Retail & E-Commerce", "Manufacturing", "Education", "Government", "Logistics", "Media & Entertainment", "Telecommunications", "Insurance"],
    whyUs: "At PineXtoken Labs, we bring deep expertise across all major cloud platforms combined with a proven track record of 150+ successful cloud migrations. Our certified cloud architects hold AWS, Azure, and GCP certifications, ensuring you receive the highest level of technical expertise. We don't just migrate your workloads — we optimize them for the cloud, delivering an average cost reduction of 40% while improving performance and reliability. Our FinOps practice ensures you always have full visibility and control over your cloud spending.",
    stats: [
      { value: "150+", label: "Cloud Migrations" },
      { value: "40%", label: "Avg Cost Saving" },
      { value: "0", label: "Downtime Events" },
      { value: "3x", label: "Performance Gain" },
    ],
  },
  {
    icon: "🤖", title: "AI & ML Solutions", color: "from-violet-600 to-violet-800",
    desc: "Intelligent automation, predictive analytics and NLP solutions that transform data into advantage.",
    subtitle: "Harness the Power of Artificial Intelligence for Business Growth",
    intro: "Artificial Intelligence and Machine Learning are no longer futuristic concepts — they are practical tools that forward-thinking businesses are using today to automate operations, predict outcomes, and deliver personalized experiences at scale. At PineXtoken Labs, we help organizations across industries unlock the full potential of AI and ML to solve complex business problems and create sustainable competitive advantages.\n\nOur team of data scientists, ML engineers, and AI specialists brings deep expertise in building intelligent systems that learn from data, adapt to changing conditions, and deliver measurable business results. From proof-of-concept to production deployment, we guide you through every stage of your AI journey.",
    sections: [
      {
        title: "Predictive Analytics & Forecasting",
        body: "Turn historical data into future insights. Our predictive analytics solutions help businesses anticipate demand, identify risks, and make proactive decisions that improve efficiency and profitability.",
        items: ["Sales & Revenue Forecasting", "Demand Planning", "Customer Churn Prediction", "Risk Scoring Models", "Fraud Detection", "Inventory Optimization", "Price Optimization", "Credit Risk Assessment"],
      },
      {
        title: "Natural Language Processing (NLP)",
        body: "Enable your systems to understand, interpret, and generate human language. Our NLP solutions automate text-heavy processes and create intelligent conversational experiences.",
        items: ["AI Chatbots & Virtual Assistants", "Sentiment Analysis", "Document Classification", "Information Extraction", "Text Summarization", "Language Translation", "Voice Recognition", "Contract Analysis"],
      },
      {
        title: "Computer Vision",
        body: "Give your systems the ability to see and interpret visual information. Our computer vision solutions automate visual inspection, enhance security, and unlock new capabilities from image and video data.",
        items: ["Object Detection & Recognition", "Facial Recognition", "Quality Control Inspection", "Medical Image Analysis", "Document OCR", "Video Analytics", "Defect Detection", "Retail Analytics"],
      },
      {
        title: "Generative AI & LLM Integration",
        body: "Leverage the latest advances in generative AI to automate content creation, enhance customer support, and build intelligent applications powered by large language models.",
        items: ["GPT-4 & Gemini Integration", "Custom LLM Fine-tuning", "RAG (Retrieval-Augmented Generation)", "AI Content Generation", "Intelligent Document Processing", "AI-Powered Search", "Copilot Development", "Knowledge Base Automation"],
      },
      {
        title: "MLOps & AI Infrastructure",
        body: "Building a model is only half the battle — deploying and maintaining it in production is where most AI projects fail. Our MLOps practice ensures your AI systems are reliable, scalable, and continuously improving.",
        items: ["Model Training Pipelines", "Model Versioning & Registry", "A/B Testing Frameworks", "Model Monitoring & Drift Detection", "Automated Retraining", "Feature Stores", "Model Explainability", "AI Governance"],
      },
    ],
    process: [
      { step: "1", title: "Problem Framing & Discovery", desc: "We work with your team to identify the highest-value AI use cases, define success metrics, and assess data availability and quality.", items: ["Business Problem Definition", "Data Audit", "Feasibility Assessment", "ROI Estimation", "Use Case Prioritization"] },
      { step: "2", title: "Data Preparation", desc: "Quality data is the foundation of every successful AI project. We collect, clean, label, and engineer features from your raw data.", items: ["Data Collection", "Data Cleaning", "Feature Engineering", "Data Labeling", "Pipeline Automation"] },
      { step: "3", title: "Model Development", desc: "Our data scientists experiment with multiple algorithms, tune hyperparameters, and validate models against rigorous benchmarks.", items: ["Algorithm Selection", "Model Training", "Hyperparameter Tuning", "Cross-Validation", "Performance Benchmarking"] },
      { step: "4", title: "Deployment & Monitoring", desc: "We deploy models as production APIs and set up monitoring to detect performance degradation and trigger automated retraining.", items: ["API Deployment", "Load Testing", "Drift Monitoring", "Automated Retraining", "Performance Dashboards"] },
    ],
    technologies: [
      { category: "Languages & Frameworks", items: ["Python", "TensorFlow", "PyTorch", "Scikit-learn", "Keras", "XGBoost"] },
      { category: "Generative AI", items: ["OpenAI GPT-4", "Google Gemini", "LangChain", "LlamaIndex", "Hugging Face", "Ollama"] },
      { category: "Data & ML Platforms", items: ["Apache Spark", "Databricks", "AWS SageMaker", "Azure ML", "Google Vertex AI"] },
      { category: "MLOps", items: ["MLflow", "Kubeflow", "DVC", "Weights & Biases", "Seldon", "BentoML"] },
      { category: "Databases & Storage", items: ["PostgreSQL", "MongoDB", "Pinecone", "Weaviate", "Redis", "S3"] },
    ],
    industries: ["Banking & Financial Services", "Healthcare", "Retail & E-Commerce", "Manufacturing", "Education", "Logistics", "Insurance", "Telecommunications", "Media & Entertainment", "Government"],
    whyUs: "At PineXtoken Labs, we don't just build AI models — we build AI systems that deliver real business value. Our data scientists bring academic rigor and industry experience, having built AI solutions processing 10M+ predictions per day. Every model we deliver comes with full explainability reports, performance benchmarks, and a monitoring dashboard. We also implement MLOps pipelines so your models continuously improve as new data arrives, ensuring your AI investment keeps delivering value long after the initial deployment.",
    stats: [
      { value: "50+", label: "AI Models Built" },
      { value: "65%", label: "Avg Efficiency Gain" },
      { value: "10M+", label: "Predictions/Day" },
      { value: "95%", label: "Model Accuracy" },
    ],
  },
  {
    icon: "🔒", title: "Cyber Security", color: "from-slate-600 to-slate-800",
    desc: "Comprehensive security audits, pen testing and ISO 27001 / SOC 2 compliance implementation.",
    subtitle: "Protecting Your Business in an Increasingly Dangerous Digital World",
    intro: "Cyber threats are growing in sophistication and frequency, making robust cybersecurity no longer optional — it is a business imperative. A single data breach can result in financial losses, regulatory penalties, reputational damage, and loss of customer trust. At PineXtoken Labs, we provide comprehensive cybersecurity services that protect your digital assets, ensure regulatory compliance, and build resilience against evolving threats.\n\nOur team of certified security professionals brings deep expertise in offensive and defensive security, compliance frameworks, and security operations. We work as your trusted security partner — identifying vulnerabilities before attackers do, implementing robust security controls, and providing continuous monitoring to keep your organization safe.",
    sections: [
      {
        title: "Vulnerability Assessment & Penetration Testing (VAPT)",
        body: "Our ethical hackers simulate real-world attacks to identify vulnerabilities in your applications, networks, and infrastructure before malicious actors can exploit them. We provide detailed reports with risk ratings and actionable remediation guidance.",
        items: ["Web Application Penetration Testing", "Network Penetration Testing", "Mobile App Security Testing", "API Security Testing", "Cloud Security Assessment", "Social Engineering Testing", "Red Team Exercises", "Source Code Review"],
      },
      {
        title: "Compliance & Certification",
        body: "Navigating complex regulatory requirements can be challenging. Our compliance experts help you achieve and maintain certifications that demonstrate your commitment to security and build trust with customers and partners.",
        items: ["ISO 27001 Implementation", "SOC 2 Type I & II", "GDPR Compliance", "PCI DSS Compliance", "HIPAA Compliance", "RBI Cybersecurity Framework", "SEBI Cybersecurity Guidelines", "NIST Framework Implementation"],
      },
      {
        title: "Security Operations Center (SOC)",
        body: "Our 24/7 Security Operations Center provides continuous monitoring, threat detection, and incident response to protect your organization around the clock. Our analysts use advanced SIEM and SOAR platforms to detect and respond to threats in real time.",
        items: ["24/7 Threat Monitoring", "SIEM Implementation", "Incident Detection & Response", "Threat Intelligence Feeds", "Log Management & Analysis", "Security Alerting", "Forensic Investigation", "Monthly Security Reports"],
      },
      {
        title: "Security Architecture & Hardening",
        body: "Building security into your architecture from the ground up is far more effective than bolting it on afterwards. We design and implement security architectures that protect your systems at every layer.",
        items: ["Zero-Trust Architecture", "Network Segmentation", "Firewall Configuration", "Identity & Access Management", "Privileged Access Management", "Endpoint Security", "Email Security", "Data Loss Prevention (DLP)"],
      },
    ],
    process: [
      { step: "1", title: "Security Assessment", desc: "We conduct a comprehensive assessment of your current security posture, identifying gaps, vulnerabilities, and compliance requirements.", items: ["Infrastructure Audit", "Application Review", "Policy Assessment", "Compliance Gap Analysis", "Risk Scoring"] },
      { step: "2", title: "Threat Modeling & Planning", desc: "We identify your most critical assets, map potential attack vectors, and develop a prioritized security roadmap.", items: ["Asset Inventory", "Attack Surface Mapping", "Risk Prioritization", "Security Roadmap", "Budget Planning"] },
      { step: "3", title: "Implementation & Remediation", desc: "We implement security controls, patch vulnerabilities, and harden your systems according to industry best practices.", items: ["Vulnerability Patching", "Security Tool Deployment", "Policy Implementation", "Staff Training", "Configuration Hardening"] },
      { step: "4", title: "Continuous Monitoring", desc: "Security is not a one-time project. We provide ongoing monitoring, quarterly assessments, and continuous improvement.", items: ["24/7 SOC Monitoring", "Quarterly Pen Tests", "Threat Intelligence", "Compliance Reviews", "Security Reporting"] },
    ],
    technologies: [
      { category: "SIEM & SOAR", items: ["Splunk", "IBM QRadar", "Microsoft Sentinel", "Elastic SIEM", "Palo Alto XSOAR"] },
      { category: "Penetration Testing", items: ["Burp Suite", "Metasploit", "Nessus", "Nmap", "OWASP ZAP", "Kali Linux"] },
      { category: "Endpoint & Network", items: ["CrowdStrike", "SentinelOne", "Palo Alto Networks", "Fortinet", "Cisco SecureX"] },
      { category: "Identity & Access", items: ["Okta", "Azure AD", "CyberArk", "BeyondTrust", "HashiCorp Vault"] },
      { category: "Compliance Tools", items: ["Qualys", "Rapid7", "Tenable", "Vanta", "Drata"] },
    ],
    industries: ["Banking & Financial Services", "Healthcare", "Government", "Insurance", "Retail & E-Commerce", "Telecommunications", "Manufacturing", "Education", "Pharmaceuticals", "Energy"],
    whyUs: "At PineXtoken Labs, security is not just a service — it is our mission. Our team of CISSP, CEH, OSCP, and CISM certified professionals has secured some of the most sensitive environments in banking, healthcare, and government. We operate a 24/7 Security Operations Center with a guaranteed 1-hour response SLA for critical incidents. Our track record speaks for itself: zero clients have suffered a breach after completing our security program. We combine technical excellence with deep regulatory knowledge to keep your business secure and compliant.",
    stats: [
      { value: "500+", label: "Security Audits" },
      { value: "100%", label: "Compliance Rate" },
      { value: "<1hr", label: "Incident Response" },
      { value: "0", label: "Post-Audit Breaches" },
    ],
  },
  {
    icon: "⚙️", title: "DevOps & Automation", color: "from-orange-600 to-orange-800",
    desc: "CI/CD pipelines, containerization and infrastructure-as-code to accelerate software delivery.",
    subtitle: "Accelerate Software Delivery with DevOps Culture and Automation",
    intro: "In today's competitive market, the ability to deliver software quickly, reliably, and at scale is a critical business advantage. DevOps bridges the gap between development and operations teams, enabling organizations to ship features faster, reduce failures, and recover quickly when issues arise. At PineXtoken Labs, we help organizations adopt DevOps culture, implement automation toolchains, and build engineering practices that dramatically accelerate software delivery.\n\nOur DevOps engineers are embedded into your team — not just consultants who hand over a document. We design, implement, and optimize your entire software delivery pipeline, from code commit to production deployment, ensuring every release is fast, safe, and repeatable.",
    sections: [
      {
        title: "CI/CD Pipeline Implementation",
        body: "Continuous Integration and Continuous Delivery pipelines are the backbone of modern software delivery. We design and implement automated pipelines that build, test, and deploy your applications with every code change, eliminating manual steps and reducing the risk of human error.",
        items: ["Source Control Integration", "Automated Build Pipelines", "Automated Testing Integration", "Code Quality Gates", "Security Scanning (SAST/DAST)", "Artifact Management", "Environment Promotion", "Deployment Automation", "Rollback Mechanisms", "Pipeline Monitoring"],
      },
      {
        title: "Containerization & Orchestration",
        body: "Containers provide consistency across development, testing, and production environments, eliminating the 'it works on my machine' problem. We containerize your applications and set up Kubernetes clusters to orchestrate them at scale.",
        items: ["Docker Containerization", "Kubernetes Cluster Setup", "Helm Chart Development", "Service Mesh (Istio)", "Container Registry Management", "Auto-Scaling Configuration", "Resource Optimization", "Multi-Cluster Management"],
      },
      {
        title: "Infrastructure as Code (IaC)",
        body: "Managing infrastructure manually is error-prone and slow. Infrastructure as Code allows you to provision, configure, and manage your entire infrastructure using version-controlled code, making every environment reproducible and auditable.",
        items: ["Terraform Modules", "AWS CloudFormation", "Azure Bicep", "Ansible Playbooks", "Environment Parity", "Drift Detection", "State Management", "Secret Management"],
      },
      {
        title: "Monitoring & Observability",
        body: "You can't improve what you can't measure. We implement comprehensive monitoring, logging, and tracing solutions that give your team full visibility into application performance and infrastructure health.",
        items: ["Metrics Collection (Prometheus)", "Visualization (Grafana)", "Centralized Logging (ELK)", "Distributed Tracing", "Alerting & On-Call", "SLO/SLA Monitoring", "Cost Monitoring", "Capacity Planning"],
      },
    ],
    process: [
      { step: "1", title: "DevOps Maturity Assessment", desc: "We evaluate your current development and operations practices, identify bottlenecks, and define a DevOps transformation roadmap.", items: ["SDLC Audit", "Toolchain Review", "Team Structure Analysis", "Bottleneck Identification", "Roadmap Definition"] },
      { step: "2", title: "Pipeline Design & Setup", desc: "We design and implement your CI/CD pipelines with automated testing, security scanning, and deployment gates.", items: ["Pipeline Architecture", "Tool Selection", "Build Automation", "Test Integration", "Security Gates"] },
      { step: "3", title: "Containerization & IaC", desc: "We containerize your applications, set up Kubernetes, and codify all infrastructure with Terraform.", items: ["Docker Setup", "Kubernetes Deployment", "Terraform Modules", "Environment Parity", "Secret Management"] },
      { step: "4", title: "Training & Handover", desc: "We train your team on the new tools and practices, ensuring full self-sufficiency after engagement.", items: ["Team Training", "Documentation", "Runbook Creation", "Knowledge Transfer", "Ongoing Support"] },
    ],
    technologies: [
      { category: "CI/CD", items: ["Jenkins", "GitHub Actions", "GitLab CI", "CircleCI", "Azure DevOps", "Spinnaker"] },
      { category: "Containers", items: ["Docker", "Kubernetes", "Helm", "Istio", "ArgoCD", "Flux"] },
      { category: "Infrastructure as Code", items: ["Terraform", "Ansible", "AWS CloudFormation", "Pulumi", "Chef"] },
      { category: "Monitoring", items: ["Prometheus", "Grafana", "ELK Stack", "Datadog", "New Relic", "Jaeger"] },
      { category: "Cloud Platforms", items: ["AWS", "Azure", "GCP", "DigitalOcean", "Cloudflare"] },
    ],
    industries: ["Software & Technology", "Banking & Financial Services", "E-Commerce", "Healthcare", "Media & Entertainment", "Telecommunications", "Manufacturing", "Education", "Government", "Logistics"],
    whyUs: "At PineXtoken Labs, we've helped engineering teams reduce deployment frequency from weekly to multiple times per day, cut deployment time from hours to minutes, and reduce production incidents by over 70%. Our DevOps engineers don't just set up tools — they embed into your team, train your developers, and build a culture of continuous improvement. We stay until your team is fully self-sufficient, and we provide ongoing support to help you continue evolving your practices as your business grows.",
    stats: [
      { value: "10x", label: "Faster Deployments" },
      { value: "80%", label: "Less Manual Work" },
      { value: "99.9%", label: "Pipeline Uptime" },
      { value: "70%", label: "Fewer Incidents" },
    ],
  },
  {
    icon: "📊", title: "Data & Analytics", color: "from-teal-600 to-teal-800",
    desc: "BI dashboards, data pipelines and predictive analytics for data-driven decision making.",
    subtitle: "Transform Raw Data into Actionable Business Intelligence",
    intro: "Data is the most valuable asset a modern business possesses — but only if you can access, understand, and act on it. Most organizations collect vast amounts of data but struggle to turn it into meaningful insights due to fragmented systems, poor data quality, and lack of analytical infrastructure. At PineXtoken Labs, we build modern data platforms that unlock the full value of your data, enabling every team in your organization to make faster, smarter, data-driven decisions.\n\nFrom designing cloud-native data warehouses and building real-time streaming pipelines to delivering self-service BI dashboards and predictive analytics models, we provide end-to-end data and analytics services that transform how your organization operates.",
    sections: [
      {
        title: "Data Warehouse & Lakehouse",
        body: "A well-designed data warehouse is the foundation of every successful analytics program. We design and build cloud-native data warehouses and lakehouses that consolidate data from all your sources into a single, reliable, and queryable platform.",
        items: ["Data Warehouse Design", "Lakehouse Architecture", "Data Modeling (Star/Snowflake)", "Slowly Changing Dimensions", "Data Partitioning", "Query Optimization", "Multi-Source Integration", "Historical Data Migration"],
      },
      {
        title: "ETL/ELT Data Pipelines",
        body: "Reliable data pipelines are the arteries of your data platform. We build robust ETL and ELT pipelines that extract data from source systems, transform it into analytics-ready formats, and load it into your data warehouse on schedule or in real time.",
        items: ["Batch ETL Pipelines", "Real-Time Streaming (Kafka)", "API Data Ingestion", "Database Replication (CDC)", "Data Transformation (dbt)", "Pipeline Orchestration (Airflow)", "Error Handling & Alerting", "Data Lineage Tracking"],
      },
      {
        title: "Business Intelligence & Dashboards",
        body: "We build interactive, self-service BI dashboards that give every stakeholder — from the CEO to the operations team — instant access to the metrics that matter most to them.",
        items: ["Executive Dashboards", "Operational Dashboards", "Sales & Revenue Analytics", "Customer Analytics", "Financial Reporting", "Supply Chain Analytics", "HR Analytics", "Marketing Attribution", "Self-Service Analytics", "Mobile Dashboards"],
      },
      {
        title: "Data Governance & Quality",
        body: "Data is only valuable if it is trustworthy. We implement data governance frameworks that ensure your data is accurate, consistent, secure, and compliant with regulatory requirements.",
        items: ["Data Quality Rules", "Data Cataloguing", "Metadata Management", "Data Lineage", "Access Control Policies", "PII Detection & Masking", "Compliance Reporting", "Master Data Management"],
      },
    ],
    process: [
      { step: "1", title: "Data Discovery & Assessment", desc: "We audit your existing data sources, assess data quality, and define KPIs and reporting requirements with stakeholders.", items: ["Source System Audit", "Data Quality Assessment", "KPI Definition", "Stakeholder Interviews", "Use Case Prioritization"] },
      { step: "2", title: "Architecture Design", desc: "We design the target data architecture including warehouse schema, pipeline topology, and BI layer.", items: ["Platform Selection", "Schema Design", "Pipeline Architecture", "BI Tool Selection", "Security Design"] },
      { step: "3", title: "Pipeline & Warehouse Build", desc: "We build and test all data pipelines, transformations, and warehouse models.", items: ["Pipeline Development", "dbt Models", "Data Testing", "Performance Optimization", "Documentation"] },
      { step: "4", title: "BI Delivery & Training", desc: "We deliver dashboards, train users, and hand over a fully documented, self-service analytics platform.", items: ["Dashboard Development", "User Training", "Self-Service Setup", "Governance Handover", "Ongoing Support"] },
    ],
    technologies: [
      { category: "Data Warehouses", items: ["Snowflake", "Google BigQuery", "Amazon Redshift", "Azure Synapse", "Databricks"] },
      { category: "Pipeline & Orchestration", items: ["Apache Kafka", "Apache Airflow", "dbt", "Fivetran", "Airbyte", "Spark"] },
      { category: "BI & Visualization", items: ["Power BI", "Tableau", "Looker", "Metabase", "Apache Superset"] },
      { category: "Data Quality", items: ["Great Expectations", "Monte Carlo", "Soda", "Collibra", "Alation"] },
      { category: "Storage", items: ["AWS S3", "Azure Data Lake", "Google Cloud Storage", "Delta Lake", "Apache Iceberg"] },
    ],
    industries: ["Banking & Financial Services", "Retail & E-Commerce", "Logistics & Supply Chain", "Healthcare", "Manufacturing", "Telecommunications", "Insurance", "Media & Entertainment", "Government", "Education"],
    whyUs: "At PineXtoken Labs, our data engineers have built pipelines processing over 1 billion records daily for clients in logistics, retail, and financial services. We don't just build dashboards — we build data cultures. Every engagement includes a full data governance framework, data quality monitoring, and user training so your team can self-serve analytics without depending on IT. Our average client sees a 70% reduction in time-to-insight within 3 months of going live on our data platform.",
    stats: [
      { value: "1B+", label: "Records/Day" },
      { value: "70%", label: "Faster Insights" },
      { value: "100+", label: "Dashboards Built" },
      { value: "Real-time", label: "Data Latency" },
    ],
  },
  {
    icon: "📱", title: "Mobile Development", color: "from-green-600 to-green-800",
    desc: "Native and cross-platform mobile apps for iOS and Android with seamless user experiences.",
    subtitle: "Building Mobile Experiences That Users Love",
    intro: "Mobile applications have become the primary touchpoint between businesses and their customers. With over 6 billion smartphone users worldwide, a well-designed mobile app is no longer a luxury — it is a critical business channel. At PineXtoken Labs, we design and develop high-performance mobile applications that deliver exceptional user experiences, drive customer engagement, and generate measurable business results.\n\nOur mobile development team combines deep technical expertise with a user-centric design philosophy to build apps that are fast, intuitive, and reliable across all devices and network conditions. From consumer-facing apps to enterprise mobility solutions, we own the entire mobile product lifecycle — from UX research and design to development, testing, launch, and ongoing optimization.",
    sections: [
      {
        title: "Cross-Platform App Development",
        body: "Cross-platform development allows you to reach both iOS and Android users with a single codebase, reducing development time and cost without compromising on performance or user experience. We use React Native and Flutter — the two leading cross-platform frameworks — to build apps that feel truly native on every device.",
        items: ["React Native Development", "Flutter Development", "Shared Codebase Architecture", "Native Module Integration", "Platform-Specific UI Adaptation", "Offline-First Design", "Push Notifications", "Deep Linking", "App Store Optimization", "OTA Updates"],
      },
      {
        title: "Native iOS & Android Development",
        body: "When maximum performance, platform integration, or access to the latest OS features is required, native development is the right choice. Our iOS and Android engineers build apps that leverage the full capabilities of each platform.",
        items: ["Swift & SwiftUI (iOS)", "Kotlin & Jetpack Compose (Android)", "ARKit & ARCore Integration", "HealthKit & Google Fit", "Apple Pay & Google Pay", "Biometric Authentication", "Background Processing", "Widget Development"],
      },
      {
        title: "Enterprise Mobility Solutions",
        body: "Enterprise mobile apps require additional considerations around security, integration with backend systems, and support for complex workflows. We build enterprise-grade mobile solutions that integrate seamlessly with your existing ERP, CRM, and HR systems.",
        items: ["Field Service Apps", "Sales Force Automation", "Warehouse Management Apps", "Employee Self-Service Apps", "Approval Workflow Apps", "Asset Tracking", "Mobile CRM", "Offline Data Sync", "MDM Integration", "Enterprise SSO"],
      },
      {
        title: "UI/UX Design for Mobile",
        body: "Great mobile apps start with great design. Our UX designers conduct user research, create wireframes and interactive prototypes, and design pixel-perfect interfaces that are intuitive, accessible, and aligned with your brand.",
        items: ["User Research & Personas", "Information Architecture", "Wireframing", "Interactive Prototyping", "Visual Design", "Design System Creation", "Accessibility (WCAG)", "Usability Testing"],
      },
    ],
    process: [
      { step: "1", title: "Discovery & UX Research", desc: "We conduct user research, define personas, and map user journeys to ensure the app solves real user problems.", items: ["Stakeholder Interviews", "User Research", "Competitor Analysis", "Feature Prioritization", "Technical Feasibility"] },
      { step: "2", title: "Design & Prototyping", desc: "Our designers create wireframes and interactive prototypes that are validated with real users before development begins.", items: ["Wireframes", "Interactive Prototype", "Visual Design", "Design System", "User Testing"] },
      { step: "3", title: "Development & Testing", desc: "We build the app in agile sprints with daily builds, continuous testing on real devices, and regular client demos.", items: ["Agile Sprints", "Daily Builds", "Device Testing (50+ devices)", "API Integration", "Performance Optimization"] },
      { step: "4", title: "Launch & Growth", desc: "We manage the App Store and Play Store submission process and set up analytics and monitoring for post-launch optimization.", items: ["App Store Submission", "Launch Monitoring", "Crash Analytics", "A/B Testing", "Iterative Updates"] },
    ],
    technologies: [
      { category: "Cross-Platform", items: ["React Native", "Flutter", "Expo", "Capacitor"] },
      { category: "Native iOS", items: ["Swift", "SwiftUI", "Objective-C", "Xcode", "TestFlight"] },
      { category: "Native Android", items: ["Kotlin", "Jetpack Compose", "Android Studio", "Gradle"] },
      { category: "Backend & APIs", items: ["Firebase", "GraphQL", "REST APIs", "WebSockets", "Supabase"] },
      { category: "Analytics & Monitoring", items: ["Firebase Analytics", "Mixpanel", "Sentry", "Crashlytics", "Amplitude"] },
    ],
    industries: ["Retail & E-Commerce", "Banking & FinTech", "Healthcare", "Logistics & Delivery", "Education", "Travel & Hospitality", "Real Estate", "Food & Beverage", "Media & Entertainment", "Manufacturing"],
    whyUs: "At PineXtoken Labs, we've launched 80+ mobile applications with a combined 50M+ downloads and an average store rating of 4.8 stars. Our mobile team includes dedicated UX designers, mobile engineers, and QA specialists who test on 50+ real devices before every release. We don't just build apps — we build mobile products that grow. Every app we deliver includes analytics, crash monitoring, and A/B testing infrastructure so you can continuously improve your app based on real user data.",
    stats: [
      { value: "80+", label: "Apps Launched" },
      { value: "50M+", label: "Total Downloads" },
      { value: "4.8★", label: "Avg Store Rating" },
      { value: "50+", label: "Devices Tested" },
    ],
  },
  {
    icon: "👥", title: "IT Staffing", color: "from-indigo-600 to-indigo-800",
    desc: "Pre-vetted engineers, architects and consultants available for contract or permanent placement.",
    subtitle: "The Right Tech Talent, Delivered Fast",
    intro: "Finding, hiring, and retaining top technology talent is one of the most significant challenges facing businesses today. The global demand for skilled software engineers, cloud architects, data scientists, and DevOps professionals far exceeds supply — making it increasingly difficult and expensive to build high-performing technology teams. At PineXtoken Labs, we solve this challenge by providing access to a curated pool of 500+ pre-vetted technology professionals who are ready to contribute from day one.\n\nWhether you need to augment your existing team with specialized skills, build a dedicated offshore development center, or hire permanent technology leaders, our IT staffing practice delivers the right talent at the right time — with a speed and quality that traditional recruitment agencies simply cannot match.",
    sections: [
      {
        title: "Staff Augmentation",
        body: "Staff augmentation allows you to quickly scale your engineering team with skilled professionals who integrate seamlessly into your existing workflows, tools, and culture. Our augmented staff work as an extension of your team — attending your standups, using your tools, and delivering to your standards.",
        items: ["Frontend Engineers", "Backend Engineers", "Full-Stack Developers", "Mobile Developers", "Cloud Architects", "DevOps Engineers", "Data Engineers", "QA Engineers", "UI/UX Designers", "Technical Architects"],
      },
      {
        title: "Dedicated Development Teams",
        body: "For organizations that need a complete, self-managed engineering team, our Offshore Development Center (ODC) model provides a dedicated team of engineers, designers, and project managers who work exclusively on your projects.",
        items: ["Team Size: 2 to 50+ Engineers", "Dedicated Project Manager", "Agile Delivery Model", "Daily Standups & Reporting", "Source Code Ownership", "IP Protection", "Flexible Scaling", "Long-Term Engagement"],
      },
      {
        title: "Permanent Placement",
        body: "When you need to hire technology professionals permanently, our recruitment team identifies, screens, and presents candidates who match your technical requirements, cultural fit, and compensation expectations.",
        items: ["Technical Screening", "Live Coding Assessments", "System Design Interviews", "Cultural Fit Evaluation", "Reference Checks", "Background Verification", "Offer Negotiation Support", "30-Day Replacement Guarantee"],
      },
      {
        title: "Technology Domains We Cover",
        body: "Our talent pool spans all major technology domains, ensuring we can fulfill requirements across your entire technology stack.",
        items: ["Software Development", "Cloud & Infrastructure", "DevOps & SRE", "Data Engineering & Analytics", "AI & Machine Learning", "Cybersecurity", "Mobile Development", "QA & Test Automation", "Product Management", "Solution Architecture"],
      },
    ],
    process: [
      { step: "1", title: "Requirement Intake", desc: "We conduct a detailed intake session to understand the role, required skills, team culture, and engagement model.", items: ["Role Definition", "Skills Assessment", "Culture Fit Criteria", "Timeline & Budget", "Engagement Model"] },
      { step: "2", title: "Talent Matching", desc: "Our AI-assisted matching system identifies the best candidates from our vetted pool within 24 hours.", items: ["AI-Assisted Matching", "Skills Verification", "Availability Confirmation", "Rate Negotiation", "Shortlist Delivery"] },
      { step: "3", title: "Technical Vetting", desc: "Every candidate undergoes a rigorous technical assessment before being presented to you.", items: ["Live Coding Test", "System Design Interview", "Domain Knowledge Assessment", "Communication Evaluation", "Reference Checks"] },
      { step: "4", title: "Onboarding & Support", desc: "We manage the onboarding process and provide ongoing support to ensure a successful engagement.", items: ["Onboarding Support", "30-Day Check-ins", "Performance Reviews", "Issue Resolution", "Replacement Guarantee"] },
    ],
    technologies: [
      { category: "Frontend", items: ["React", "Angular", "Vue.js", "Next.js", "TypeScript"] },
      { category: "Backend", items: ["Node.js", "Python", "Java", ".NET", "Go", "PHP"] },
      { category: "Cloud & DevOps", items: ["AWS", "Azure", "GCP", "Kubernetes", "Terraform", "Docker"] },
      { category: "Data & AI", items: ["Python", "Spark", "Snowflake", "TensorFlow", "PyTorch", "dbt"] },
      { category: "Mobile", items: ["React Native", "Flutter", "Swift", "Kotlin"] },
    ],
    industries: ["Software & Technology", "Banking & Financial Services", "Healthcare", "E-Commerce", "Manufacturing", "Logistics", "Media & Entertainment", "Government", "Education", "Telecommunications"],
    whyUs: "Unlike traditional staffing agencies that simply forward CVs, every candidate we place has passed a live coding test, system design interview, and cultural fit assessment conducted by our senior engineers. Our 95% retention rate and 48-hour average time-to-shortlist set us apart from the competition. We also offer a 30-day replacement guarantee — if a placed candidate doesn't work out for any reason, we replace them at no additional cost. Our goal is not just to fill a position, but to help you build a high-performing technology team that delivers results.",
    stats: [
      { value: "500+", label: "Engineers Placed" },
      { value: "48hrs", label: "Time-to-Shortlist" },
      { value: "95%", label: "Retention Rate" },
      { value: "50+", label: "Tech Domains" },
    ],
  },
];

export const expertise = [
  {
    name: "React", bg: "bg-cyan-50", border: "border-cyan-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="3.5" fill="#61DAFB"/><ellipse cx="20" cy="20" rx="17" ry="6.5" stroke="#61DAFB" stroke-width="1.8" fill="none"/><ellipse cx="20" cy="20" rx="17" ry="6.5" stroke="#61DAFB" stroke-width="1.8" fill="none" transform="rotate(60 20 20)"/><ellipse cx="20" cy="20" rx="17" ry="6.5" stroke="#61DAFB" stroke-width="1.8" fill="none" transform="rotate(120 20 20)"/></svg>`,
  },
  {
    name: "Angular", bg: "bg-red-50", border: "border-red-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="20,3 37,9 34,31 20,38 6,31 3,9" fill="#DD0031"/><polygon points="20,3 20,38 6,31 3,9" fill="#C3002F"/><polygon points="20,8 28,28 24.5,28 22.5,23 17.5,23 15.5,28 12,28" fill="white"/><polygon points="20,14 22,21 18,21" fill="#DD0031"/></svg>`,
  },
  {
    name: "Node.js", bg: "bg-green-50", border: "border-green-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 3L35 12V28L20 37L5 28V12L20 3Z" fill="#339933"/><text x="20" y="25" text-anchor="middle" font-size="11" font-weight="bold" fill="white" font-family="Arial">Node</text></svg>`,
  },
  {
    name: "Python", bg: "bg-yellow-50", border: "border-yellow-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 4C13 4 13.5 7 13.5 7V13H20.5V15H9S4 14.5 4 21.5 8.5 28 8.5 28H12V21.5S11.8 17 16 17H24S28 17.2 28 13.5V8S28.5 4 20 4Z" fill="#3776AB"/><path d="M20 36C27 36 26.5 33 26.5 33V27H19.5V25H31S36 25.5 36 18.5 31.5 12 31.5 12H28V18.5S28.2 23 24 23H16S12 22.8 12 26.5V32S11.5 36 20 36Z" fill="#FFD43B"/><circle cx="17" cy="10" r="1.5" fill="white"/><circle cx="23" cy="30" r="1.5" fill="#3776AB"/></svg>`,
  },
  {
    name: "Java", bg: "bg-orange-50", border: "border-orange-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 28s-1.5.9 1 1.2c3 .4 4.5.3 7.8-.3 0 0 .9.5 2 1C19 32 9 30 15 28z" fill="#EA2D2E"/><path d="M14 25s-1.7 1.2 1 1.5c3.5.4 6.2.5 11-.6 0 0 .6.6 1.6 1C19.5 29 8.5 27.5 14 25z" fill="#EA2D2E"/><path d="M20 18.5c2 2.3-1 4.3-1 4.3s5-2.6 2.7-5.8c-2.2-3-3.8-4.5 5-9.5C26.7 7.5 14 10 20 18.5z" fill="#EA2D2E"/><path d="M28.5 31s1.1.9-1.2 1.6c-4.5 1.4-18.5 1.8-22.4 0-1.4-.6 1.2-1.5 2-1.7.8-.2 1.3-.1 1.3-.1-1.5-1-9.5 2-4 2.9C19 36 32 33 28.5 31z" fill="#EA2D2E"/><path d="M16 21s-7 1.7-2.5 2.3c2 .3 5.8.2 9.5-.1 3-.2 6-.7 6-.7s-1 .5-1.8.9C20 25 10 24 12.5 22c2-1.7 3.5-1 3.5-1z" fill="#EA2D2E"/><path d="M26 27c7-3.6 3.7-7 1.5-6.5-.5.1-.8.3-.8.3s.2-.4.6-.5c4.5-1.6 8 4.7-1.4 7.2 0 0 .1-.1.1-.5z" fill="#EA2D2E"/></svg>`,
  },
  {
    name: "Cyber Security", bg: "bg-red-50", border: "border-red-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 3L7 9v9c0 9 5.8 17.4 13 19.8C27.2 35.4 33 27 33 18V9L20 3z" fill="#1686D9"/><path d="M20 7L11 12v6c0 6.5 4 12.5 9 14.5 5-2 9-8 9-14.5v-6L20 7z" fill="#116cae"/><path d="M14.5 20.5l4 4 7-8" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  },
  {
    name: "AWS", bg: "bg-orange-50", border: "border-orange-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 22c0 1 .5 1.8 1.3 2.3l6.7 3.8 6.7-3.8c.8-.5 1.3-1.3 1.3-2.3v-7.5L20 11l-8 3.5V22z" fill="#FF9900"/><text x="20" y="23" text-anchor="middle" font-size="8" font-weight="bold" fill="white" font-family="Arial">AWS</text><path d="M6 28c3 2.5 7.5 4 14 4s11-1.5 14-4" stroke="#FF9900" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    name: "Azure", bg: "bg-blue-50", border: "border-blue-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 5L6 33h7l3-8h8l-6-12z" fill="#0078D4"/><path d="M22 10l6 18h-6l-4-10z" fill="#50E6FF"/></svg>`,
  },
  {
    name: "Docker", bg: "bg-sky-50", border: "border-sky-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="14" width="5" height="4" rx="0.5" fill="#2496ED"/><rect x="11" y="14" width="5" height="4" rx="0.5" fill="#2496ED"/><rect x="17" y="14" width="5" height="4" rx="0.5" fill="#2496ED"/><rect x="23" y="14" width="5" height="4" rx="0.5" fill="#2496ED"/><rect x="11" y="9" width="5" height="4" rx="0.5" fill="#2496ED"/><rect x="17" y="9" width="5" height="4" rx="0.5" fill="#2496ED"/><path d="M35 19.5c-1-1.5-3-1.5-3-1.5s-.5-2-2.5-2H7c-2 0-2 2-2 2s-1 0-1 2c0 4 3 7 8 7h14c4 0 7-2.5 8-5.5 0 0 2 .5 1-2z" fill="#2496ED"/></svg>`,
  },
  {
    name: "Kubernetes", bg: "bg-blue-50", border: "border-blue-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="20,3 36,12 36,28 20,37 4,28 4,12" fill="#326CE5"/><circle cx="20" cy="20" r="4" fill="white"/><line x1="20" y1="7" x2="20" y2="16" stroke="white" stroke-width="2"/><line x1="20" y1="24" x2="20" y2="33" stroke="white" stroke-width="2"/><line x1="8" y1="13.5" x2="16" y2="18" stroke="white" stroke-width="2"/><line x1="24" y1="22" x2="32" y2="26.5" stroke="white" stroke-width="2"/><line x1="32" y1="13.5" x2="24" y2="18" stroke="white" stroke-width="2"/><line x1="16" y1="22" x2="8" y2="26.5" stroke="white" stroke-width="2"/></svg>`,
  },
  {
    name: "Terraform", bg: "bg-violet-50", border: "border-violet-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 8l8 4.5v9L15 17V8z" fill="#7B42BC"/><path d="M24.5 12.5l8 4.5v9l-8-4.5v-9z" fill="#4040B2"/><path d="M6 12.5l8 4.5v9l-8-4.5v-9z" fill="#5C4EE5"/><path d="M15 23l8 4.5v9L15 32v-9z" fill="#4040B2"/></svg>`,
  },
  {
    name: "AI / ML", bg: "bg-pink-50", border: "border-pink-200",
    logo: `<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="5" fill="#EC4899"/><circle cx="20" cy="8" r="3" fill="#EC4899" opacity="0.7"/><circle cx="20" cy="32" r="3" fill="#EC4899" opacity="0.7"/><circle cx="8" cy="20" r="3" fill="#EC4899" opacity="0.7"/><circle cx="32" cy="20" r="3" fill="#EC4899" opacity="0.7"/><circle cx="11" cy="11" r="2.5" fill="#EC4899" opacity="0.5"/><circle cx="29" cy="11" r="2.5" fill="#EC4899" opacity="0.5"/><circle cx="11" cy="29" r="2.5" fill="#EC4899" opacity="0.5"/><circle cx="29" cy="29" r="2.5" fill="#EC4899" opacity="0.5"/><line x1="20" y1="15" x2="20" y2="11" stroke="#EC4899" stroke-width="1.5"/><line x1="20" y1="25" x2="20" y2="29" stroke="#EC4899" stroke-width="1.5"/><line x1="15" y1="20" x2="11" y2="20" stroke="#EC4899" stroke-width="1.5"/><line x1="25" y1="20" x2="29" y2="20" stroke="#EC4899" stroke-width="1.5"/><line x1="16.5" y1="16.5" x2="13" y2="13" stroke="#EC4899" stroke-width="1.5"/><line x1="23.5" y1="16.5" x2="27" y2="13" stroke="#EC4899" stroke-width="1.5"/><line x1="16.5" y1="23.5" x2="13" y2="27" stroke="#EC4899" stroke-width="1.5"/><line x1="23.5" y1="23.5" x2="27" y2="27" stroke="#EC4899" stroke-width="1.5"/></svg>`,
  },
];

export const industries = [
  { icon: "🏥", title: "Healthcare",        desc: "HIPAA-compliant digital health solutions" },
  { icon: "🏦", title: "Finance & Banking", desc: "Secure fintech & core banking systems" },
  { icon: "🛒", title: "Retail & E-comm",   desc: "Omnichannel commerce platforms" },
  { icon: "🏭", title: "Manufacturing",     desc: "ERP, IoT & smart factory solutions" },
  { icon: "🎓", title: "Education",         desc: "LMS & e-learning platforms" },
  { icon: "🏛️", title: "Government",        desc: "Digital governance solutions" },
  { icon: "🏗️", title: "Construction",      desc: "Project & asset management" },
  { icon: "🚚", title: "Logistics",         desc: "Supply chain & fleet management" },
  { icon: "⚡", title: "Energy",            desc: "Smart grid & energy management" },
  { icon: "🚗", title: "Automotive",        desc: "Connected vehicle platforms" },
];

export const testimonials = [
  { id: 1,  name: "Million Minds",          initials: "MM", color: "bg-red-600",    logo: "https://img.logo.dev/millionminds.in?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 2,  name: "Alchemy",                initials: "AL", color: "bg-blue-600",   logo: "https://img.logo.dev/alchemytec.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 3,  name: "Express IT",             initials: "EI", color: "bg-violet-600", logo: "https://img.logo.dev/expressit.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 4,  name: "ICICI Bank",             initials: "IB", color: "bg-orange-600", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/ICICI_Bank_Logo.svg/320px-ICICI_Bank_Logo.svg.png" },
  { id: 5,  name: "Deutsche Bank",          initials: "DB", color: "bg-sky-700",    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Deutsche_bank_logo_without_wordmark.svg/240px-Deutsche_bank_logo_without_wordmark.svg.png" },
  { id: 6,  name: "OTSI",                   initials: "OT", color: "bg-green-700",  logo: "https://img.logo.dev/otsi.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 7,  name: "Liftaway Solutions",     initials: "LS", color: "bg-indigo-600", logo: "https://img.logo.dev/liftaway.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 8,  name: "Silver Space Capital",   initials: "SS", color: "bg-slate-600",  logo: "https://img.logo.dev/silverspacecapital.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 9,  name: "Foray Software Pvt Ltd", initials: "FS", color: "bg-teal-600",   logo: "https://img.logo.dev/foraysoftware.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
  { id: 10, name: "Dynopro",                initials: "DP", color: "bg-pink-600",   logo: "https://img.logo.dev/dynopro.com?token=pk_D86y5XiZR7KMBgFBHMFkdA" },
];

export const faqs = [
  { q: "What industries does PineXtoken Labs serve?",           a: "We serve 20+ industries including Healthcare, Finance, Retail, Manufacturing, Education, Government, Logistics, Energy, and Automotive." },
  { q: "How quickly can you start a project?",             a: "For staffing & consulting, we onboard within 3–5 business days. For custom development, we kick off within 1–2 weeks after requirements finalization." },
  { q: "Do you offer fixed-price or T&M contracts?",       a: "We offer both. Fixed-price works for well-defined projects; T&M is ideal for agile development with evolving requirements." },
  { q: "What is your quality assurance process?",          a: "Every project goes through unit, integration, performance & security testing. We follow ISO 9001 quality standards with a dedicated QA team." },
  { q: "Can you work with our existing tech stack?",       a: "Absolutely. Our engineers are proficient in 50+ technologies and integrate seamlessly with your existing systems." },
  { q: "Do you provide post-deployment support?",          a: "Yes — 24/7 support & maintenance packages with SLAs from 1-hour response for critical issues to 8 hours for standard requests." },
];
