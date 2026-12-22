export type UserRole = "STUDENT" | "RECRUITER" | "COORDINATOR" | "ADMIN";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type VerificationStatus = "UNVERIFIED" | "VERIFIED" | "REJECTED";
export type EmploymentType = "FULL_TIME" | "INTERNSHIP" | "PART_TIME" | "CONTRACT";
export type WorkMode = "ONSITE" | "HYBRID" | "REMOTE";
export type JobStatus = "DRAFT" | "OPEN" | "CLOSED" | "ARCHIVED";
export type ApplicationStatus =
  | "APPLIED"
  | "UNDER_REVIEW"
  | "SHORTLISTED"
  | "INTERVIEW_SCHEDULED"
  | "SELECTED"
  | "REJECTED"
  | "WITHDRAWN";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified?: boolean;
  studentProfileId?: string;
  recruiterProfileId?: string;
  coordinatorProfileId?: string;
  companyId?: string;
  companyName?: string;
  universityId?: string;
  universityName?: string;
  approvalStatus?: ApprovalStatus;
}

export interface EligibilityCriterionResult {
  criterion: "BRANCH" | "DEGREE" | "CGPA" | "BACKLOGS" | "GRADUATION_YEAR" | "DEADLINE" | "STATUS";
  name: string;
  required: string | number;
  actual: string | number;
  passed: boolean;
  message: string;
}

export interface EligibilityResult {
  isEligible: boolean;
  criteria: EligibilityCriterionResult[];
  summary: string;
}

export interface ProjectItem {
  title: string;
  description: string;
  techStack: string;
  url?: string;
}

export interface CertificationItem {
  name: string;
  issuer: string;
  year: string;
  credentialUrl?: string;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  duration: string;
  description: string;
}

export interface StudentProfileData {
  id: string;
  userId: string;
  universityId?: string | null;
  universityName: string;
  degree: string;
  branch: string;
  graduationYear: number;
  cgpa: number;
  backlogs: number;
  phone?: string | null;
  headline?: string | null;
  bio?: string | null;
  skills: string;
  technicalInterests: string;
  projectsJson: string;
  certificationsJson: string;
  experienceJson: string;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
}

export interface CompanyData {
  id: string;
  name: string;
  slug: string;
  industry: string;
  website?: string | null;
  logoUrl?: string | null;
  headquarters?: string | null;
  companySize?: string | null;
  description?: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt?: string | null;
  openJobsCount?: number;
}

export interface RecruiterProfileData {
  id: string;
  userId: string;
  companyId: string;
  designation: string;
  phone?: string | null;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string | null;
  company?: CompanyData;
}

export interface ResumeData {
  id: string;
  studentId: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageProvider: string;
  isDefault: boolean;
  createdAt: string;
}

export interface JobPostingData {
  id: string;
  recruiterId: string;
  companyId: string;
  companyName: string;
  companyIndustry?: string;
  companyWebsite?: string | null;
  companyVerified?: boolean;
  hiringDriveId?: string | null;
  title: string;
  role: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  description: string;
  responsibilities: string;
  requiredSkills: string;
  location: string;
  salaryPackage: string;
  stipend?: string | null;
  minCgpa: number;
  maxBacklogs: number;
  eligibleBranches: string[];
  eligibleDegrees: string[];
  eligibleBatch: number;
  openingsCount: number;
  deadline: string;
  isFeatured: boolean;
  status: JobStatus;
  createdAt: string;
  applicationCount?: number;
  userEligibility?: EligibilityResult;
  hasApplied?: boolean;
  applicationStatus?: ApplicationStatus;
  isSaved?: boolean;
}

export interface InterviewData {
  id: string;
  applicationId: string;
  recruiterId: string;
  title: string;
  roundName: string;
  scheduledAt: string;
  durationMinutes: number;
  mode: string;
  meetingLink?: string | null;
  location?: string | null;
  notes?: string | null;
  status: string;
}

export interface JobApplicationData {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  universityName?: string;
  degree?: string;
  branch: string;
  cgpa: number;
  backlogs: number;
  graduationYear: number;
  skills: string;
  resumeId?: string | null;
  resumeTitle?: string | null;
  jobId: string;
  jobTitle: string;
  employmentType?: EmploymentType;
  companyName: string;
  status: ApplicationStatus;
  coverNote?: string | null;
  feedback?: string | null;
  internalNotes?: string | null;
  interviews?: InterviewData[];
  appliedAt: string;
  updatedAt: string;
}

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface PlatformAnalytics {
  totalStudents: number;
  totalRecruiters: number;
  pendingRecruiters: number;
  totalCompanies: number;
  verifiedCompanies: number;
  totalUniversities: number;
  totalJobs: number;
  activeJobs: number;
  internshipJobs: number;
  totalApplications: number;
  selectedCount: number;
  openReportsCount: number;
  placementRatePercent: number;
  branchStats: { branch: string; students: number; placed: number }[];
  applicationStatusDistribution: { status: string; count: number }[];
  recentJobs: { id: string; title: string; company: string; applications: number; status: string }[];
}
