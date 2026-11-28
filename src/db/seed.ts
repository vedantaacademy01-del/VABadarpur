import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  banners,
  courseSyllabus,
  courses,
  gallery,
  galleryCategories,
  notices,
  socialLinks,
  testimonials,
  websiteSettings,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Seed check error:', err);
    });
  }
  return seedPromise;
}

async function runSeed() {
  const [{ value: settingsCount }] = await db
    .select({ value: count() })
    .from(websiteSettings);

  if (Number(settingsCount) > 0) {
    return;
  }

  // 1. Website Settings
  await db
    .insert(websiteSettings)
    .values({
      key: 'default',
      instituteName: 'Vedanta Academy Badarpur',
      tagline: 'Empowering Students Through Quality Computer Education Since 2009.',
      aboutHeading: 'Quality Computer Education & Skill Development in Badarpur Since 2009',
      aboutHistory:
        'Vedanta Academy was established in 2009 at Badarpur, Assam, with the objective of providing quality computer education and competitive examination coaching to students. As an Authorised Study Partner of Rajeev Gandhi Computer Saksharta Mission (RGCSM Skills), Kota—a Govt. of India Authorised Organisation—we have successfully trained more than 2,500 students, many of whom are now serving in government departments and reputed private organisations.',
      promoMessage:
        'Admissions Open for New Batch 2026–27 · Authorised Study Partner of RGCSM Skills, Kota',
      address: 'Modak Complex (Central Bank Building), S.T. Road, Badarpur, Assam, India.',
      phone1: '9101875762',
      phone2: '8638196236',
      phone3: '8876687105',
      email: 'vedantaacademy01@gmail.com',
      whatsappNumber: '919101875762',
      websiteUrl: 'https://vedantaacademybadarpur.in/',
      logoUrl: '/assets/aistudio/VA_logo_972bf6c9.JPG',
      rgcsmLogoUrl: '/assets/aistudio/logo_7207ef08.jpg',
      seoTitle: 'Vedanta Academy Badarpur – Best Computer Training Institute Since 2009',
      seoDescription:
        'Authorised Study Partner of RGCSM Skills, Kota in Badarpur, Assam. Join ADCA, PGDCA, DOAP, DCAA, DCA, Tally with GST, Python, and AI courses.',
      footerText:
        'Vedanta Academy Badarpur is an Authorised Study Center of Rajeev Gandhi Computer Saksharta Mission (RGCSM), Kota, Rajasthan. Empowering students in Barak Valley since 2009.',
      googleAnalyticsId: '',
      googleSearchConsoleCode: '',
      razorpayKeyId: '',
      razorpayMode: 'test',
      adminBootstrapHash: '',
    })
    .onConflictDoNothing();

  // 2. Hero Banners
  const [{ value: bannerCount }] = await db.select({ value: count() }).from(banners);
  if (Number(bannerCount) === 0) {
    await db.insert(banners).values([
      {
        title: 'Build Your Future with Digital Skills',
        subtitle:
          'Learn Computer Applications, Programming, Accounting and Artificial Intelligence with hands-on practical training in Badarpur.',
        badgeText: 'Admissions Open · Session 2026–27',
        imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
        primaryCtaText: 'Apply Online',
        primaryCtaLink: '/admission',
        secondaryCtaText: 'Explore Courses',
        secondaryCtaLink: '/courses',
        displayOrder: 1,
        isActive: true,
      },
      {
        title: 'Admissions Open!',
        subtitle:
          'Join Vedanta Academy Badarpur and take the first step towards a brighter career with Govt.-recognised RGCSM diplomas.',
        badgeText: '2,500+ Students Trained',
        imageUrl: '/assets/aistudio/60b036f1-deaa-4a71-9ac2-872fa5d85f97_0a97b5fe.jfif',
        primaryCtaText: 'Apply Now',
        primaryCtaLink: '/admission',
        secondaryCtaText: 'View Syllabus',
        secondaryCtaLink: '/courses',
        displayOrder: 2,
        isActive: true,
      },
      {
        title: 'Your Trusted Computer Education Institute Since 2009',
        subtitle:
          'Authorised Study Partner of RGCSM Skills, Kota, Rajasthan — practical lab sessions, experienced faculty, and career guidance.',
        badgeText: 'Authorised RGCSM Study Partner',
        imageUrl: '/assets/aistudio/0e39df3f-27d7-4f46-bbad-a18ade771896_d45ca6ec.jfif',
        primaryCtaText: 'Start Application',
        primaryCtaLink: '/admission',
        secondaryCtaText: 'Contact Us',
        secondaryCtaLink: '/contact',
        displayOrder: 3,
        isActive: true,
      },
    ]);
  }

  // 3. Courses & Syllabus
  const [{ value: courseCount }] = await db.select({ value: count() }).from(courses);
  if (Number(courseCount) === 0) {
    const courseSeeds = [
      {
        code: 'ADCA',
        slug: 'adca-advance-diploma-in-computer-application',
        name: 'ADCA — Advance Diploma in Computer Application',
        category: 'Professional Diploma Courses',
        duration: '1 Year',
        eligibility: '10th / 12th Pass',
        shortDescription:
          'Comprehensive 1-year career diploma covering MS Office, Internet, HTML, C, C++, and Java programming.',
        overview:
          'The Advance Diploma in Computer Application (ADCA) under RGCSM equips students with complete office automation fluency along with foundational software development skills in C, C++, Java, and Web Design.',
        learningOutcomes: [
          'Office Assistant & Executive Administration',
          'Computer Operator & Data Entry Specialist',
          'Software Developer (C / C++ / Java)',
          'Web Designer using HTML & Front-End Tools',
        ],
        certificationInfo:
          'RGCSM Certified Advance Diploma in Computer Application (ISO 9001:2015 Certified Mission, Reg. Govt. of NCT New Delhi).',
        feeAmount: 8500,
        admissionFeeAmount: 1500,
        imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 1,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Computer Fundamentals & Operating System',
            topics: [
              'Computer Concept & Fundamentals',
              'Windows & Operating System Essentials',
              'Introduction to Internet & E-Mail',
            ],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'MS-Office Suite & Database',
            topics: ['MS-Word', 'MS-Excel', 'MS-PowerPoint', 'MS-Access'],
          },
          {
            moduleOrder: 3,
            moduleTitle: 'Web Designing & Programming',
            topics: ['HTML & Front Page', 'C Language', 'Programming in C++', 'Core Java'],
          },
        ],
      },
      {
        code: 'DOAP',
        slug: 'doap-diploma-in-office-automation-and-publishing',
        name: 'DOAP — Diploma in Office Automation & Publishing',
        category: 'Office Automation',
        duration: '1 Year',
        eligibility: '10th Pass',
        shortDescription:
          'Job-oriented 1-year diploma combining MS Office, Tally with GST, HTML, and Desktop Publishing (DTP).',
        overview:
          'DOAP is designed for aspiring Office Assistants, Account Executives, Graphic Designers, and Data Entry Operators, combining office productivity, GST accounting, and print/digital publishing.',
        learningOutcomes: [
          'Office Assistant & Office Administrator',
          'Account Assistant & Tally GST Operator',
          'Graphic Designer (CorelDraw, Photoshop, PageMaker)',
          'Web Designer & System Administrator',
        ],
        certificationInfo:
          'RGCSM Authorised Diploma in Office Automation & Publishing (100% Job Oriented Course).',
        feeAmount: 8000,
        admissionFeeAmount: 1500,
        imageUrl: '/assets/aistudio/0e39df3f-27d7-4f46-bbad-a18ade771896_d45ca6ec.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 2,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Fundamentals, OS & Office Suite',
            topics: [
              'Computer Concept & Fundamentals',
              'Operating System & Networking',
              'MS-Word, MS-Excel, MS-PowerPoint, MS-Access',
            ],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Financial Accounting & Tally with GST',
            topics: [
              'Basics of Financial Accounting',
              'Computerized Accounting through Tally with GST',
            ],
          },
          {
            moduleOrder: 3,
            moduleTitle: 'Desktop Publishing & Web',
            topics: [
              'Adobe PageMaker',
              'CorelDraw',
              'Adobe Photoshop',
              'HTML & Front Page, Internet',
            ],
          },
        ],
      },
      {
        code: 'DCAA',
        slug: 'dcaa-diploma-in-computer-application-and-accounting',
        name: 'DCAA — Diploma in Computer Application & Accounting',
        category: 'Accounting',
        duration: '6 Months',
        eligibility: '10th Pass',
        shortDescription:
          'Focused 6-month diploma in MS Office, Internet, and Computerized Accounting through Tally.',
        overview:
          'DCAA prepares students for immediate employment as Tally Operators, Office Assistants, and Data Entry Operators through intensive practical sessions in MS Office and Tally.',
        learningOutcomes: [
          'Tally Operator & Accounts Assistant',
          'Office Assistant & Office Administrator',
          'Computer Operator & Data Entry Operator',
        ],
        certificationInfo:
          'RGCSM Certified Diploma in Computer Application & Accounting.',
        feeAmount: 5500,
        admissionFeeAmount: 1200,
        imageUrl: '/assets/aistudio/6_fcd96965.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 3,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Computer Fundamentals & Internet',
            topics: [
              'Computer Concept & Fundamentals',
              'Introduction to Internet & E-mail',
            ],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'MS-Office Suite',
            topics: ['MS-Word', 'MS-Excel', 'MS-PowerPoint', 'MS-Access'],
          },
          {
            moduleOrder: 3,
            moduleTitle: 'Computerized Accounting',
            topics: ['Accounting Principles', 'Voucher Entry, Ledger, Inventory & GST in Tally'],
          },
        ],
      },
      {
        code: 'PGDCA',
        slug: 'pgdca-post-graduate-diploma-in-computer-application',
        name: 'PGDCA — Post Graduate Diploma in Computer Application',
        category: 'Professional Diploma Courses',
        duration: '1 Year',
        eligibility: 'Graduate (Any Stream)',
        shortDescription:
          'Post-graduate level 1-year diploma covering enterprise software, DBMS, web development, and programming.',
        overview:
          'PGDCA is tailored for graduates aiming for government IT roles, banking, teaching, and software development careers with comprehensive theoretical and lab training.',
        learningOutcomes: [
          'Eligible for Govt. & PSU Computer Eligibility Posts',
          'Database Management & Application Design',
          'Object-Oriented Programming & Web Systems',
        ],
        certificationInfo: 'RGCSM Post Graduate Diploma in Computer Application.',
        feeAmount: 10500,
        admissionFeeAmount: 2000,
        imageUrl: '/assets/aistudio/131c3de4-cb93-4476-bbb6-fe3bf696a291_def59aa9.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 4,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'IT Architecture, OS & Office Automation',
            topics: ['Computer Architecture', 'Operating Systems', 'Advanced MS Office'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Programming & RDBMS',
            topics: ['C & C++', 'SQL & Relational Databases', 'System Analysis & Design'],
          },
          {
            moduleOrder: 3,
            moduleTitle: 'Web Technologies & Project Work',
            topics: ['HTML, CSS, JavaScript', 'Practical Project Submission'],
          },
        ],
      },
      {
        code: 'DCA',
        slug: 'dca-diploma-in-computer-application',
        name: 'DCA — Diploma in Computer Application',
        category: 'Computer Applications',
        duration: '6 Months',
        eligibility: '8th / 10th Pass',
        shortDescription:
          'Essential computer literacy and office productivity diploma for students, job seekers, and professionals.',
        overview:
          'DCA builds strong foundational proficiency in operating computers, preparing official documents, spreadsheets, presentations, and using internet utilities safely.',
        learningOutcomes: [
          'Confident day-to-day office and digital workflows',
          'Document formatting, Excel formulas, and presentations',
          'Government competitive exam computer skill readiness',
        ],
        certificationInfo: 'RGCSM Certified Diploma in Computer Application.',
        feeAmount: 4500,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/60b036f1-deaa-4a71-9ac2-872fa5d85f97_0a97b5fe.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 5,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Computer Basics & Windows',
            topics: ['Hardware & Software Concepts', 'File Management & OS'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Office Productivity & Internet',
            topics: ['MS Word', 'MS Excel', 'MS PowerPoint', 'Internet & Email Services'],
          },
        ],
      },
      {
        code: 'ADCAAP',
        slug: 'adcaap-advance-diploma-computer-application-accounting-publishing',
        name: 'ADCAAP — Advance Diploma in Computer Application, Accounting & Publishing',
        category: 'Professional Diploma Courses',
        duration: '1 Year',
        eligibility: '10th Pass',
        shortDescription:
          'Complete all-in-one career diploma merging Office Automation, Tally GST Accounting, and Graphic Publishing.',
        overview:
          'One of Vedanta Academy Badarpur’s flagship RGCSM programmes, ADCAAP prepares students across office management, computerized GST accounting, and commercial DTP design.',
        learningOutcomes: [
          'Full-stack office & accounts administration',
          'GST billing, returns preparation & inventory control',
          'Commercial print & digital graphic publishing',
        ],
        certificationInfo:
          'RGCSM Certified Advance Diploma in Computer Application, Accounting & Publishing.',
        feeAmount: 9000,
        admissionFeeAmount: 1500,
        imageUrl: '/assets/aistudio/4_801e651f.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 6,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Office Automation & Database',
            topics: ['Computer Fundamentals', 'MS Word, Excel, PowerPoint, Access'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Tally Prime with GST',
            topics: ['Company Creation & Ledgers', 'GST Invoicing, Payroll & Banking'],
          },
          {
            moduleOrder: 3,
            moduleTitle: 'Publishing & Internet',
            topics: ['PageMaker, CorelDraw, Photoshop', 'Web & Email Communication'],
          },
        ],
      },
      {
        code: 'ADCFT',
        slug: 'adcft-advance-diploma-in-computer-fundamentals-and-tally',
        name: 'ADCFT — Advance Diploma in Computer Fundamentals & Tally',
        category: 'Accounting',
        duration: '1 Year',
        eligibility: '10th Pass',
        shortDescription:
          'Specialised 1-year diploma focusing deeply on computer fundamentals, Excel MIS, and Tally GST accounting.',
        overview:
          'ADCFT equips commerce and general-stream students with deep practical mastery over financial bookkeeping, Excel reporting, and Tally Prime GST workflows.',
        learningOutcomes: [
          'Accounts Executive & GST Billing Specialist',
          'Advanced Excel MIS Reporting',
          'Inventory & Payroll Accounting',
        ],
        certificationInfo: 'RGCSM Certified Advance Diploma in Computer Fundamentals & Tally.',
        feeAmount: 8500,
        admissionFeeAmount: 1500,
        imageUrl: '/assets/aistudio/5_da4a172f.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 7,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Computer Fundamentals & Advanced Excel',
            topics: ['OS & Office Productivity', 'Pivot Tables, VLOOKUP & Financial Formulas'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Tally Prime & Statutory Compliance',
            topics: ['Double-Entry Accounting', 'GST, TDS, Inventory & Financial Statements'],
          },
        ],
      },
      {
        code: 'AI-CCOAI',
        slug: 'artificial-intelligence-ccoai',
        name: 'Artificial Intelligence & Generative AI Tools (CCOAI)',
        category: 'Artificial Intelligence and Emerging Technologies',
        duration: '3 Months',
        eligibility: '10th Pass / Basic Computer Knowledge',
        shortDescription:
          'Practical course on Artificial Intelligence concepts, prompt engineering, and modern AI productivity tools.',
        overview:
          'Designed in line with RGCSM Skills emerging-tech initiatives, this programme introduces students to AI foundations, Python basics for AI, and real-world AI productivity workflows.',
        learningOutcomes: [
          'Prompt engineering & AI-assisted workflows',
          'Understanding Machine Learning & AI fundamentals',
          'Practical use of AI tools for office, coding & design',
        ],
        certificationInfo: 'RGCSM Skills Certificate in Artificial Intelligence.',
        feeAmount: 5000,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 8,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Foundations of Artificial Intelligence',
            topics: ['History & Types of AI', 'Machine Learning & Neural Network Basics'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Applied Generative AI & Automation',
            topics: ['Prompt Engineering', 'AI for Documents, Spreadsheets & Coding', 'Responsible AI'],
          },
        ],
      },
      {
        code: 'CPP',
        slug: 'programming-with-c-and-cpp',
        name: 'Programming with C and C++',
        category: 'Programming',
        duration: '3 Months',
        eligibility: '10th Pass',
        shortDescription:
          'Build rock-solid programming logic, memory concepts, and Object-Oriented Programming with C and C++.',
        overview:
          'Ideal for school/college CS students and aspiring software developers to master procedural logic in C and OOP design patterns in C++.',
        learningOutcomes: [
          'Strong algorithmic problem-solving foundation',
          'Pointers, arrays, structures & file handling in C',
          'Classes, inheritance & polymorphism in C++',
        ],
        certificationInfo: 'RGCSM Certificate in C & C++ Programming.',
        feeAmount: 3500,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/0e39df3f-27d7-4f46-bbad-a18ade771896_d45ca6ec.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 9,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'C Programming',
            topics: ['Data Types, Loops & Functions', 'Arrays, Pointers & Structures'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Object-Oriented C++',
            topics: ['Classes & Objects', 'Constructors, Inheritance & Polymorphism'],
          },
        ],
      },
      {
        code: 'PY',
        slug: 'python-programming',
        name: 'Python Programming',
        category: 'Programming',
        duration: '3 Months',
        eligibility: '10th Pass',
        shortDescription:
          'Learn modern Python syntax, data structures, file automation, and introductory data handling.',
        overview:
          'Hands-on Python course guiding learners from zero coding experience to building practical scripts, working with APIs/files, and preparing for web or AI tracks.',
        learningOutcomes: [
          'Write clean Python scripts and modular programs',
          'Work with Lists, Dictionaries, Functions & Modules',
          'Build real mini-projects for academic and job portfolios',
        ],
        certificationInfo: 'RGCSM Skills Certificate in Python Programming.',
        feeAmount: 4500,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
        isFeatured: true,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 10,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Core Python & Control Flow',
            topics: ['Variables, Operators & Conditionals', 'Loops, Strings & Functions'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Data Structures & Applied Projects',
            topics: ['Lists, Tuples, Sets, Dictionaries', 'File I/O, OOP & Mini Project'],
          },
        ],
      },
      {
        code: 'PHP',
        slug: 'php-web-development',
        name: 'PHP & Dynamic Web Development',
        category: 'Programming',
        duration: '3 Months',
        eligibility: '10th Pass / HTML Basics',
        shortDescription:
          'Create database-driven dynamic websites using HTML, CSS, PHP, and SQL databases.',
        overview:
          'Practical server-side web development training covering forms, sessions, CRUD operations, and deploying responsive web applications.',
        learningOutcomes: [
          'Build responsive HTML5 & CSS3 layouts',
          'Develop dynamic server-side forms & CRUD apps in PHP',
          'Connect web frontends with relational SQL databases',
        ],
        certificationInfo: 'RGCSM Certificate in Web Development with PHP.',
        feeAmount: 4500,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/0e39df3f-27d7-4f46-bbad-a18ade771896_d45ca6ec.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 11,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Frontend Essentials',
            topics: ['HTML5 Semantic Tags', 'CSS3 Layout & Forms'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Server-Side PHP & Database',
            topics: ['PHP Syntax, Sessions & Form Handling', 'SQL Integration & Project'],
          },
        ],
      },
      {
        code: 'TALLY-GST',
        slug: 'tally-with-gst',
        name: 'Tally Prime with GST',
        category: 'Accounting',
        duration: '3 Months',
        eligibility: '10th Pass',
        shortDescription:
          'Industry-standard computerized accounting, GST invoicing, e-Way bills, TDS, and payroll in Tally.',
        overview:
          'Focused vocational training on Tally Prime with GST compliance, preparing learners for accounting jobs across retail, wholesale, and corporate offices.',
        learningOutcomes: [
          'GST billing, CGST/SGST/IGST ledgers & GSTR reports',
          'Inventory management, cost centres & bank reconciliation',
          'Balance Sheet, Profit & Loss & Payroll processing',
        ],
        certificationInfo: 'RGCSM Certificate in Computerized Accounting (Tally with GST).',
        feeAmount: 4000,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/6_fcd96965.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 12,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'Accounting & Inventory in Tally',
            topics: ['Company Creation, Groups & Ledgers', 'Vouchers, Stock Items & Godowns'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'GST, TDS & Finalization',
            topics: ['GST Configuration & Returns', 'Banking, Payroll & Final Accounts'],
          },
        ],
      },
      {
        code: 'DTP',
        slug: 'desktop-publishing-dtp',
        name: 'Desktop Publishing (DTP)',
        category: 'Computer Applications',
        duration: '3 Months',
        eligibility: '8th / 10th Pass',
        shortDescription:
          'Master Adobe PageMaker, CorelDraw, and Adobe Photoshop for print media, branding, and studio design.',
        overview:
          'Creative and practical training in commercial graphic design, book layout, flex/banner designing, and photo retouching.',
        learningOutcomes: [
          'Design brochures, banners, wedding cards & books',
          'Photo editing & colour correction in Photoshop',
          'Vector logo and illustration work in CorelDraw',
        ],
        certificationInfo: 'RGCSM Certificate in Desktop Publishing (DTP).',
        feeAmount: 3800,
        admissionFeeAmount: 1000,
        imageUrl: '/assets/aistudio/ef48f458-7d7b-4364-a162-3d8c23488ba9_02a61d54.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 13,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'PageMaker & CorelDraw',
            topics: ['Multi-page Typesetting in PageMaker', 'Vector Graphics & Print Layout in CorelDraw'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Adobe Photoshop',
            topics: ['Layers, Masking & Retouching', 'Digital Poster & Social Creative Design'],
          },
        ],
      },
      {
        code: 'DCH',
        slug: 'dch-diploma-in-computer-hardware-and-networking',
        name: 'DCH & ADCHN — Computer Hardware & Networking',
        category: 'Computer Applications',
        duration: '6 Months',
        eligibility: '10th Pass',
        shortDescription:
          'Hands-on PC assembly, OS installation, troubleshooting, and LAN networking training.',
        overview:
          'Practical hardware and networking course covering desktop/laptop diagnostics, BIOS setup, driver troubleshooting, and small-office networking.',
        learningOutcomes: [
          'Assemble, upgrade and troubleshoot desktop PCs',
          'Install operating systems and resolve driver issues',
          'Configure wired/wireless LAN & peripheral sharing',
        ],
        certificationInfo: 'RGCSM Diploma in Computer Hardware & Networking.',
        feeAmount: 6500,
        admissionFeeAmount: 1200,
        imageUrl: '/assets/aistudio/131c3de4-cb93-4476-bbb6-fe3bf696a291_def59aa9.jfif',
        isFeatured: false,
        isAvailable: true,
        admissionOpen: true,
        displayOrder: 14,
        syllabus: [
          {
            moduleOrder: 1,
            moduleTitle: 'PC Hardware & Troubleshooting',
            topics: ['Motherboard, CPU, RAM & Storage', 'SMPS, BIOS & OS Installation'],
          },
          {
            moduleOrder: 2,
            moduleTitle: 'Networking Essentials',
            topics: ['IP Addressing & Cabling', 'Router Setup & Network Diagnostics'],
          },
        ],
      },
    ];

    for (const item of courseSeeds) {
      const { syllabus, ...courseRow } = item;
      const [insertedCourse] = await db.insert(courses).values(courseRow).returning();
      if (syllabus.length > 0) {
        await db.insert(courseSyllabus).values(
          syllabus.map((mod) => ({
            courseId: insertedCourse.id,
            moduleOrder: mod.moduleOrder,
            moduleTitle: mod.moduleTitle,
            topics: mod.topics,
          }))
        );
      }
    }
  }

  // 4. Gallery Categories & All 18 Photos
  const [{ value: catCount }] = await db
    .select({ value: count() })
    .from(galleryCategories);
  if (Number(catCount) === 0) {
    const insertedCats = await db
      .insert(galleryCategories)
      .values([
        { name: 'Computer Lab', slug: 'computer-lab', displayOrder: 1 },
        { name: 'Certificate Distribution', slug: 'certificate-distribution', displayOrder: 2 },
        { name: 'Classroom Activities', slug: 'classroom-activities', displayOrder: 3 },
        { name: 'Student Activities', slug: 'student-activities', displayOrder: 4 },
        { name: 'Events and Celebrations', slug: 'events-and-celebrations', displayOrder: 5 },
        { name: 'Institute Infrastructure', slug: 'institute-infrastructure', displayOrder: 6 },
      ])
      .returning();

    const catBySlug = Object.fromEntries(insertedCats.map((c) => [c.slug, c.id]));

    await db.insert(gallery).values([
      {
        categoryId: catBySlug['computer-lab'],
        title: 'Practical Computer Lab Session',
        caption: 'Students practising office applications and programming in the air-conditioned computer lab.',
        imageUrl: '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif',
        displayOrder: 1,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['classroom-activities'],
        title: 'Guided Lab & Classroom Mentorship',
        caption: 'Faculty supervising hands-on computer exercises at Vedanta Academy Badarpur.',
        imageUrl: '/assets/aistudio/0e39df3f-27d7-4f46-bbad-a18ade771896_d45ca6ec.jfif',
        displayOrder: 2,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'RGCSM Certificate Felicitation',
        caption: 'Faculty presenting RGCSM certificates to graduating students at Vedanta Academy.',
        imageUrl: '/assets/aistudio/60b036f1-deaa-4a71-9ac2-872fa5d85f97_0a97b5fe.jfif',
        displayOrder: 3,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'Certified Graduates Batch',
        caption: 'Successful students displaying their RGCSM certificates alongside academy faculty.',
        imageUrl: '/assets/aistudio/131c3de4-cb93-4476-bbb6-fe3bf696a291_def59aa9.jfif',
        displayOrder: 4,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['institute-infrastructure'],
        title: 'Academic Counselling & Office Desk',
        caption: 'Student support and admission counselling desk at Modak Complex, Badarpur.',
        imageUrl: '/assets/aistudio/ef48f458-7d7b-4364-a162-3d8c23488ba9_02a61d54.jfif',
        displayOrder: 5,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['institute-infrastructure'],
        title: 'Vedanta Academy Faculty Team',
        caption: 'Dedicated teaching faculty at Vedanta Academy Authorised RGCSM Study Center.',
        imageUrl: '/assets/aistudio/546014e8-0287-4b08-9933-f41614262a52_abfea3ad.jfif',
        displayOrder: 6,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['student-activities'],
        title: 'Student Batch Group',
        caption: 'Students after completing their scheduled lab session at the academy.',
        imageUrl: '/assets/aistudio/5e56cc61-89c6-47f4-b385-bf420431da9d_d4649f68.jfif',
        displayOrder: 7,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['student-activities'],
        title: 'Morning Batch Learners',
        caption: 'Students gathered in the institute hall before practical assessments.',
        imageUrl: '/assets/aistudio/bbc59945-db8f-48be-aa70-2b648b526bd0_a5544d39.jfif',
        displayOrder: 8,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['events-and-celebrations'],
        title: 'Batch Felicitation Gathering',
        caption: 'Students and faculty celebrating successful course completion.',
        imageUrl: '/assets/aistudio/f4e70378-129f-4b2e-8b04-2b9ef73a1342_16107834.jfif',
        displayOrder: 9,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'ADCAAP Certificate Award',
        caption: 'Student receiving Advance Diploma in Computer Application, Accounting & Publishing certificate.',
        imageUrl: '/assets/aistudio/4_801e651f.jfif',
        displayOrder: 10,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'ADCFT Certificate Award',
        caption: 'Graduate with RGCSM Advance Diploma in Computer Fundamentals & Tally certificate.',
        imageUrl: '/assets/aistudio/5_da4a172f.jfif',
        displayOrder: 11,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'DCAA Certificate Award',
        caption: 'Graduate holding Diploma in Computer Application & Accounting certificate.',
        imageUrl: '/assets/aistudio/6_fcd96965.jfif',
        displayOrder: 12,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'ADCAAP Achiever',
        caption: 'Student proudly holding RGCSM ADCAAP Grade-A certificate.',
        imageUrl: '/assets/aistudio/7_372a567f.jfif',
        displayOrder: 13,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'ADCAAP Diploma Recipient',
        caption: 'Certified ADCAAP graduate at Vedanta Academy Badarpur.',
        imageUrl: '/assets/aistudio/8_037dfe8f.jfif',
        displayOrder: 14,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'ADCAAP Honours Graduate',
        caption: 'Student presenting RGCSM ADCAAP certificate and student identity card.',
        imageUrl: '/assets/aistudio/13_4ac3c6ff.jfif',
        displayOrder: 15,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'ADCAAP Graduate Felicitation',
        caption: 'Graduate holding RGCSM certificate at the Badarpur study centre.',
        imageUrl: '/assets/aistudio/14_dc22a2eb.jfif',
        displayOrder: 16,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'RGCSM Certified Student',
        caption: 'Student receiving verified RGCSM diploma certificate.',
        imageUrl: '/assets/aistudio/15_4e16daac.jfif',
        displayOrder: 17,
        isFeatured: false,
      },
      {
        categoryId: catBySlug['certificate-distribution'],
        title: 'Diploma Presentation',
        caption: 'Student awarded RGCSM certificate upon successful examination completion.',
        imageUrl: '/assets/aistudio/16_038b7d42.jfif',
        displayOrder: 18,
        isFeatured: false,
      },
    ]);
  }

  // 5. Notices
  const [{ value: noticeCount }] = await db.select({ value: count() }).from(notices);
  if (Number(noticeCount) === 0) {
    await db.insert(notices).values([
      {
        title: 'Admissions Open for Session 2026–27 (DOAP, ADCA, PGDCA, DCAA, Tally & AI)',
        category: 'Admission Notices',
        summary:
          'Online and offline admission forms are now open for upcoming morning and afternoon batches at Vedanta Academy Badarpur.',
        content:
          'Students seeking enrolment in RGCSM-certified diploma and certificate programmes (DOAP, ADCA, PGDCA, DCAA, DCA, ADCAAP, Tally with GST, Python, and Artificial Intelligence) may submit their application online through the Online Admission portal or visit the institute office at Modak Complex, S.T. Road, Badarpur.',
        publishDate: '2026-11-20',
        expiryDate: '2027-03-31',
        isPinned: true,
        isActive: true,
      },
      {
        title: 'RGCSM Half-Yearly & Final Practical Examination Schedule',
        category: 'Examination Notices',
        summary:
          'Practical and theory examination dates announced for enrolled ADCA, ADCAAP, DOAP, and DCAA batches.',
        content:
          'All regular batch students are advised to verify their attendance and clear pending tuition installments prior to admit card issuance. Contact the office desk or check the Student Corner for fee status.',
        publishDate: '2026-11-15',
        isPinned: true,
        isActive: true,
      },
      {
        title: 'Certificate Distribution for April 2025 – March 2026 Batch Completed',
        category: 'Result Announcements',
        summary:
          'RGCSM mark sheets and certificates for qualified ADCAAP, ADCFT, and DCAA students are available at the office.',
        content:
          'Students who appeared in the March 2026 examination may collect their original RGCSM certificates and mark sheets with their institute Identity Card between 10:00 AM and 5:00 PM.',
        publishDate: '2026-11-05',
        isPinned: false,
        isActive: true,
      },
    ]);
  }

  // 6. Testimonials
  const [{ value: testCount }] = await db.select({ value: count() }).from(testimonials);
  if (Number(testCount) === 0) {
    await db.insert(testimonials).values([
      {
        studentName: 'Maheusa Yeasmin',
        courseName: 'ADCAAP (2025–2026)',
        batchYear: '2026',
        currentRole: 'RGCSM Certified Graduate',
        quote:
          'Before joining Vedanta Academy Badarpur, I had little hands-on computer experience. Daily practical lab sessions in MS Office, Tally with GST, and DTP helped me earn Grade A in my RGCSM final exam.',
        photoUrl: '/assets/aistudio/4_801e651f.jfif',
        isActive: true,
        displayOrder: 1,
      },
      {
        studentName: 'Sajjani Chakraborty',
        courseName: 'ADCFT (2025–2026)',
        batchYear: '2026',
        currentRole: 'Accounting & Computer Graduate',
        quote:
          'The faculty explains every Tally GST voucher and Excel formula step by step until every student understands. Vedanta Academy gives the best personal attention in Badarpur.',
        photoUrl: '/assets/aistudio/5_da4a172f.jfif',
        isActive: true,
        displayOrder: 2,
      },
      {
        studentName: 'Sumith Nath',
        courseName: 'DCAA (2025–2026)',
        batchYear: '2026',
        currentRole: 'Certified Computer & Accounting Graduate',
        quote:
          'Completing DCAA at Vedanta Academy gave me complete confidence in MS Office and computerized Tally accounting for office and banking roles.',
        photoUrl: '/assets/aistudio/6_fcd96965.jfif',
        isActive: true,
        displayOrder: 3,
      },
    ]);
  }

  // 7. Social Links (only verified links active; others editable placeholders for Admin)
  const [{ value: socialCount }] = await db.select({ value: count() }).from(socialLinks);
  if (Number(socialCount) === 0) {
    await db.insert(socialLinks).values([
      {
        platform: 'whatsapp',
        label: 'WhatsApp',
        url: 'https://wa.me/919101875762',
        isActive: true,
        displayOrder: 1,
      },
      {
        platform: 'facebook',
        label: 'Facebook',
        url: '',
        isActive: false,
        displayOrder: 2,
      },
      {
        platform: 'instagram',
        label: 'Instagram',
        url: '',
        isActive: false,
        displayOrder: 3,
      },
      {
        platform: 'youtube',
        label: 'YouTube',
        url: '',
        isActive: false,
        displayOrder: 4,
      },
    ]);
  }
}
