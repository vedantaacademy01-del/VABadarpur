import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  role: text('role').notNull().default('student'), // 'admin' | 'staff' | 'student'
  permissions: jsonb('permissions').$type<string[]>().default([]),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  code: text('code').notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  duration: text('duration').notNull(),
  eligibility: text('eligibility').notNull(),
  shortDescription: text('short_description').notNull(),
  overview: text('overview').notNull(),
  learningOutcomes: jsonb('learning_outcomes').$type<string[]>().default([]).notNull(),
  certificationInfo: text('certification_info').notNull(),
  feeAmount: integer('fee_amount').notNull().default(0),
  admissionFeeAmount: integer('admission_fee_amount').notNull().default(1000),
  imageUrl: text('image_url').notNull(),
  isFeatured: boolean('is_featured').notNull().default(false),
  isAvailable: boolean('is_available').notNull().default(true),
  admissionOpen: boolean('admission_open').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const courseSyllabus = pgTable('course_syllabus', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  moduleOrder: integer('module_order').notNull().default(1),
  moduleTitle: text('module_title').notNull(),
  topics: jsonb('topics').$type<string[]>().default([]).notNull(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  enrollmentNumber: text('enrollment_number').notNull().unique(),
  fullName: text('full_name').notNull(),
  fatherName: text('father_name').notNull(),
  motherName: text('mother_name').notNull(),
  dob: text('dob').notNull(),
  gender: text('gender').notNull(),
  mobile: text('mobile').notNull(),
  whatsapp: text('whatsapp').notNull(),
  email: text('email').notNull(),
  villageTown: text('village_town').notNull(),
  postOffice: text('post_office').notNull(),
  policeStation: text('police_station').notNull(),
  district: text('district').notNull(),
  state: text('state').notNull().default('Assam'),
  pinCode: text('pin_code').notNull(),
  completeAddress: text('complete_address').notNull(),
  highestQualification: text('highest_qualification').notNull(),
  schoolCollege: text('school_college').notNull(),
  passingYear: text('passing_year').notNull(),
  status: text('status').notNull().default('Active'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const admissions = pgTable('admissions', {
  id: serial('id').primaryKey(),
  applicationNumber: text('application_number').notNull().unique(),
  studentId: integer('student_id')
    .references(() => students.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'restrict' })
    .notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  sessionName: text('session_name').notNull(),
  courseFeeSnapshot: integer('course_fee_snapshot').notNull(),
  admissionFeeSnapshot: integer('admission_fee_snapshot').notNull(),
  paidAmount: integer('paid_amount').notNull().default(0),
  admissionStatus: text('admission_status').notNull().default('Payment Pending'),
  paymentStatus: text('payment_status').notNull().default('Pending'),
  remarks: text('remarks'),
  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studentDocuments = pgTable('student_documents', {
  id: serial('id').primaryKey(),
  admissionId: integer('admission_id')
    .references(() => admissions.id, { onDelete: 'cascade' })
    .notNull(),
  studentId: integer('student_id')
    .references(() => students.id, { onDelete: 'cascade' })
    .notNull(),
  docType: text('doc_type').notNull(), // 'photograph' | 'signature' | 'educational_certificate' | 'other'
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  fileUrl: text('file_url').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  receiptNumber: text('receipt_number').notNull().unique(),
  admissionId: integer('admission_id')
    .references(() => admissions.id, { onDelete: 'cascade' })
    .notNull(),
  studentId: integer('student_id')
    .references(() => students.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'restrict' })
    .notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  paymentType: text('payment_type').notNull().default('admission_fee'), // 'admission_fee' | 'course_fee' | 'installment' | 'outstanding_fee'
  amount: integer('amount').notNull(),
  currency: text('currency').notNull().default('INR'),
  razorpayOrderId: text('razorpay_order_id').notNull().unique(),
  razorpayPaymentId: text('razorpay_payment_id').unique(),
  razorpaySignature: text('razorpay_signature'),
  paymentMethod: text('payment_method').default('UPI'),
  status: text('status').notNull().default('created'), // 'created' | 'captured' | 'failed' | 'refunded'
  isTestMode: boolean('is_test_mode').notNull().default(true),
  notes: text('notes'),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notices = pgTable('notices', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  pdfUrl: text('pdf_url'),
  pdfName: text('pdf_name'),
  publishDate: text('publish_date').notNull(),
  expiryDate: text('expiry_date'),
  isPinned: boolean('is_pinned').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const galleryCategories = pgTable('gallery_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  displayOrder: integer('display_order').notNull().default(0),
});

export const gallery = pgTable('gallery', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .references(() => galleryCategories.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  caption: text('caption').notNull(),
  imageUrl: text('image_url').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
  isFeatured: boolean('is_featured').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  studentName: text('student_name').notNull(),
  courseName: text('course_name').notNull(),
  batchYear: text('batch_year').notNull(),
  currentRole: text('current_role').notNull(),
  quote: text('quote').notNull(),
  photoUrl: text('photo_url'),
  isActive: boolean('is_active').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const banners = pgTable('banners', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  badgeText: text('badge_text').notNull(),
  imageUrl: text('image_url').notNull(),
  primaryCtaText: text('primary_cta_text').notNull().default('Apply Now'),
  primaryCtaLink: text('primary_cta_link').notNull().default('/admission'),
  secondaryCtaText: text('secondary_cta_text').notNull().default('Explore Courses'),
  secondaryCtaLink: text('secondary_cta_link').notNull().default('/courses'),
  displayOrder: integer('display_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const socialLinks = pgTable('social_links', {
  id: serial('id').primaryKey(),
  platform: text('platform').notNull().unique(),
  label: text('label').notNull(),
  url: text('url').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
});

export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  instituteName: text('institute_name').notNull(),
  tagline: text('tagline').notNull(),
  aboutHeading: text('about_heading').notNull(),
  aboutHistory: text('about_history').notNull(),
  promoMessage: text('promo_message').notNull(),
  address: text('address').notNull(),
  phone1: text('phone1').notNull(),
  phone2: text('phone2').notNull(),
  phone3: text('phone3').notNull(),
  email: text('email').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  websiteUrl: text('website_url').notNull(),
  logoUrl: text('logo_url').notNull(),
  rgcsmLogoUrl: text('rgcsm_logo_url').notNull(),
  seoTitle: text('seo_title').notNull(),
  seoDescription: text('seo_description').notNull(),
  footerText: text('footer_text').notNull(),
  googleAnalyticsId: text('google_analytics_id').default(''),
  googleSearchConsoleCode: text('google_search_console_code').default(''),
  razorpayKeyId: text('razorpay_key_id').default(''),
  razorpayMode: text('razorpay_mode').notNull().default('test'),
  adminBootstrapHash: text('admin_bootstrap_hash').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const coursesRelations = relations(courses, ({ many }) => ({
  syllabus: many(courseSyllabus),
  admissions: many(admissions),
}));

export const courseSyllabusRelations = relations(courseSyllabus, ({ one }) => ({
  course: one(courses, {
    fields: [courseSyllabus.courseId],
    references: [courses.id],
  }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  user: one(users, {
    fields: [students.userId],
    references: [users.id],
  }),
  admissions: many(admissions),
  documents: many(studentDocuments),
  payments: many(payments),
}));

export const admissionsRelations = relations(admissions, ({ one, many }) => ({
  student: one(students, {
    fields: [admissions.studentId],
    references: [students.id],
  }),
  course: one(courses, {
    fields: [admissions.courseId],
    references: [courses.id],
  }),
  documents: many(studentDocuments),
  payments: many(payments),
}));

export const studentDocumentsRelations = relations(studentDocuments, ({ one }) => ({
  admission: one(admissions, {
    fields: [studentDocuments.admissionId],
    references: [admissions.id],
  }),
  student: one(students, {
    fields: [studentDocuments.studentId],
    references: [students.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  admission: one(admissions, {
    fields: [payments.admissionId],
    references: [admissions.id],
  }),
  student: one(students, {
    fields: [payments.studentId],
    references: [students.id],
  }),
  course: one(courses, {
    fields: [payments.courseId],
    references: [courses.id],
  }),
}));

export const galleryCategoriesRelations = relations(galleryCategories, ({ many }) => ({
  items: many(gallery),
}));

export const galleryRelations = relations(gallery, ({ one }) => ({
  category: one(galleryCategories, {
    fields: [gallery.categoryId],
    references: [galleryCategories.id],
  }),
}));
