export interface WebsiteSettings {
  id: number;
  key: string;
  instituteName: string;
  tagline: string;
  aboutHeading: string;
  aboutHistory: string;
  promoMessage: string;
  address: string;
  phone1: string;
  phone2: string;
  phone3: string;
  email: string;
  whatsappNumber: string;
  websiteUrl: string;
  logoUrl: string;
  rgcsmLogoUrl: string;
  seoTitle: string;
  seoDescription: string;
  footerText: string;
  googleAnalyticsId?: string | null;
  googleSearchConsoleCode?: string | null;
  razorpayKeyId?: string | null;
  razorpayMode: string;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  badgeText: string;
  imageUrl: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  displayOrder: number;
  isActive: boolean;
}

export interface SyllabusModule {
  id?: number;
  courseId?: number;
  moduleOrder: number;
  moduleTitle: string;
  topics: string[];
}

export interface Course {
  id: number;
  code: string;
  slug: string;
  name: string;
  category: string;
  duration: string;
  eligibility: string;
  shortDescription: string;
  overview: string;
  learningOutcomes: string[];
  certificationInfo: string;
  feeAmount: number;
  admissionFeeAmount: number;
  imageUrl: string;
  isFeatured: boolean;
  isAvailable: boolean;
  admissionOpen: boolean;
  displayOrder: number;
  syllabus: SyllabusModule[];
}

export interface Notice {
  id: number;
  title: string;
  category: string;
  summary: string;
  content: string;
  pdfUrl?: string | null;
  pdfName?: string | null;
  publishDate: string;
  expiryDate?: string | null;
  isPinned: boolean;
  isActive: boolean;
}

export interface GalleryCategory {
  id: number;
  name: string;
  slug: string;
  displayOrder: number;
}

export interface GalleryItem {
  id: number;
  categoryId: number;
  title: string;
  caption: string;
  imageUrl: string;
  displayOrder: number;
  isFeatured: boolean;
}

export interface Testimonial {
  id: number;
  studentName: string;
  courseName: string;
  batchYear: string;
  currentRole: string;
  quote: string;
  photoUrl?: string | null;
  isActive: boolean;
  displayOrder: number;
}

export interface SocialLink {
  id: number;
  platform: string;
  label: string;
  url: string;
  isActive: boolean;
  displayOrder: number;
}

export interface PaymentGatewayInfo {
  mode: string;
  keyId: string;
  razorpayConfigured: boolean;
}

export interface StudentRecord {
  id: number;
  enrollmentNumber: string;
  fullName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  gender: string;
  mobile: string;
  whatsapp: string;
  email: string;
  villageTown: string;
  postOffice: string;
  policeStation: string;
  district: string;
  state: string;
  pinCode: string;
  completeAddress: string;
  highestQualification: string;
  schoolCollege: string;
  passingYear: string;
  status: string;
}

export interface AdmissionRecord {
  id: number;
  applicationNumber: string;
  studentId: number;
  courseId: number;
  sessionName: string;
  courseFeeSnapshot: number;
  admissionFeeSnapshot: number;
  paidAmount: number;
  admissionStatus: string;
  paymentStatus: string;
  remarks?: string | null;
  submittedAt: string;
  course?: Course;
  student?: StudentRecord;
  documents?: StudentDocumentRecord[];
}

export interface StudentDocumentRecord {
  id: number;
  admissionId: number;
  studentId: number;
  docType: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  fileUrl: string;
}

export interface PaymentRecord {
  id: number;
  receiptNumber: string;
  admissionId: number;
  studentId: number;
  courseId: number;
  paymentType: string;
  amount: number;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  paymentMethod?: string | null;
  status: string;
  isTestMode: boolean;
  notes?: string | null;
  paidAt?: string | null;
  createdAt: string;
  courseName?: string;
  courseCode?: string;
  applicationNumber?: string;
}

export interface AuthUser {
  id?: number;
  email: string;
  displayName?: string | null;
  photoUrl?: string | null;
  role: string;
  permissions?: string[] | null;
}

export interface BootstrapData {
  settings: WebsiteSettings;
  banners: Banner[];
  courses: Course[];
  notices: Notice[];
  testimonials: Testimonial[];
  galleryCategories: GalleryCategory[];
  gallery: GalleryItem[];
  socialLinks: SocialLink[];
  paymentGateway: PaymentGatewayInfo;
}
