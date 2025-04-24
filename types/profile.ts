export type StudentStage = 'APPLYING' | 'ADMITTED' | 'STUDYING' | 'CPT';

export interface ChecklistItem {
  id: string;
  name: string;
  description: string;
  completed: boolean;
  links?: string[];
}

export interface StageChecklist {
  [key: string]: ChecklistItem;
}

export interface ProfileCompletion {
  APPLYING?: StageChecklist;
  ADMITTED?: StageChecklist;
  STUDYING?: StageChecklist;
  CPT?: StageChecklist;
}

export interface UserPreferences {
  country?: string;
  degreeType?: 'UG' | 'MS' | 'PhD';
  major?: string;
  moveDate?: string;
  selectedChallenges?: string[];
  checklistStyle?: string;
  discovery?: {
    dietary?: string[];  // vegetarian, halal, vegan, etc.
    grocery?: string[];  // Indian, Mexican, Asian, etc.
    restaurant?: string[]; // Budget, Fast-food, Fine-dining, etc.
    housing?: string[];  // On-campus, Shared, Studio, etc.
    budget?: string | string[]; // Budget preferences: Low, Medium, High
    location?: string | string[]; // Location preferences: On Campus, Near Campus, etc.
    quality?: string | string[]; // Quality preferences: High rated, etc.
    favoriteCategories?: string[]; // Categories the user frequently visits
    favorites?: string[]; // IDs of favorite items
  };
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  major?: string;
  country?: string;
  stage: StudentStage;
  interests?: string[];
  careerGoals?: string[];
  bio?: string;
  profileCompletion?: ProfileCompletion;
  preferences?: UserPreferences;
}

export const CHECKLIST_ITEMS: Record<StudentStage, ChecklistItem[]> = {
  APPLYING: [
    {
      id: 'transcripts',
      name: 'Academic Transcripts',
      description: 'Obtain official transcripts from all previously attended institutions. Ensure they are translated into English if necessary and certified.',
      completed: false
    },
    {
      id: 'standardized_tests',
      name: 'Standardized Tests',
      description: 'Register for and complete required standardized tests such as TOEFL, IELTS, SAT, or GRE, depending on program requirements.',
      completed: false
    },
    {
      id: 'recommendations',
      name: 'Letters of Recommendation',
      description: 'Request letters from professors or professionals who can attest to your qualifications. Provide them with sufficient time and necessary information to write a detailed recommendation.',
      completed: false
    },
    {
      id: 'statement',
      name: 'Statement of Purpose',
      description: 'Draft a compelling essay outlining your academic and professional goals, reasons for choosing the specific program, and how it aligns with your career aspirations.',
      completed: false
    },
    {
      id: 'resume',
      name: 'Resume/CV',
      description: 'Prepare a detailed resume highlighting your educational background, work experience, skills, and extracurricular activities relevant to your field of study.',
      completed: false
    },
    {
      id: 'financial_docs',
      name: 'Financial Documentation',
      description: 'Gather proof of financial resources to demonstrate your ability to cover tuition and living expenses. This may include bank statements, affidavits of support, or scholarship letters.',
      completed: false
    },
    {
      id: 'application',
      name: 'Application Submission',
      description: 'Complete and submit application forms for your chosen universities before their respective deadlines. Ensure all required documents are included.',
      completed: false
    },
    {
      id: 'fees',
      name: 'Application Fees',
      description: 'Pay the necessary application fees for each university. Keep receipts or confirmations for your records.',
      completed: false
    },
    {
      id: 'interview',
      name: 'Interview Preparation',
      description: 'Prepare for potential admission interviews by researching common questions, practicing responses, and understanding the program\'s specifics.',
      completed: false
    },
    {
      id: 'visa_info',
      name: 'Visa Information',
      description: 'Research the student visa requirements for your destination country, including necessary documentation, application procedures, and timelines.',
      completed: false
    }
  ],
  ADMITTED: [
    {
      id: 'acceptance',
      name: 'Acceptance Confirmation',
      description: 'Officially accept the admission offer from your chosen university by following their specified procedures and deadlines.',
      completed: false
    },
    {
      id: 'i20',
      name: 'Form I-20',
      description: 'Obtain the Form I-20 from your university, which is required for the F-1 student visa application.',
      completed: false
    },
    {
      id: 'sevis',
      name: 'SEVIS Fee Payment',
      description: 'Pay the SEVIS I-901 fee, a mandatory fee for international students applying for the F-1 visa.',
      completed: false
    },
    {
      id: 'f1_visa',
      name: 'F-1 Visa Application',
      description: 'Schedule and attend your visa interview at the U.S. embassy or consulate. Prepare all required documents, including your passport, Form I-20, SEVIS fee receipt, and financial evidence.',
      completed: false
    },
    {
      id: 'insurance',
      name: 'Health Insurance',
      description: 'Arrange for health insurance coverage that meets your university\'s requirements. Some universities offer their own plans, while others may require you to find external coverage.',
      completed: false
    },
    {
      id: 'vaccinations',
      name: 'Vaccination Records',
      description: 'Obtain and submit proof of required immunizations as specified by your university. This may include vaccines for measles, mumps, rubella, and others.',
      completed: false
    },
    {
      id: 'housing',
      name: 'Housing Arrangements',
      description: 'Secure accommodation, whether on-campus or off-campus. Review housing options provided by the university and consider factors like proximity to campus, cost, and amenities.',
      completed: false
    },
    {
      id: 'travel',
      name: 'Travel Plans',
      description: 'Book your travel to the U.S., ensuring arrival in time for orientation. Consider factors like flight duration, layovers, and transportation from the airport to your accommodation.',
      completed: false
    },
    {
      id: 'orientation',
      name: 'Orientation Registration',
      description: 'Register for and plan to attend international student orientation sessions offered by your university to familiarize yourself with campus resources and policies.',
      completed: false
    },
    {
      id: 'emergency',
      name: 'Emergency Contacts',
      description: 'Compile a list of emergency contacts, including university support services, local emergency numbers, and contacts back home.',
      completed: false
    }
  ],
  STUDYING: [
    {
      id: 'course_registration',
      name: 'Course Registration',
      description: 'Register for your courses according to your program requirements and academic plan.',
      completed: false
    }
  ],
  CPT: [
    {
      id: 'cpt_eligibility',
      name: 'Check CPT Eligibility',
      description: 'Verify that you meet all requirements: completed 2 semesters, maintaining F-1 status, and have a job offer related to your major.',
      completed: false
    },
    {
      id: 'cpt_job_offer',
      name: 'Secure Internship Offer',
      description: 'Find and secure an internship offer. The offer letter must include: company details, start/end dates, hours per week, and job description.',
      completed: false
    },
    {
      id: 'cpt_advisor_approval',
      name: 'Get Academic Advisor Approval',
      description: 'Meet with your academic advisor to get approval for the internship and ensure it aligns with your curriculum.',
      completed: false
    },
    {
      id: 'cpt_isss_application',
      name: 'Submit ISSS Application',
      description: 'Complete the CPT application form and submit it to ISSS along with your offer letter and advisor approval.',
      completed: false
    },
    {
      id: 'cpt_i20_update',
      name: 'Receive Updated I-20',
      description: 'Once approved, you will receive an updated I-20 with CPT authorization. Wait for this before starting your internship.',
      completed: false
    }
  ]
}; 