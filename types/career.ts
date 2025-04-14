export interface CareerProgress {
  cptEligible: boolean;
  resumeReviewed: boolean;
  savedJobs: string[];
  lastResumeReview?: {
    timestamp: Date;
    feedback: string[];
  };
}

// Remove CPT_TIMELINE and CPTStep since they're now in profile 