export type ModuleId =
  | 'overview'
  | 'goals'
  | 'planner'
  | 'calendar'
  | 'tasks'
  | 'career'
  | 'programming'
  | 'english'
  | 'education'
  | 'finance'
  | 'health'
  | 'habits'
  | 'journal'
  | 'reports'
  | 'settings';

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type GoalCategory =
  | 'Career'
  | 'Programming'
  | 'English'
  | 'Education'
  | 'Finance'
  | 'Health'
  | 'Personal Growth'
  | 'Lifestyle';

export type GoalStatus = 'Not Started' | 'In Progress' | 'Completed' | 'On Hold';

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  startDate: string;
  targetDate: string;
  priority: Priority;
  targetMetric: string;
  currentValue: number;
  targetValue: number;
  progress: number;
  status: GoalStatus;
  milestones: Milestone[];
  notes: string;
  createdAt: string;
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Completed' | 'Cancelled';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  startTime?: string;
  endTime?: string;
  subtasks: Subtask[];
  isTopPriority?: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface DailyRoutineItem {
  id: string;
  title: string;
  time: string;
  completedDates: string[];
}

export interface DailyReview {
  date: string;
  topPriorities: [string, string, string];
  accomplished: string;
  learned: string;
  problems: string;
  improveTomorrow: string;
  dailyNotes: string;
  productivityScore: number;
}

export type EventCategory = 'Personal' | 'Career' | 'Education' | 'Health' | 'Finance' | 'Deadline';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  category: EventCategory;
  reminderMinutes: number;
}

export type JobStatus = 'Interested' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export interface JobApplication {
  id: string;
  company: string;
  position: string;
  applicationDate: string;
  jobLink: string;
  status: JobStatus;
  interviewDate?: string;
  location: string;
  salaryRange?: string;
  notes: string;
}

export interface CareerMilestone {
  id: string;
  title: string;
  type: 'Roadmap' | 'Achievement' | 'Experience' | 'Certification' | 'Internship' | 'Project';
  date: string;
  organization?: string;
  completed: boolean;
  description: string;
}

export type SkillLevel = 'Beginner' | 'Elementary' | 'Intermediate' | 'Advanced' | 'Expert';
export type TechCategory = 'Frontend' | 'Backend' | 'Database' | 'Tools';

export interface TechSkill {
  id: string;
  name: string;
  category: TechCategory;
  level: SkillLevel;
  progress: number;
  goal: string;
  hoursLogged: number;
  lastPracticed?: string;
}

export interface StudySession {
  id: string;
  date: string;
  durationMinutes: number;
  topic: string;
  subject: 'Programming' | 'English' | 'Education';
  notes: string;
}

export interface LearningResource {
  id: string;
  title: string;
  url: string;
  type: 'Course' | 'Book' | 'Docs' | 'Video' | 'Article';
  domain: 'Programming' | 'English' | 'Education' | 'Career';
  progress: number;
  completed: boolean;
  notes: string;
}

export type ProjectStatus = 'Planning' | 'In Progress' | 'Completed' | 'Deployed' | 'On Hold';

export interface DevProject {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  status: ProjectStatus;
  progress: number;
  repoUrl?: string;
  liveUrl?: string;
  targetDate: string;
  achievements: string;
}

export interface VocabWord {
  id: string;
  word: string;
  meaning: string;
  exampleSentence: string;
  partOfSpeech: string;
  dateAdded: string;
  mastered: boolean;
}

export interface EnglishPracticeLog {
  id: string;
  date: string;
  skill: 'Speaking' | 'Listening' | 'Reading' | 'Writing' | 'Grammar';
  minutes: number;
  topic: string;
  completed: boolean;
}

export interface EnglishDailyChecklistItem {
  id: string;
  label: string;
  targetMinutes: number;
  completedDates: string[];
}

export interface CourseItem {
  id: string;
  title: string;
  platform: string;
  instructor: string;
  category: string;
  totalLessons: number;
  completedLessons: number;
  status: 'Active' | 'Completed' | 'Planned';
  notes: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  course: string;
  type: 'Assignment' | 'Exam' | 'Quiz' | 'Project';
  dueDate: string;
  status: 'Pending' | 'Completed';
  notes: string;
}

export type ExpenseCategory =
  | 'Food'
  | 'Transportation'
  | 'Education'
  | 'Technology'
  | 'Family'
  | 'Personal'
  | 'Shopping'
  | 'Other';

export type IncomeCategory = 'Salary' | 'Freelance' | 'Scholarship' | 'Gift' | 'Side Project' | 'Other';

export type TransactionType = 'income' | 'expense' | 'savings';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: ExpenseCategory | IncomeCategory | 'Savings';
  date: string;
  notes: string;
}

export interface CategoryBudget {
  category: ExpenseCategory;
  monthlyLimit: number;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  notes: string;
}

export interface HealthLog {
  date: string;
  waterLiters: number;
  sleepHours: number;
  sleepQuality: 1 | 2 | 3 | 4 | 5;
  exerciseMinutes: number;
  workoutType: string;
  steps: number;
  notes: string;
}

export interface HealthTargets {
  waterLiters: number;
  sleepHours: number;
  exerciseMinutes: number;
  steps: number;
}

export interface WorkoutScheduleItem {
  id: string;
  day: string;
  focus: string;
  durationMinutes: number;
  exercises: string;
}

export interface Habit {
  id: string;
  title: string;
  category: GoalCategory;
  frequency: 'Daily' | 'Weekdays' | 'Weekly';
  targetDaysPerWeek: number;
  color: string;
  completedDates: string[];
  createdAt: string;
}

export type Mood = 'Great' | 'Good' | 'Calm' | 'Tired' | 'Stressed' | 'Challenged';

export interface JournalEntry {
  id: string;
  title: string;
  date: string;
  mood: Mood;
  tags: string[];
  content: string;
  gratefulFor: string;
  achieved: string;
  learned: string;
  difficult: string;
  improve: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  module: ModuleId;
}

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'KHR' | 'SGD' | 'JPY';

export interface UserProfile {
  name: string;
  email: string;
  roleTitle: string;
  targetRole: string;
  location: string;
  bio: string;
  avatarUrl: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  currency: CurrencyCode;
  englishDailyGoalMinutes: number;
  notificationsEnabled: boolean;
  deadlineReminders: boolean;
  habitReminders: boolean;
  weeklyReportDigest: boolean;
  sidebarCollapsed: boolean;
}

export interface AppState {
  profile: UserProfile;
  settings: AppSettings;
  goals: Goal[];
  tasks: Task[];
  routines: DailyRoutineItem[];
  dailyReviews: Record<string, DailyReview>;
  events: CalendarEvent[];
  jobApplications: JobApplication[];
  careerMilestones: CareerMilestone[];
  skills: TechSkill[];
  studySessions: StudySession[];
  resources: LearningResource[];
  projects: DevProject[];
  vocab: VocabWord[];
  englishPracticeLogs: EnglishPracticeLog[];
  englishChecklist: EnglishDailyChecklistItem[];
  courses: CourseItem[];
  assignments: AssignmentItem[];
  transactions: Transaction[];
  budgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  healthLogs: Record<string, HealthLog>;
  healthTargets: HealthTargets;
  workoutSchedule: WorkoutScheduleItem[];
  habits: Habit[];
  journal: JournalEntry[];
  notifications: AppNotification[];
}
