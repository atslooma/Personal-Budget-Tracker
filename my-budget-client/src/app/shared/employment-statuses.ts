// نفس الرموز الموجودة في الـ Backend (EmploymentStatuses.cs)
export const EMPLOYMENT_STATUSES = [
  'Employee', 'Retired', 'Freelancer', 'JobSeeker', 'Student', 'Homemaker', 'Other'
] as const;

export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];
