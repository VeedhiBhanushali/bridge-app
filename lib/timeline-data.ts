import { ChecklistItem } from '@/types/profile';

// Extend the ChecklistItem type to include links
export interface EnhancedChecklistItem extends ChecklistItem {
  links?: string[];
}

export const TIMELINE_TASKS: Record<string, EnhancedChecklistItem[]> = {
  UG: [
    {
      id: 'ug-1',
      name: 'Research Universities',
      description: 'Identify U.S. universities that align with your academic interests and career goals.',
      completed: false
    },
    {
      id: 'ug-2',
      name: 'Prepare Financial Documents',
      description: 'Gather bank statements and financial affidavits to demonstrate your ability to fund your education.',
      completed: false
    },
    {
      id: 'ug-3',
      name: 'Take Standardized Tests',
      description: 'Register and prepare for required tests like SAT or ACT, and English proficiency exams such as TOEFL or IELTS.',
      completed: false
    },
    {
      id: 'ug-4',
      name: 'Obtain Transcripts',
      description: 'Request official transcripts from your secondary school; ensure they are translated into English if necessary.',
      completed: false
    },
    {
      id: 'ug-5',
      name: 'Secure Recommendation Letters',
      description: 'Obtain at least two letters of recommendation from teachers or mentors familiar with your academic abilities.',
      completed: false
    },
    {
      id: 'ug-6',
      name: 'Write Personal Statement',
      description: 'Craft a compelling personal statement that highlights your achievements and aspirations.',
      completed: false
    },
    {
      id: 'ug-7',
      name: 'Complete Application Forms',
      description: 'Fill out application forms through platforms like the Common App or directly via university websites.',
      completed: false
    },
    {
      id: 'ug-8',
      name: 'Pay Application Fees',
      description: 'Submit the required application fees; fee waivers may be available for eligible students.',
      completed: false
    },
    {
      id: 'ug-9',
      name: 'Submit Financial Aid Applications',
      description: 'Apply for scholarships and grants; note that international students are not eligible for FAFSA.',
      completed: false
    },
    {
      id: 'ug-10',
      name: 'Attend Interviews',
      description: 'Participate in interviews if required by the university as part of the admission process.',
      completed: false
    },
    {
      id: 'ug-11',
      name: 'Receive Admission Decision',
      description: 'Await admission decisions and respond accordingly to offers received.',
      completed: false
    },
    {
      id: 'ug-12',
      name: 'Obtain I-20 Form',
      description: 'Upon acceptance, receive the I-20 form necessary for the student visa application.',
      completed: false
    },
    {
      id: 'ug-13',
      name: 'Apply for Student Visa',
      description: 'Schedule and attend a visa interview at the U.S. embassy or consulate in your country.',
      completed: false
    },
    {
      id: 'ug-14',
      name: 'Arrange Housing and Travel',
      description: 'Secure accommodation and book travel arrangements to the U.S.',
      completed: false
    },
    {
      id: 'ug-15',
      name: 'Attend Orientation',
      description: 'Participate in orientation programs to acclimate to the university environment.',
      completed: false
    }
  ],
  MS: [
    {
      id: 'ms-1',
      name: 'Research Graduate Programs',
      description: 'Identify graduate programs that match your academic and professional objectives.',
      completed: false
    },
    {
      id: 'ms-2',
      name: 'Prepare Financial Documents',
      description: 'Gather necessary financial documentation to demonstrate your ability to fund your studies.',
      completed: false
    },
    {
      id: 'ms-3',
      name: 'Take Standardized Tests',
      description: 'Register and prepare for required tests like GRE or GMAT, and English proficiency exams such as TOEFL or IELTS.',
      completed: false
    },
    {
      id: 'ms-4',
      name: 'Obtain Transcripts',
      description: 'Request official transcripts from your undergraduate institution; ensure they are translated into English if necessary.',
      completed: false
    },
    {
      id: 'ms-5',
      name: 'Secure Recommendation Letters',
      description: 'Obtain at least two letters of recommendation from professors or professional supervisors.',
      completed: false
    },
    {
      id: 'ms-6',
      name: 'Write Statement of Purpose',
      description: 'Compose a statement outlining your academic interests, research goals, and reasons for pursuing graduate study.',
      completed: false
    },
    {
      id: 'ms-7',
      name: 'Update Resume/CV',
      description: 'Prepare a detailed resume or curriculum vitae highlighting your academic and professional experiences.',
      completed: false
    },
    {
      id: 'ms-8',
      name: 'Complete Application Forms',
      description: 'Fill out application forms through university websites or centralized application systems.',
      completed: false
    },
    {
      id: 'ms-9',
      name: 'Pay Application Fees',
      description: 'Submit the required application fees; fee waivers may be available for eligible students.',
      completed: false
    },
    {
      id: 'ms-10',
      name: 'Submit Financial Aid Applications',
      description: 'Apply for scholarships and assistantships; note that international students are not eligible for FAFSA.',
      completed: false
    },
    {
      id: 'ms-11',
      name: 'Attend Interviews',
      description: 'Participate in interviews if required by the graduate program as part of the admission process.',
      completed: false
    },
    {
      id: 'ms-12',
      name: 'Receive Admission Decision',
      description: 'Await admission decisions and respond accordingly to offers received.',
      completed: false
    },
    {
      id: 'ms-13',
      name: 'Obtain I-20 Form',
      description: 'Upon acceptance, receive the I-20 form necessary for the student visa application.',
      completed: false
    },
    {
      id: 'ms-14',
      name: 'Apply for Student Visa',
      description: 'Schedule and attend a visa interview at the U.S. embassy or consulate in your country.',
      completed: false
    },
    {
      id: 'ms-15',
      name: 'Arrange Housing and Travel',
      description: 'Secure accommodation and book travel arrangements to the U.S.',
      completed: false
    },
    {
      id: 'ms-16',
      name: 'Attend Orientation',
      description: 'Participate in orientation programs to acclimate to the university environment.',
      completed: false
    }
  ],
  ADMITTED: [
    {
      id: 'admit-1',
      name: 'Secure Housing',
      description: 'Explore on-campus and off-campus housing. Try platforms like Zillow or contact university housing.',
      completed: false,
      links: ['https://www.zillow.com/', 'https://www.sjsu.edu/housing/']
    },
    {
      id: 'admit-2',
      name: 'Meet Your Roommate',
      description: 'Join community groups or roommate matching tools to connect with your potential roommates.',
      completed: false,
      links: ['https://www.facebook.com/groups/SJSU.Roommates']
    },
    {
      id: 'admit-3',
      name: 'Book Your Flight',
      description: 'Buy your flight ticket based on university reporting date. Book early to get better prices.',
      completed: false,
      links: ['https://www.skyscanner.com/']
    },
    {
      id: 'admit-4',
      name: 'Pay SEVIS Fee',
      description: 'Pay the SEVIS I-901 fee after getting your I-20. This is needed for your visa.',
      completed: false,
      links: ['https://fmjfee.com/i901fee/index.html']
    },
    {
      id: 'admit-5',
      name: 'Apply for F-1 Visa',
      description: 'Book your visa appointment at the nearest U.S. embassy or consulate.',
      completed: false,
      links: ['https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html']
    },
    {
      id: 'admit-6',
      name: 'Join Bridge Discord',
      description: 'Start making friends and ask questions in the official Bridge community.',
      completed: false,
      links: ['https://discord.gg/international-students']
    },
    {
      id: 'admit-7',
      name: 'Complete Immunizations',
      description: "Check your university's vaccination requirements and complete them before departure.",
      completed: false,
      links: ['https://www.sjsu.edu/studenthealth/immunizations/']
    },
    {
      id: 'admit-8',
      name: 'Set Up Banking',
      description: 'Explore options like Bank of America or Chase for setting up a U.S. bank account.',
      completed: false,
      links: ['https://www.bankofamerica.com/', 'https://www.chase.com/']
    },
    {
      id: 'admit-9',
      name: 'Prepare Documents Folder',
      description: 'Create a folder with your I-20, visa, transcripts, proof of funds, and health insurance.',
      completed: false,
      links: []
    },
    {
      id: 'admit-10',
      name: 'Orientation & Welcome Events',
      description: 'Mark your calendar for pre-semester meetups and orientation.',
      completed: false,
      links: ['https://www.sjsu.edu/newspartans/orientation/']
    }
  ],
  STUDYING: [
    {
      id: 'study-1',
      name: 'Set Up Student Portal',
      description: 'Log in to your university portal and complete your student profile setup.',
      completed: false,
      links: ['https://my.sjsu.edu/']
    },
    {
      id: 'study-2',
      name: 'Get Student ID Card',
      description: 'Visit the campus ID center to get your student identification card.',
      completed: false,
      links: ['https://www.sjsu.edu/towercardoffice/']
    },
    {
      id: 'study-3',
      name: 'Register for Classes',
      description: 'Enroll in your required courses for the semester through the student portal.',
      completed: false,
      links: ['https://www.sjsu.edu/registrar/registration/']
    },
    {
      id: 'study-4',
      name: 'Purchase Textbooks',
      description: 'Get your required textbooks from the bookstore or online retailers.',
      completed: false,
      links: ['https://sjsu.bncollege.com/']
    },
    {
      id: 'study-5',
      name: 'Setup Campus WiFi',
      description: 'Connect your devices to the campus WiFi network for internet access.',
      completed: false,
      links: ['https://www.sjsu.edu/it/services/network/wireless/']
    },
    {
      id: 'study-6',
      name: 'Attend First Week Events',
      description: 'Participate in welcome week activities to make friends and learn about campus resources.',
      completed: false,
      links: ['https://www.sjsu.edu/getinvolved/']
    },
    {
      id: 'study-7',
      name: 'Join Student Clubs',
      description: 'Explore and join student organizations that match your interests.',
      completed: false,
      links: ['https://www.sjsu.edu/getinvolved/student-orgs/']
    },
    {
      id: 'study-8',
      name: 'Explore Career Services',
      description: 'Visit the career center to learn about internship and job opportunities.',
      completed: false,
      links: ['https://www.sjsu.edu/careercenter/']
    },
    {
      id: 'study-9',
      name: 'Meet with Academic Advisor',
      description: 'Schedule an appointment with your advisor to plan your academic journey.',
      completed: false,
      links: ['https://www.sjsu.edu/advising/']
    },
    {
      id: 'study-10',
      name: 'Learn Campus Resources',
      description: 'Familiarize yourself with the library, tutoring center, and other campus facilities.',
      completed: false,
      links: ['https://www.sjsu.edu/learnanywhere/campus-resources/']
    }
  ]
}; 