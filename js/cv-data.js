/* All CV content lives here. Edit this file to update the site. */
window.CV = {
  name: "Robert S. Lois II, Ph.D.",
  title: "Senior Cybersecurity R&D Engineer, Sandia National Laboratories",
  location: "Pittsburgh, PA",
  links: [
    { label: "robertboolois@gmail.com", href: "mailto:robertboolois@gmail.com" },
    { label: "linkedin.com/in/robertloisii", href: "https://linkedin.com/in/robertloisii" },
    { label: "github.com/tycho-bro-hey", href: "https://github.com/tycho-bro-hey" }
  ],
  interests: [
    "Cyber-physical / operational technology cybersecurity",
    "Privacy-enhancing technologies",
    "State estimation and control",
    "Formal methods in system design and implementation",
    "Machine learning / AI-based control"
  ],

  /* Readings and legends shown on the board itself. Annunciator windows are numbered
     0 to 15, left to right and top to bottom; "|" starts a new line. The rest read SPARE. */
  board: {
    serviceYears: 4.3,
    annunciator: { 0: "BEST|STUDENT|PAPER", 2: "INL|INNOVATION|APR 25", 5: "INL|INNOVATION|FEB 25", 7: "DISSERT.|FINALIST", 8: "MOON TREE|OUTREACH", 10: "NCL|CTF", 13: "DOE|CYBERFORCE" }
  },

  /* Order here is the order of the buttons under the scene. */
  sections: [
    { id: "about", label: "About me" },
    { id: "research", label: "Research experience" },
    { id: "industry", label: "Industry experience" },
    { id: "education", label: "Education" },
    { id: "publications", label: "Publications" },
    { id: "awards", label: "Awards & activities" },
    { id: "presentations", label: "Presentations" },
    { id: "software", label: "Software & patents" }
  ],

  education: [
    {
      degree: "Ph.D. Mechanical Engineering",
      school: "University of Pittsburgh",
      dates: "April 2022 – July 2025",
      place: "Pittsburgh, PA",
      notes: [
        "Advisor: Dr. Daniel Cole",
        "GPA: 3.9",
        "Dissertation: End-to-End Encryption for Cyber-Physical Systems Using a Learning With Errors-Based Cryptosystem with Fixed-Point Homomorphic Primitives",
        "Developed a lightweight lattice-based cryptographic system using a learning with errors (LWE)-based fully homomorphic encryption (FHE) scheme for real-time digital signal processing applications deployed in cyber-physical systems. This approach enhanced privacy, reduced computational overhead, and ensured functional efficacy, making FHE feasible for resource-constrained systems."
      ]
    },
    {
      degree: "M.S. Research Mechanical Engineering",
      school: "University of Pittsburgh",
      dates: "January 2020 – April 2022",
      place: "Pittsburgh, PA",
      notes: [
        "Advisor: Dr. Daniel Cole",
        "Thesis: Supply Chain Risk Assessment through Data-Driven Bayesian Networks for High-Value, Low-Volume Nuclear Energy Assets"
      ]
    },
    {
      degree: "B.S. Electrical Engineering",
      school: "University of Pittsburgh",
      dates: "December 2013 – December 2015",
      place: "Pittsburgh, PA",
      notes: ["Nuclear Engineering Certificate"]
    },
    {
      degree: "B.A. Physics",
      school: "Duquesne University",
      dates: "August 2010 – December 2013",
      place: "Pittsburgh, PA",
      notes: ["Mathematics Minor"]
    }
  ],

  research: [
    {
      org: "Sandia National Laboratories",
      role: "Senior Cybersecurity R&D Engineer",
      dates: "September 2026 – Present",
      place: "Pittsburgh, PA (Remote)",
      bullets: []
    },
    {
      org: "Sandia National Laboratories",
      role: "Postdoctoral Appointee",
      dates: "October 2025 – September 2026",
      place: "Pittsburgh, PA (Remote)",
      bullets: [
        "Developed safety and non-safety PLC control logic in Siemens TIA Portal using ladder diagrams (LAD) and structured control language (SCL)",
        "Verified control logic using PLCSIM in a high-fidelity cyber-physical emulation of a compressor station system",
        "Integrated Galois/Counter Mode (GCM) into a preexisting Advanced Encryption Standard (AES) Verilog implementation on the Arty A7-100T FPGA",
        "Analyzed raw spectrum analyzer data in MATLAB from an Anritsu MS2090A device to highlight LoRa-PHY signals of a LoRaWAN-based IIoT sensor device",
        "Authored system agnostic test procedures for wireless devices using ITU-T X.800 security services and mechanisms and NEI 08-09 controls",
        "Reviewed artifact collection and analysis of LoRaWAN man-in-the-middle test cases using MicroPIMS sensors and SDR devices",
        "Built a risk-aware Day-Ahead Market bidding platform for Virtual Power Plants using a Bayesian framework in Python that produced posterior confidence intervals for wind DER availability",
        "Developed Python scripts to collect seven-year data pipeline in InfluxDB across CAISO pricing nodes integrated with NREL WIND Toolkit and the US Wind Turbine Database",
        "Applied defensive cybersecurity architecture research to microreactor designs in order to certify design decisions as secure-by-design elements per NRC RG 5.96",
        "Became familiar with NEI 08-09, NEI 13-10, 10 CFR 73.110, 10 CFR 73.54, IEEE 603, IEEE 7-4.3.2, IEC 62443"
      ]
    },
    {
      org: "Idaho National Laboratory",
      role: "Predoctoral Graduate Fellowship",
      dates: "August 2023 – October 2025",
      place: "Pittsburgh, PA (Remote)",
      bullets: [
        "Applied fully homomorphic encryption as a privacy enhancing technology for digital signal processing applications and state estimators in Python, C, and Rust",
        "Formalized the mathematics of integrating learning with errors and ring learning with errors cryptosystems into real-time applications",
        "Using the seL4 microkernel, developed a secure key management system for a learning with errors-based public key encryption scheme using C language",
        "Led journal club presentations on recently published research papers on formal methods-based tools for cryptography, large language models for software debugging, and lattice-based cryptography"
      ]
    },
    {
      org: "Idaho National Laboratory",
      role: "National & Homeland Security Intern",
      dates: "January 2021 – August 2023",
      place: "Pittsburgh, PA (Remote)",
      bullets: [
        "Assessed the state-of-the-art for computer aided formal methods-based tools for proving security properties in industrial control system (ICS) environments",
        { t: "Generated toy examples using the following formal method tools of ICS communication protocols and simple two-state control systems", sub: ["Coq, UPPAAL, PRISM, NuSMV, CORA"] },
        { t: "Developed Modelica models of the FischerTechnik Training Factory components", sub: ["Encoder and DC Motors, Rod Assembly, Compressor, Diaphragm Pump"] },
        "Established SCRUM/Agile-based team organization to track team progress and led standups as SCRUM master",
        "Became familiar with the following cybersecurity standards and frameworks: IEC62443, NERC CIP, NIST 800-171"
      ]
    },
    {
      org: "Cyber Manufacturing Innovation Institute (CyManII)",
      role: "Student Researcher",
      dates: "August 2021 – December 2021",
      place: "Pittsburgh, PA (Remote)",
      bullets: [
        "Developed models of blast furnaces in MATLAB to generate synthetic data for digital twins and machine learning applications",
        "Studied active cyber threats associated with industrial control networks, supervisory control and data acquisition (SCADA), and distributed control systems (DCS)",
        "Outlined cyber threats with respect to the ISA-95/Purdue model that coupled OT and IT infrastructure to highlight cybersecurity needs"
      ]
    },
    {
      org: "University of Pittsburgh",
      role: "Graduate Researcher",
      dates: "January 2020 – August 2021",
      place: "Pittsburgh, PA",
      bullets: [
        "In a small team setting, developed an advanced online monitoring tool to manage nuclear plant assets, operation, and maintenance",
        "Built Bayesian networks in Python to aid decision making in supply chain management to reduce financial consequences of risks when considering future component failure",
        "Constructed and coded Kalman filters, hidden Markov models, and particle filters for state estimation of supply chain upstream inventory in MATLAB",
        "Performed nonlinear and linear analysis on supply chain models that were modeled using control theory in MATLAB SIMULINK"
      ]
    },
    {
      org: "Thomas Jefferson National Accelerator Facility",
      role: "Undergraduate Researcher",
      dates: "June 2013 – December 2013",
      place: "Pittsburgh, PA (Remote)",
      bullets: [
        "Remotely analyzed the Hall B Ring Imaging Cherenkov Detector (RICH) using the Geant4 Monte Carlo (GEMC) simulator during the energy increase of the Continuous Electron Beam Accelerator Facility (CEBAF) to 12 GeV",
        "Analyzed the geometrical constraints and particle scattering imposed by the RICH through simulations",
        "Coded and tested pieces of the RICH in the GEMC simulator using Parallel and C"
      ]
    }
  ],

  industry: [
    {
      org: "Westinghouse Electric Co.",
      role: "Plant Control Systems Engineer",
      dates: "June 2016 – January 2020",
      place: "Cranberry, PA",
      bullets: [
        "Responsible for the design and implementation of various AP1000 Plant Control Systems (PLS) architecture software",
        "PLS software was developed as programmable logic controller (PLC) software using IEC 61131 function block diagram standards in the Emerson Ovation system",
        "PLS input/output connections materialized through custom built SQL queries and database code through a Westinghouse PWD/IDI System",
        "Constructed and executed test procedures for the display object and display interface software that allows the reactor operator to communicate/operate with the AP1000 unit instrumentation",
        "Awarded Passion for Customers Awards for finishing the AP1000 software and testing",
        "Authored Nuclear Steam Supply System (NSSS) requirements traceability documents"
      ]
    },
    {
      org: "AREVA (Framatome)",
      role: "Electrical Engineer I",
      dates: "October 2015 – June 2016",
      place: "Cranberry, PA",
      bullets: [
        "Performed commercial grade dedication and equivalency reports for components used in the U.S. nuclear reactor fleet",
        "Collaborated directly with clients and stakeholders to deliver technical solutions for implementing Siemens WCIII-HA VFD to Boiling Water Reactors",
        "Provided witness testing for customers components at the Siemens's facility",
        "Wrote and performed the testing procedure for a Fourier Transform Infrared spectrometer on organic materials"
      ]
    }
  ],

  /* type: "conference" | "report" | "thesis" */
  publications: [
    { type: "report", authors: "Lee T. Maccarone, Robert Lois, Robert Brulles", title: "Design of Defensive Cybersecurity Architectures for Microreactors", venue: "Sandia National Laboratories Report SAND2026, October 2026" },
    { type: "report", authors: "Michael Rowland, Robert Lois, Minami Tanaka, Lee T. Maccarone, Andrew S. Hahn, Sheryl Drake, Robert Brulles, Fraser Dougall", title: "Ultrasonic Gas Monitoring System Security Impact Analysis", venue: "Sandia National Laboratories Report SAND2026, July 2026" },
    { type: "report", authors: "Titus Gray, Robert Lois, Michael Rowland, Sheryl Drake, Fraser Dougall", title: "Developing a Diverse Redundant Communications System for Advanced Reactors", venue: "Sandia National Laboratories Report SAND2026, August 2026" },
    { type: "conference", authors: "Robert Lois, C. Birk Jones", title: "Graph-Based Aggregation Zones for Bayesian Assessment of PV Market Participation Potential", venue: "2027 IEEE PES Grid Edge Technologies Conference" },
    { type: "conference", authors: "Lee T. Maccarone, Michael T. Rowland, Robert Brulles, Robert Lois", title: "Defensive Computer Security Architectures for Advanced Nuclear Power Plants", venue: "2026 International Conference on Computer Security in the Nuclear World: Securing the Future, IAEA" },
    { type: "conference", authors: "Lee T. Maccarone, Robert Lois, Andrew S. Hahn, Michael T. Rowland", title: "Advanced Reactor Cybersecurity Regulatory Fulfillment via Risk-Informed Approaches", venue: "2026 American Nuclear Society (ANS)" },
    { type: "report", authors: "Andrew S. Hahn, Titus A. Gray, Robert Lois, Adam J. Beauchaine, Lee T. Maccarone", title: "COREII Natural Gas Compressor Station Cyber-Physical Simulator", venue: "Sandia National Laboratories Report SAND2025, December 2025" },
    { type: "conference", authors: "Andrew S. Hahn, Adam J. Beauchaine, Lee T. Maccarone, Titus A. Gray, Robert Lois", title: "Investigating Physical Consequences of Cyber-Attacks Using a Cyber-Physical Model of a Compressor Station", venue: "2025 IEEE Workshop on Security and Resilience of Critical Infrastructure and Space Technology, November 2025" },
    { type: "conference", authors: "Robert Lois, Dane Sabo, Patrick Murphy, Luis Felipe Benitez, Daniel G. Cole", title: "Employing a Hardware-in-the-Loop Approach to Realize a Fully Homomorphic Encrypted Controller for a Small Modular Advanced High Temperature Reactor", venue: "2025 American Nuclear Society Annual Meeting, June 2025" },
    { type: "conference", authors: "Robert Lois, Daniel G. Cole", title: "Encrypted Control Systems with a Modified Learning With Errors Scheme", venue: "2024 Modeling, Estimation and Control" },
    { type: "conference", authors: "Robert Lois, Daniel G. Cole", title: "Designing Secure and Resilient Cyber-Physical Systems Using Formal Methods", venue: "2022 Resilience Week, September 2022" },
    { type: "conference", authors: "Robert Lois, Ryan Spanger, Abhimanyu Kapuria, D.G. Cole", title: "Mitigating Risks for Nuclear Power Plant Supply Chains Using Particle Filters and Bayesian Networks", venue: "2022 American Nuclear Society Annual Meeting, June 2022" },
    { type: "conference", authors: "Ryan Spanger, Abhimanyu Kapuria, Robert Lois, D.G. Cole", title: "Operation and Maintenance Decision-Making with Dynamic Bayesian Networks and Monte Carlo Tree Search", venue: "2022 American Nuclear Society Annual Meeting, June 2022" },
    { type: "conference", authors: "Ryan Spanger, Abhimanyu Kapuria, Robert Lois, D.G. Cole", title: "Root Cause Analysis for Condition Monitoring Using Bayesian Networks", venue: "2022 American Nuclear Society Annual Meeting, June 2022" },
    { type: "thesis", authors: "Robert Lois", title: "Supply Chain Risk Assessment through Data-Driven Bayesian Networks", venue: "Master's Thesis, April 2022, University of Pittsburgh" }
  ],

  software: [
    {
      kind: "Invention disclosure",
      title: "The use of homomorphic encryption to protect cyber-physical interfaces from cyberattacks",
      detail: "Submission of invention disclosure."
    },
    {
      kind: "Software",
      title: "AES256GCM – Verilog Implementation",
      detail: "Jarom Christensen, Titus Gray, Robert Lois. SAND2026-23158O, 2026, U.S. DOE Software. DOI: 10.11578/DC.202060713.1"
    }
  ],

  presentations: [
    { title: "End-to-End Encryption for Cyber-Physical Systems Using a Learning With Errors-based Cryptosystem with Fixed-Point Homomorphic Primitives", venue: "Military Operations Research Society Cyber Communities of Practice", date: "September 2025" },
    { title: "Employing a Hardware-in-the-Loop Approach to Realize a Fully Homomorphic Encrypted Controller for a Small Modular Advanced High Temperature Reactor", venue: "Institute for Cyber Security & Digital Trust Research Symposium, Ohio State University", date: "May 2025" },
    { title: "Post-Quantum Encryption with Homomorphic Properties for Cyber-Physical Systems", venue: "Sandia National Laboratories Briefing", date: "November 2024" },
    { title: "End-to-End Encryption for Cyber-Physical Systems Using Fully Homomorphic Encryption", venue: "National Cybersecurity Education Colloquium, PhD Candidates' Dissertation Overview Presentations", date: "October 2024" },
    { title: "Lightweight Fully Homomorphic Encryption for Cyber-Physical Systems", venue: "Office of the National Cyber Director Briefing at Idaho National Laboratory", date: "August 2024" },
    { title: "Homomorphic Encryption and Formal Methods-based Approaches for Cybersecurity and Resilience Enhancement of Cyber-Physical Systems", venue: "Department of Homeland Security Research, Development, Test and Evaluation Summit", date: "June 2024" },
    { title: "End-to-End Encryption for Cyber-Physical Systems", venue: "Workshop on Mathematically Formalized Assurance for National Security (MFANS)", date: "April 2024" },
    { title: "Mitigating Risks for Nuclear Power Plant Supply Chains Using Particle Filters and Bayesian Networks", venue: "2022 American Nuclear Society Annual Meeting", date: "June 2022" },
    { title: "Supply Chain Risk Assessment through Data-Driven Bayesian Networks", venue: "Supply Chain Management Symposium", date: "April 2022" },
    { title: "The PhD Option in Engineering: Why?", venue: "Duquesne University Undergraduate Physics Department Speaker Series", date: "September 2022" }
  ],

  awards: [
    { title: "First Place – Best Student Paper, 2025 American Nuclear Society Annual Conference", where: "Chicago, IL", date: "June 2025", desc: "Awarded for the paper: \"Employing a Hardware-in-the-Loop Approach to Realize a Fully Homomorphic Encrypted Controller for a Small Modular Advanced High Temperature Reactor.\"" },
    { title: "Idaho National Laboratory Exceptional Innovation Contribution", where: "Idaho Falls, ID", date: "April 2025", desc: "Creating valuable INL intellectual property entitled \"The Use of Homomorphic Encryption To Protect Cyber Physical Interfaces From Cyber Attack\"." },
    { title: "Idaho National Laboratory Exceptional Innovation Contribution", where: "Idaho Falls, ID", date: "February 2025", desc: "Creating valuable INL intellectual property entitled \"Fully Homomorphic Encryption\"." },
    { title: "Ph.D. Dissertation Overview Presentation Finalist", where: "St. Louis, MO", date: "October 2024", desc: "Nominated by faculty advisor and selected through a competitive review process to present at the 2024 CAE-R CoP Research Symposium." },
    { title: "Allegheny Observatory Moon Tree Volunteer", where: "Pittsburgh, PA", date: "Fall 2024", desc: "University of Pittsburgh community outreach event to teach children how to engineer systems on the moon in order to sustain life." },
    { title: "NCL Individual & Team Game", where: "Cyber Skyline, Capture the Flag (CTF) Event", date: "Fall 2023", desc: "In a team-based and individual environment, applied cybersecurity skills to defend simulated critical infrastructure systems and participated in capture the flag events." },
    { title: "Department of Energy CyberForce Program", where: "University of Pittsburgh Team (Remote)", date: "Fall 2023", desc: "National CTF competition simulating cyberattacks on ICS environments. Performed incident response, threat detection, and system forensics." }
  ]
};
