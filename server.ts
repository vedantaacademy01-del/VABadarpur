import 'dotenv/config';
import crypto from 'crypto';
import express, { Request, Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import os from 'os';
import path from 'path';
import Razorpay from 'razorpay';
import { asc, desc, eq, ilike, or, and, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  admissions,
  banners,
  contactMessages,
  courseSyllabus,
  courses,
  gallery,
  galleryCategories,
  notices,
  payments,
  socialLinks,
  studentDocuments,
  students,
  testimonials,
  users,
  websiteSettings,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  AuthRequest,
  optionalAuth,
  requireAdmin,
  requireAuth,
  signAdminSessionToken,
} from './src/middleware/auth.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);

const UPLOAD_ROOT = isVercel
  ? path.resolve(os.tmpdir(), 'vedanta-uploads')
  : path.resolve(process.cwd(), 'uploads');
const DOCS_DIR = path.resolve(UPLOAD_ROOT, 'documents');
const MEDIA_DIR = path.resolve(UPLOAD_ROOT, 'media');

function ensureUploadDirs() {
  try {
    fs.mkdirSync(DOCS_DIR, { recursive: true });
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  } catch (err) {
    console.warn('Upload directory setup skipped:', err);
  }
}
ensureUploadDirs();

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_DOC_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function makeSafeFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '');
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext)
    ? ext
    : '.bin';
  return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`;
}

const docUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureUploadDirs();
      cb(null, DOCS_DIR);
    },
    filename: (_req, file, cb) => cb(null, makeSafeFilename(file.originalname)),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOC_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP, or PDF files up to 5MB are allowed.'));
    }
    cb(null, true);
  },
});

const mediaUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureUploadDirs();
      cb(null, MEDIA_DIR);
    },
    filename: (_req, file, cb) => cb(null, makeSafeFilename(file.originalname)),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOC_MIME.has(file.mimetype) && !ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP, or PDF files up to 8MB are allowed.'));
    }
    cb(null, true);
  },
});

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const hashBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

function getRazorpayCredentials(dbSettings?: { razorpayKeyId?: string | null; razorpayMode?: string | null }) {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || dbSettings?.razorpayKeyId?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const hasLiveOrTestKeys = Boolean(keyId && keySecret);
  const mode = process.env.RAZORPAY_KEY_ID
    ? keyId.startsWith('rzp_live_')
      ? 'live'
      : 'test'
    : dbSettings?.razorpayMode || 'test';
  return { keyId, keySecret, hasLiveOrTestKeys, mode };
}

const TEST_SIGNING_SECRET =
  process.env.RAZORPAY_KEY_SECRET ||
  process.env.SESSION_SECRET ||
  crypto.randomBytes(32).toString('hex');

function computeSandboxSignature(orderId: string, paymentId: string): string {
  return crypto
    .createHmac('sha256', TEST_SIGNING_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function sanitizeSettings(row: typeof websiteSettings.$inferSelect | undefined) {
  if (!row) return null;
  const { adminBootstrapHash: _omit, ...safe } = row;
  return safe;
}

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function createApp() {
  const app = express();
  app.set('trust proxy', true);

  // Raw body route for Razorpay webhook verification BEFORE json middleware
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    async (req: Request, res: Response) => {
      try {
        await ensureSeeded();
        const signature = req.headers['x-razorpay-signature'];
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
        if (!webhookSecret || typeof signature !== 'string') {
          return res.status(400).json({ error: 'Webhook verification unavailable' });
        }
        const rawBody = req.body as Buffer;
        const expected = crypto
          .createHmac('sha256', webhookSecret)
          .update(rawBody)
          .digest('hex');

        const sigBuf = Buffer.from(signature);
        const expBuf = Buffer.from(expected);
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
          return res.status(400).json({ error: 'Invalid webhook signature' });
        }

        const event = JSON.parse(rawBody.toString('utf8'));
        const entity = event?.payload?.payment?.entity;
        if (!entity?.order_id) {
          return res.json({ received: true });
        }

        const [paymentRow] = await db
          .select()
          .from(payments)
          .where(eq(payments.razorpayOrderId, entity.order_id))
          .limit(1);

        if (!paymentRow) {
          return res.json({ received: true });
        }

        if (event.event === 'payment.captured' && paymentRow.status !== 'captured') {
          await db.transaction(async (tx) => {
            await tx
              .update(payments)
              .set({
                razorpayPaymentId: entity.id,
                paymentMethod: String(entity.method || 'online').toUpperCase(),
                status: 'captured',
                paidAt: new Date(),
              })
              .where(eq(payments.id, paymentRow.id));

            const [adm] = await tx
              .select()
              .from(admissions)
              .where(eq(admissions.id, paymentRow.admissionId))
              .limit(1);

            if (adm) {
              const newPaid = adm.paidAmount + paymentRow.amount;
              const newPaymentStatus =
                newPaid >= adm.courseFeeSnapshot ? 'Paid' : 'Partial';
              const newAdmStatus =
                adm.admissionStatus === 'Payment Pending'
                  ? 'Submitted'
                  : adm.admissionStatus;

              await tx
                .update(admissions)
                .set({
                  paidAmount: newPaid,
                  paymentStatus: newPaymentStatus,
                  admissionStatus: newAdmStatus,
                  updatedAt: new Date(),
                })
                .where(eq(admissions.id, adm.id));
            }
          });
        } else if (event.event === 'payment.failed' && paymentRow.status === 'created') {
          await db
            .update(payments)
            .set({ status: 'failed' })
            .where(eq(payments.id, paymentRow.id));
        }

        return res.json({ received: true });
      } catch (error) {
        console.error('Webhook error:', error);
        return res.status(500).json({ error: 'Webhook processing failed' });
      }
    }
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // =========================================================================
  // SEO Routes (robots.txt & sitemap.xml)
  // =========================================================================
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = process.env.APP_URL || 'https://vedantaacademybadarpur.in';
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (_req, res) => {
    try {
      await ensureSeeded();
      const baseUrl = (process.env.APP_URL || 'https://vedantaacademybadarpur.in').replace(/\/$/, '');
      const activeCourses = await db
        .select({ slug: courses.slug })
        .from(courses)
        .where(eq(courses.isAvailable, true));

      const staticUrls = ['/', '/about', '/courses', '/admission', '/gallery', '/notices', '/student', '/contact'];
      const allUrls = [
        ...staticUrls.map((u) => `${baseUrl}${u}`),
        ...activeCourses.map((c) => `${baseUrl}/courses/${c.slug}`),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
        .map((loc) => `  <url><loc>${loc}</loc><changefreq>weekly</changefreq></url>`)
        .join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch {
      res.status(500).send('');
    }
  });

  // =========================================================================
  // Safe Uploaded File Serving
  // =========================================================================
  app.get('/api/files/media/:filename', (req, res) => {
    const requested = path.basename(req.params.filename);
    const resolved = path.resolve(MEDIA_DIR, requested);
    if (!resolved.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File not found' });
    }
    return res.sendFile(resolved);
  });

  app.get('/api/files/documents/:filename', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const requested = path.basename(req.params.filename);
      const resolved = path.resolve(DOCS_DIR, requested);
      if (!resolved.startsWith(DOCS_DIR + path.sep) || !fs.existsSync(resolved)) {
        return res.status(404).json({ error: 'Document not found' });
      }

      const isAdmin =
        req.adminSession?.role === 'admin' ||
        req.adminSession?.role === 'staff' ||
        req.dbUser?.role === 'admin' ||
        req.dbUser?.role === 'staff';

      if (isAdmin) {
        return res.sendFile(resolved);
      }

      // Check ownership if signed-in student
      if (req.dbUser) {
        const [docRow] = await db
          .select({
            id: studentDocuments.id,
            admissionUserId: admissions.userId,
            studentUserId: students.userId,
            studentEmail: students.email,
          })
          .from(studentDocuments)
          .innerJoin(admissions, eq(studentDocuments.admissionId, admissions.id))
          .innerJoin(students, eq(studentDocuments.studentId, students.id))
          .where(eq(studentDocuments.fileUrl, `/api/files/documents/${requested}`))
          .limit(1);

        if (
          docRow &&
          (docRow.admissionUserId === req.dbUser.id ||
            docRow.studentUserId === req.dbUser.id ||
            docRow.studentEmail.toLowerCase() === req.dbUser.email.toLowerCase())
        ) {
          return res.sendFile(resolved);
        }
      }

      // Or allow verification via ?app=...&dob=... for applicant's own acknowledgment download
      const appNo = typeof req.query.app === 'string' ? req.query.app.trim() : '';
      const dob = typeof req.query.dob === 'string' ? req.query.dob.trim() : '';
      if (appNo && dob) {
        const [match] = await db
          .select({ id: studentDocuments.id })
          .from(studentDocuments)
          .innerJoin(admissions, eq(studentDocuments.admissionId, admissions.id))
          .innerJoin(students, eq(studentDocuments.studentId, students.id))
          .where(
            and(
              eq(studentDocuments.fileUrl, `/api/files/documents/${requested}`),
              eq(admissions.applicationNumber, appNo),
              eq(students.dob, dob)
            )
          )
          .limit(1);
        if (match) {
          return res.sendFile(resolved);
        }
      }

      return res.status(403).json({ error: 'Access denied' });
    } catch (error) {
      console.error('Document fetch error:', error);
      return res.status(500).json({ error: 'Unable to retrieve document' });
    }
  });

  // =========================================================================
  // Public Bootstrap & Catalog APIs
  // =========================================================================
  app.get('/api/bootstrap', async (_req, res) => {
    try {
      await ensureSeeded();
      const [settingsRow] = await db
        .select()
        .from(websiteSettings)
        .where(eq(websiteSettings.key, 'default'))
        .limit(1);

      const [
        bannerRows,
        courseRows,
        syllabusRows,
        noticeRows,
        testRows,
        catRows,
        galleryRows,
        socialRows,
      ] = await Promise.all([
        db
          .select()
          .from(banners)
          .where(eq(banners.isActive, true))
          .orderBy(asc(banners.displayOrder), asc(banners.id)),
        db
          .select()
          .from(courses)
          .where(eq(courses.isAvailable, true))
          .orderBy(asc(courses.displayOrder), asc(courses.id)),
        db
          .select()
          .from(courseSyllabus)
          .orderBy(asc(courseSyllabus.moduleOrder), asc(courseSyllabus.id)),
        db
          .select()
          .from(notices)
          .where(eq(notices.isActive, true))
          .orderBy(desc(notices.isPinned), desc(notices.publishDate), desc(notices.id)),
        db
          .select()
          .from(testimonials)
          .where(eq(testimonials.isActive, true))
          .orderBy(asc(testimonials.displayOrder), asc(testimonials.id)),
        db
          .select()
          .from(galleryCategories)
          .orderBy(asc(galleryCategories.displayOrder), asc(galleryCategories.id)),
        db
          .select()
          .from(gallery)
          .orderBy(asc(gallery.displayOrder), desc(gallery.id)),
        db
          .select()
          .from(socialLinks)
          .orderBy(asc(socialLinks.displayOrder), asc(socialLinks.id)),
      ]);

      const syllabusByCourse = new Map<number, typeof syllabusRows>();
      for (const s of syllabusRows) {
        const list = syllabusByCourse.get(s.courseId) || [];
        list.push(s);
        syllabusByCourse.set(s.courseId, list);
      }

      const enrichedCourses = courseRows.map((c) => ({
        ...c,
        syllabus: syllabusByCourse.get(c.id) || [],
      }));

      const rzp = getRazorpayCredentials(settingsRow);

      res.json({
        settings: sanitizeSettings(settingsRow),
        banners: bannerRows,
        courses: enrichedCourses,
        notices: noticeRows,
        testimonials: testRows,
        galleryCategories: catRows,
        gallery: galleryRows,
        socialLinks: socialRows,
        paymentGateway: {
          mode: rzp.hasLiveOrTestKeys ? rzp.mode : 'sandbox',
          keyId: rzp.hasLiveOrTestKeys ? rzp.keyId : '',
          razorpayConfigured: rzp.hasLiveOrTestKeys,
        },
      });
    } catch (error) {
      console.error('Bootstrap error:', error);
      res.status(500).json({ error: 'Failed to load institute data' });
    }
  });

  app.get('/api/courses/:slug', async (req, res) => {
    try {
      await ensureSeeded();
      const [course] = await db
        .select()
        .from(courses)
        .where(eq(courses.slug, req.params.slug))
        .limit(1);
      if (!course || !course.isAvailable) {
        return res.status(404).json({ error: 'Course not found' });
      }
      const syllabus = await db
        .select()
        .from(courseSyllabus)
        .where(eq(courseSyllabus.courseId, course.id))
        .orderBy(asc(courseSyllabus.moduleOrder));
      return res.json({ ...course, syllabus });
    } catch (error) {
      console.error('Course detail error:', error);
      return res.status(500).json({ error: 'Failed to fetch course' });
    }
  });

  // =========================================================================
  // Contact Form Submission (with honeypot spam check)
  // =========================================================================
  app.post('/api/contact', async (req, res) => {
    try {
      await ensureSeeded();
      const { name, phone, email, subject, message, website } = req.body ?? {};
      // Honeypot check
      if (website && String(website).trim().length > 0) {
        return res.json({ success: true });
      }
      if (!name || !phone || !email || !subject || !message) {
        return res.status(400).json({ error: 'All contact fields are required.' });
      }
      const [saved] = await db
        .insert(contactMessages)
        .values({
          name: String(name).trim().slice(0, 120),
          phone: String(phone).trim().slice(0, 30),
          email: String(email).trim().slice(0, 150),
          subject: String(subject).trim().slice(0, 200),
          message: String(message).trim().slice(0, 2000),
        })
        .returning();
      return res.status(201).json({ success: true, id: saved.id });
    } catch (error) {
      console.error('Contact submission error:', error);
      return res.status(500).json({ error: 'Unable to send message right now.' });
    }
  });

  // =========================================================================
  // Online Admission & Document Upload
  // =========================================================================
  app.post('/api/uploads/public', (req, res) => {
    docUpload.single('file')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'File upload failed' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No file selected' });
      }
      return res.status(201).json({
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        fileUrl: `/api/files/documents/${req.file.filename}`,
      });
    });
  });

  app.post('/api/admissions', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const body = req.body ?? {};

      // Honeypot check
      if (body.website && String(body.website).trim().length > 0) {
        return res.status(400).json({ error: 'Invalid submission' });
      }

      const requiredFields = [
        'fullName',
        'fatherName',
        'motherName',
        'dob',
        'gender',
        'mobile',
        'whatsapp',
        'email',
        'villageTown',
        'postOffice',
        'policeStation',
        'district',
        'state',
        'pinCode',
        'completeAddress',
        'highestQualification',
        'schoolCollege',
        'passingYear',
        'courseId',
        'sessionName',
      ];
      for (const f of requiredFields) {
        if (!body[f] || String(body[f]).trim() === '') {
          return res.status(400).json({ error: `Missing required field: ${f}` });
        }
      }

      const courseId = Number(body.courseId);
      if (!Number.isInteger(courseId)) {
        return res.status(400).json({ error: 'Invalid course selection' });
      }

      const [course] = await db
        .select()
        .from(courses)
        .where(eq(courses.id, courseId))
        .limit(1);

      if (!course || !course.isAvailable || !course.admissionOpen) {
        return res.status(400).json({ error: 'Admissions are currently closed for the selected course.' });
      }

      const year = new Date().getFullYear();
      const randSuffix = crypto.randomInt(10000, 99999);
      const enrollmentNumber = `VA-${year}-${randSuffix}`;
      const applicationNumber = `VA-APP-${year}-${crypto.randomInt(100000, 999999)}`;

      const created = await db.transaction(async (tx) => {
        const [studentRow] = await tx
          .insert(students)
          .values({
            userId: req.dbUser?.id ?? null,
            enrollmentNumber,
            fullName: String(body.fullName).trim(),
            fatherName: String(body.fatherName).trim(),
            motherName: String(body.motherName).trim(),
            dob: String(body.dob).trim(),
            gender: String(body.gender).trim(),
            mobile: String(body.mobile).trim(),
            whatsapp: String(body.whatsapp).trim(),
            email: String(body.email).trim().toLowerCase(),
            villageTown: String(body.villageTown).trim(),
            postOffice: String(body.postOffice).trim(),
            policeStation: String(body.policeStation).trim(),
            district: String(body.district).trim(),
            state: String(body.state).trim(),
            pinCode: String(body.pinCode).trim(),
            completeAddress: String(body.completeAddress).trim(),
            highestQualification: String(body.highestQualification).trim(),
            schoolCollege: String(body.schoolCollege).trim(),
            passingYear: String(body.passingYear).trim(),
            status: 'Applicant',
          })
          .returning();

        const [admissionRow] = await tx
          .insert(admissions)
          .values({
            applicationNumber,
            studentId: studentRow.id,
            courseId: course.id,
            userId: req.dbUser?.id ?? null,
            sessionName: String(body.sessionName).trim(),
            courseFeeSnapshot: course.feeAmount,
            admissionFeeSnapshot: course.admissionFeeAmount,
            paidAmount: 0,
            admissionStatus: 'Payment Pending',
            paymentStatus: 'Pending',
          })
          .returning();

        const uploadedDocs: Array<{
          docType: string;
          fileName: string;
          mimeType: string;
          fileSize: number;
          fileUrl: string;
        }> = Array.isArray(body.documents) ? body.documents : [];

        if (uploadedDocs.length > 0) {
          await tx.insert(studentDocuments).values(
            uploadedDocs.slice(0, 8).map((doc) => ({
              admissionId: admissionRow.id,
              studentId: studentRow.id,
              docType: String(doc.docType || 'other'),
              fileName: String(doc.fileName || 'document'),
              mimeType: String(doc.mimeType || 'application/octet-stream'),
              fileSize: Number(doc.fileSize || 0),
              fileUrl: String(doc.fileUrl || ''),
            }))
          );
        }

        return { student: studentRow, admission: admissionRow };
      });

      return res.status(201).json({
        applicationNumber: created.admission.applicationNumber,
        enrollmentNumber: created.student.enrollmentNumber,
        admission: created.admission,
        student: created.student,
        course,
      });
    } catch (error) {
      console.error('Admission submit error:', error);
      return res.status(500).json({ error: 'Unable to submit admission application.' });
    }
  });

  app.post('/api/admissions/track', async (req, res) => {
    try {
      await ensureSeeded();
      const applicationNumber = String(req.body?.applicationNumber || '').trim().toUpperCase();
      const verifier = String(req.body?.verifier || '').trim(); // DOB (YYYY-MM-DD) or 10-digit mobile

      if (!applicationNumber || !verifier) {
        return res.status(400).json({ error: 'Application number and Date of Birth or Mobile number are required.' });
      }

      const [row] = await db
        .select({
          admission: admissions,
          student: students,
          course: courses,
        })
        .from(admissions)
        .innerJoin(students, eq(admissions.studentId, students.id))
        .innerJoin(courses, eq(admissions.courseId, courses.id))
        .where(eq(admissions.applicationNumber, applicationNumber))
        .limit(1);

      if (!row) {
        return res.status(404).json({ error: 'No application found with that Application Number.' });
      }

      const dobMatch = row.student.dob === verifier;
      const mobileMatch = row.student.mobile === verifier || row.student.whatsapp === verifier;
      if (!dobMatch && !mobileMatch) {
        return res.status(403).json({ error: 'Verification failed. Check Date of Birth or Mobile Number.' });
      }

      const paymentList = await db
        .select()
        .from(payments)
        .where(eq(payments.admissionId, row.admission.id))
        .orderBy(desc(payments.createdAt));

      const docList = await db
        .select()
        .from(studentDocuments)
        .where(eq(studentDocuments.admissionId, row.admission.id));

      return res.json({
        admission: row.admission,
        student: row.student,
        course: row.course,
        payments: paymentList,
        documents: docList,
      });
    } catch (error) {
      console.error('Track admission error:', error);
      return res.status(500).json({ error: 'Failed to look up application.' });
    }
  });

  // =========================================================================
  // Razorpay Online Payment Gateway (Order Creation & Server-Side Verification)
  // =========================================================================
  app.post('/api/payments/create-order', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const applicationNumber = String(req.body?.applicationNumber || '').trim().toUpperCase();
      const paymentType = String(req.body?.paymentType || 'admission_fee');
      const requestedAmount = req.body?.customAmount ? Number(req.body.customAmount) : null;

      if (!applicationNumber) {
        return res.status(400).json({ error: 'Application number is required.' });
      }

      const [row] = await db
        .select({
          admission: admissions,
          student: students,
          course: courses,
        })
        .from(admissions)
        .innerJoin(students, eq(admissions.studentId, students.id))
        .innerJoin(courses, eq(admissions.courseId, courses.id))
        .where(eq(admissions.applicationNumber, applicationNumber))
        .limit(1);

      if (!row) {
        return res.status(404).json({ error: 'Application not found.' });
      }

      const outstanding = Math.max(0, row.admission.courseFeeSnapshot - row.admission.paidAmount);
      if (outstanding <= 0) {
        return res.status(400).json({ error: 'Total course fee is already paid.' });
      }

      let amountInRupees = row.admission.admissionFeeSnapshot;
      if (paymentType === 'course_fee' || paymentType === 'outstanding_fee') {
        amountInRupees = outstanding;
      } else if (paymentType === 'installment') {
        if (!requestedAmount || !Number.isFinite(requestedAmount) || requestedAmount < 500) {
          return res.status(400).json({ error: 'Minimum installment amount is ₹500.' });
        }
        amountInRupees = Math.min(Math.round(requestedAmount), outstanding);
      } else {
        // admission_fee
        amountInRupees = Math.min(row.admission.admissionFeeSnapshot, outstanding);
      }

      const [settingsRow] = await db
        .select()
        .from(websiteSettings)
        .where(eq(websiteSettings.key, 'default'))
        .limit(1);

      const rzpCreds = getRazorpayCredentials(settingsRow);
      const receiptNumber = `VA-RCPT-${Date.now().toString().slice(-6)}-${crypto.randomInt(100, 999)}`;

      let razorpayOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
      let isTestMode = true;
      let gatewayMode: 'razorpay' | 'sandbox' = 'sandbox';

      if (rzpCreds.hasLiveOrTestKeys) {
        const instance = new Razorpay({
          key_id: rzpCreds.keyId,
          key_secret: rzpCreds.keySecret,
        });
        const order = await instance.orders.create({
          amount: amountInRupees * 100,
          currency: 'INR',
          receipt: receiptNumber,
          notes: {
            applicationNumber: row.admission.applicationNumber,
            studentName: row.student.fullName,
            courseCode: row.course.code,
            paymentType,
          },
        });
        razorpayOrderId = order.id;
        isTestMode = rzpCreds.mode !== 'live';
        gatewayMode = 'razorpay';
      }

      const [paymentRow] = await db
        .insert(payments)
        .values({
          receiptNumber,
          admissionId: row.admission.id,
          studentId: row.student.id,
          courseId: row.course.id,
          userId: req.dbUser?.id ?? row.admission.userId ?? null,
          paymentType,
          amount: amountInRupees,
          currency: 'INR',
          razorpayOrderId,
          status: 'created',
          isTestMode,
          notes: `${row.course.code} (${paymentType.replace('_', ' ')})`,
        })
        .returning();

      return res.status(201).json({
        gatewayMode,
        keyId: gatewayMode === 'razorpay' ? rzpCreds.keyId : null,
        orderId: razorpayOrderId,
        amount: amountInRupees,
        amountPaise: amountInRupees * 100,
        currency: 'INR',
        receiptNumber,
        isTestMode,
        paymentIdDb: paymentRow.id,
        prefill: {
          name: row.student.fullName,
          email: row.student.email,
          contact: row.student.mobile,
        },
      });
    } catch (error) {
      console.error('Create order error:', error);
      return res.status(500).json({ error: 'Unable to initiate payment order.' });
    }
  });

  app.post('/api/payments/verify', async (req, res) => {
    try {
      await ensureSeeded();
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        paymentMethod,
        sandboxConfirm,
      } = req.body ?? {};

      if (!razorpay_order_id) {
        return res.status(400).json({ error: 'Missing order ID' });
      }

      const [paymentRow] = await db
        .select()
        .from(payments)
        .where(eq(payments.razorpayOrderId, String(razorpay_order_id)))
        .limit(1);

      if (!paymentRow) {
        return res.status(404).json({ error: 'Payment order not found' });
      }

      // Duplicate / idempotency protection
      if (paymentRow.status === 'captured') {
        const [adm] = await db
          .select()
          .from(admissions)
          .where(eq(admissions.id, paymentRow.admissionId))
          .limit(1);
        return res.json({
          verified: true,
          payment: paymentRow,
          admission: adm,
        });
      }

      const [settingsRow] = await db
        .select()
        .from(websiteSettings)
        .where(eq(websiteSettings.key, 'default'))
        .limit(1);

      const rzpCreds = getRazorpayCredentials(settingsRow);
      let finalPaymentId = String(razorpay_payment_id || '');
      let finalSignature = String(razorpay_signature || '');

      if (rzpCreds.hasLiveOrTestKeys && !paymentRow.razorpayOrderId.startsWith('order_test_')) {
        if (!finalPaymentId || !finalSignature) {
          return res.status(400).json({ error: 'Missing Razorpay payment signature.' });
        }
        const expectedSignature = crypto
          .createHmac('sha256', rzpCreds.keySecret)
          .update(`${paymentRow.razorpayOrderId}|${finalPaymentId}`)
          .digest('hex');

        const sigBuf = Buffer.from(finalSignature);
        const expBuf = Buffer.from(expectedSignature);
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
          await db
            .update(payments)
            .set({ status: 'failed' })
            .where(eq(payments.id, paymentRow.id));
          return res.status(400).json({ error: 'Payment signature verification failed.' });
        }
      } else {
        // Test Sandbox Mode verification (server-issued test signature)
        if (!sandboxConfirm) {
          return res.status(400).json({ error: 'Sandbox payment confirmation required.' });
        }
        finalPaymentId = finalPaymentId || `pay_test_${crypto.randomBytes(7).toString('hex')}`;
        finalSignature = computeSandboxSignature(paymentRow.razorpayOrderId, finalPaymentId);
      }

      const result = await db.transaction(async (tx) => {
        const [updatedPayment] = await tx
          .update(payments)
          .set({
            razorpayPaymentId: finalPaymentId,
            razorpaySignature: finalSignature,
            paymentMethod: String(paymentMethod || 'UPI').slice(0, 40),
            status: 'captured',
            paidAt: new Date(),
          })
          .where(and(eq(payments.id, paymentRow.id), eq(payments.status, 'created')))
          .returning();

        if (!updatedPayment) {
          const [existingCaptured] = await tx
            .select()
            .from(payments)
            .where(eq(payments.id, paymentRow.id))
            .limit(1);
          const [adm] = await tx
            .select()
            .from(admissions)
            .where(eq(admissions.id, paymentRow.admissionId))
            .limit(1);
          return { payment: existingCaptured, admission: adm };
        }

        const [adm] = await tx
          .select()
          .from(admissions)
          .where(eq(admissions.id, paymentRow.admissionId))
          .limit(1);

        const newPaid = (adm?.paidAmount || 0) + updatedPayment.amount;
        const totalFee = adm?.courseFeeSnapshot || updatedPayment.amount;
        const newPaymentStatus = newPaid >= totalFee ? 'Paid' : 'Partial';
        const newAdmStatus =
          adm?.admissionStatus === 'Payment Pending'
            ? 'Submitted'
            : adm?.admissionStatus || 'Submitted';

        const [updatedAdmission] = await tx
          .update(admissions)
          .set({
            paidAmount: newPaid,
            paymentStatus: newPaymentStatus,
            admissionStatus: newAdmStatus,
            updatedAt: new Date(),
          })
          .where(eq(admissions.id, paymentRow.admissionId))
          .returning();

        return { payment: updatedPayment, admission: updatedAdmission };
      });

      return res.json({
        verified: true,
        payment: result.payment,
        admission: result.admission,
      });
    } catch (error) {
      console.error('Verify payment error:', error);
      return res.status(500).json({ error: 'Payment verification failed.' });
    }
  });

  // =========================================================================
  // Auth & Student Corner Routes
  // =========================================================================
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    if (req.adminSession) {
      return res.json({
        user: {
          email: req.adminSession.email,
          displayName: 'Academy Administrator',
          role: req.adminSession.role,
          permissions: req.adminSession.permissions,
        },
      });
    }
    return res.json({ user: req.dbUser });
  });

  app.get('/api/student/portal', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      if (!req.dbUser) {
        return res.json({ students: [], admissions: [], payments: [] });
      }

      const matchedStudents = await db
        .select()
        .from(students)
        .where(
          or(
            eq(students.userId, req.dbUser.id),
            ilike(students.email, req.dbUser.email)
          )
        )
        .orderBy(desc(students.createdAt));

      if (matchedStudents.length === 0) {
        return res.json({ students: [], admissions: [], payments: [] });
      }

      const studentIds = matchedStudents.map((s) => s.id);
      const admRows = await db
        .select({
          admission: admissions,
          course: courses,
          student: students,
        })
        .from(admissions)
        .innerJoin(courses, eq(admissions.courseId, courses.id))
        .innerJoin(students, eq(admissions.studentId, students.id))
        .where(sql`${admissions.studentId} = ANY(${studentIds})`)
        .orderBy(desc(admissions.submittedAt));

      const payRows = await db
        .select({
          payment: payments,
          courseName: courses.name,
          courseCode: courses.code,
          applicationNumber: admissions.applicationNumber,
        })
        .from(payments)
        .innerJoin(courses, eq(payments.courseId, courses.id))
        .innerJoin(admissions, eq(payments.admissionId, admissions.id))
        .where(sql`${payments.studentId} = ANY(${studentIds})`)
        .orderBy(desc(payments.createdAt));

      return res.json({
        students: matchedStudents,
        admissions: admRows.map((r) => ({
          ...r.admission,
          course: r.course,
          student: r.student,
        })),
        payments: payRows.map((r) => ({
          ...r.payment,
          courseName: r.courseName,
          courseCode: r.courseCode,
          applicationNumber: r.applicationNumber,
        })),
      });
    } catch (error) {
      console.error('Student portal error:', error);
      return res.status(500).json({ error: 'Unable to load student portal data.' });
    }
  });

  // =========================================================================
  // Admin Passcode Setup / Verification (for Owner convenience + Google Sign-In)
  // =========================================================================
  app.get('/api/admin/auth-status', async (_req, res) => {
    try {
      await ensureSeeded();
      const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE?.trim());
      const [settingsRow] = await db
        .select({ adminBootstrapHash: websiteSettings.adminBootstrapHash })
        .from(websiteSettings)
        .where(eq(websiteSettings.key, 'default'))
        .limit(1);

      const claimed = Boolean(settingsRow?.adminBootstrapHash?.trim());
      res.json({
        envPasscodeConfigured: envPasscodeSet,
        passcodeClaimed: claimed,
        requiresFirstRunSetup: !envPasscodeSet && !claimed,
      });
    } catch (error) {
      console.error('Admin auth status error:', error);
      res.status(500).json({ error: 'Failed to inspect admin auth status' });
    }
  });

  app.post('/api/admin/claim-passcode', async (req, res) => {
    try {
      await ensureSeeded();
      if (process.env.ADMIN_PASSCODE?.trim()) {
        return res.status(403).json({ error: 'Admin passcode is managed via server Secrets.' });
      }
      const passcode = String(req.body?.passcode || '').trim();
      if (passcode.length < 6) {
        return res.status(400).json({ error: 'Choose an admin passcode of at least 6 characters.' });
      }

      const [settingsRow] = await db
        .select()
        .from(websiteSettings)
        .where(eq(websiteSettings.key, 'default'))
        .limit(1);

      if (settingsRow?.adminBootstrapHash?.trim()) {
        return res.status(409).json({ error: 'Admin passcode has already been claimed.' });
      }

      const hashed = hashPasscode(passcode);
      await db
        .update(websiteSettings)
        .set({ adminBootstrapHash: hashed, updatedAt: new Date() })
        .where(eq(websiteSettings.key, 'default'));

      const token = signAdminSessionToken({
        email: 'vedantaacademy01@gmail.com',
        role: 'admin',
        permissions: ['all'],
      });

      return res.json({ token, role: 'admin', email: 'vedantaacademy01@gmail.com' });
    } catch (error) {
      console.error('Claim passcode error:', error);
      return res.status(500).json({ error: 'Failed to save admin passcode' });
    }
  });

  app.post('/api/admin/passcode-login', async (req, res) => {
    try {
      await ensureSeeded();
      const passcode = String(req.body?.passcode || '').trim();
      if (!passcode) {
        return res.status(400).json({ error: 'Passcode is required' });
      }

      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      let valid = false;

      if (envPasscode) {
        const a = Buffer.from(passcode);
        const b = Buffer.from(envPasscode);
        valid = a.length === b.length && crypto.timingSafeEqual(a, b);
      } else {
        const [settingsRow] = await db
          .select({ adminBootstrapHash: websiteSettings.adminBootstrapHash })
          .from(websiteSettings)
          .where(eq(websiteSettings.key, 'default'))
          .limit(1);
        if (settingsRow?.adminBootstrapHash) {
          valid = verifyPasscodeHash(passcode, settingsRow.adminBootstrapHash);
        }
      }

      if (!valid) {
        return res.status(401).json({ error: 'Invalid admin passcode' });
      }

      const token = signAdminSessionToken({
        email: 'vedantaacademy01@gmail.com',
        role: 'admin',
        permissions: ['all'],
      });

      return res.json({ token, role: 'admin', email: 'vedantaacademy01@gmail.com' });
    } catch (error) {
      console.error('Admin passcode login error:', error);
      return res.status(500).json({ error: 'Login failed' });
    }
  });

  // =========================================================================
  // Protected Admin CMS APIs
  // =========================================================================
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    mediaUpload.single('file')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Upload failed' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }
      return res.status(201).json({
        fileName: req.file.originalname,
        fileUrl: `/api/files/media/${req.file.filename}`,
      });
    });
  });

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    try {
      await ensureSeeded();
      const [
        allStudents,
        allAdmissions,
        allCourses,
        allPayments,
        recentAdmissions,
        recentMessages,
      ] = await Promise.all([
        db.select().from(students),
        db.select().from(admissions),
        db.select().from(courses),
        db.select().from(payments),
        db
          .select({
            admission: admissions,
            studentName: students.fullName,
            studentMobile: students.mobile,
            courseCode: courses.code,
            courseName: courses.name,
          })
          .from(admissions)
          .innerJoin(students, eq(admissions.studentId, students.id))
          .innerJoin(courses, eq(admissions.courseId, courses.id))
          .orderBy(desc(admissions.submittedAt))
          .limit(8),
        db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(10),
      ]);

      const pendingApps = allAdmissions.filter((a) =>
        ['Submitted', 'Payment Pending', 'Under Review'].includes(a.admissionStatus)
      ).length;
      const approvedApps = allAdmissions.filter((a) =>
        ['Approved', 'Enrolled'].includes(a.admissionStatus)
      ).length;
      const capturedPayments = allPayments.filter((p) => p.status === 'captured');
      const totalRevenue = capturedPayments.reduce((acc, p) => acc + p.amount, 0);
      const pendingPaymentApps = allAdmissions.filter((a) => a.paymentStatus !== 'Paid').length;

      res.json({
        stats: {
          totalStudents: allStudents.length,
          totalAdmissions: allAdmissions.length,
          pendingApplications: pendingApps,
          approvedAdmissions: approvedApps,
          totalCourses: allCourses.length,
          totalPaymentsAmount: totalRevenue,
          totalTransactions: capturedPayments.length,
          pendingPayments: pendingPaymentApps,
        },
        recentAdmissions: recentAdmissions.map((r) => ({
          ...r.admission,
          studentName: r.studentName,
          studentMobile: r.studentMobile,
          courseCode: r.courseCode,
          courseName: r.courseName,
        })),
        recentMessages,
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'Failed to load dashboard overview' });
    }
  });

  // Banners CRUD
  app.get('/api/admin/banners', requireAdmin, async (_req, res) => {
    const rows = await db.select().from(banners).orderBy(asc(banners.displayOrder), asc(banners.id));
    res.json(rows);
  });

  app.post('/api/admin/banners', requireAdmin, async (req, res) => {
    const b = req.body ?? {};
    if (!b.title || !b.subtitle || !b.imageUrl) {
      return res.status(400).json({ error: 'Title, subtitle, and image URL are required' });
    }
    const [row] = await db
      .insert(banners)
      .values({
        title: String(b.title),
        subtitle: String(b.subtitle),
        badgeText: String(b.badgeText || 'Vedanta Academy Badarpur'),
        imageUrl: String(b.imageUrl),
        primaryCtaText: String(b.primaryCtaText || 'Apply Online'),
        primaryCtaLink: String(b.primaryCtaLink || '/admission'),
        secondaryCtaText: String(b.secondaryCtaText || 'Explore Courses'),
        secondaryCtaLink: String(b.secondaryCtaLink || '/courses'),
        displayOrder: Number(b.displayOrder || 0),
        isActive: b.isActive !== false,
      })
      .returning();
    res.status(201).json(row);
  });

  app.put('/api/admin/banners/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body ?? {};
    const [row] = await db
      .update(banners)
      .set({
        title: String(b.title),
        subtitle: String(b.subtitle),
        badgeText: String(b.badgeText || ''),
        imageUrl: String(b.imageUrl),
        primaryCtaText: String(b.primaryCtaText || 'Apply Online'),
        primaryCtaLink: String(b.primaryCtaLink || '/admission'),
        secondaryCtaText: String(b.secondaryCtaText || 'Explore Courses'),
        secondaryCtaLink: String(b.secondaryCtaLink || '/courses'),
        displayOrder: Number(b.displayOrder || 0),
        isActive: Boolean(b.isActive),
      })
      .where(eq(banners.id, id))
      .returning();
    res.json(row);
  });

  app.delete('/api/admin/banners/:id', requireAdmin, async (req, res) => {
    await db.delete(banners).where(eq(banners.id, Number(req.params.id)));
    res.json({ deleted: true });
  });

  // Courses CRUD
  app.get('/api/admin/courses', requireAdmin, async (_req, res) => {
    const [courseRows, syllabusRows] = await Promise.all([
      db.select().from(courses).orderBy(asc(courses.displayOrder), asc(courses.id)),
      db.select().from(courseSyllabus).orderBy(asc(courseSyllabus.moduleOrder)),
    ]);
    const map = new Map<number, typeof syllabusRows>();
    for (const s of syllabusRows) {
      const list = map.get(s.courseId) || [];
      list.push(s);
      map.set(s.courseId, list);
    }
    res.json(courseRows.map((c) => ({ ...c, syllabus: map.get(c.id) || [] })));
  });

  app.post('/api/admin/courses', requireAdmin, async (req, res) => {
    try {
      const c = req.body ?? {};
      if (!c.name || !c.code || !c.category || !c.duration) {
        return res.status(400).json({ error: 'Course code, name, category, and duration are required.' });
      }
      const slug =
        String(c.slug || `${c.code}-${c.name}`)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') +
        '-' +
        crypto.randomInt(100, 999);

      const created = await db.transaction(async (tx) => {
        const [courseRow] = await tx
          .insert(courses)
          .values({
            code: String(c.code).trim(),
            slug,
            name: String(c.name).trim(),
            category: String(c.category).trim(),
            duration: String(c.duration).trim(),
            eligibility: String(c.eligibility || '10th Pass').trim(),
            shortDescription: String(c.shortDescription || c.name).trim(),
            overview: String(c.overview || c.shortDescription || c.name).trim(),
            learningOutcomes: Array.isArray(c.learningOutcomes) ? c.learningOutcomes : [],
            certificationInfo: String(c.certificationInfo || 'RGCSM Authorised Certification').trim(),
            feeAmount: Math.max(0, Number(c.feeAmount || 0)),
            admissionFeeAmount: Math.max(0, Number(c.admissionFeeAmount || 1000)),
            imageUrl: String(c.imageUrl || '/assets/aistudio/01076474-a5f4-46f9-a74c-c9c49ba38cd6_3639f711.jfif'),
            isFeatured: Boolean(c.isFeatured),
            isAvailable: c.isAvailable !== false,
            admissionOpen: c.admissionOpen !== false,
            displayOrder: Number(c.displayOrder || 0),
          })
          .returning();

        if (Array.isArray(c.syllabus) && c.syllabus.length > 0) {
          await tx.insert(courseSyllabus).values(
            c.syllabus.map((mod: any, idx: number) => ({
              courseId: courseRow.id,
              moduleOrder: idx + 1,
              moduleTitle: String(mod.moduleTitle || `Module ${idx + 1}`),
              topics: Array.isArray(mod.topics) ? mod.topics : [],
            }))
          );
        }
        return courseRow;
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('Create course error:', error);
      res.status(500).json({ error: 'Failed to create course' });
    }
  });

  app.put('/api/admin/courses/:id', requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const c = req.body ?? {};
      const updated = await db.transaction(async (tx) => {
        const [courseRow] = await tx
          .update(courses)
          .set({
            code: String(c.code).trim(),
            name: String(c.name).trim(),
            category: String(c.category).trim(),
            duration: String(c.duration).trim(),
            eligibility: String(c.eligibility).trim(),
            shortDescription: String(c.shortDescription).trim(),
            overview: String(c.overview).trim(),
            learningOutcomes: Array.isArray(c.learningOutcomes) ? c.learningOutcomes : [],
            certificationInfo: String(c.certificationInfo).trim(),
            feeAmount: Math.max(0, Number(c.feeAmount || 0)),
            admissionFeeAmount: Math.max(0, Number(c.admissionFeeAmount || 0)),
            imageUrl: String(c.imageUrl),
            isFeatured: Boolean(c.isFeatured),
            isAvailable: Boolean(c.isAvailable),
            admissionOpen: Boolean(c.admissionOpen),
            displayOrder: Number(c.displayOrder || 0),
            updatedAt: new Date(),
          })
          .where(eq(courses.id, id))
          .returning();

        if (Array.isArray(c.syllabus)) {
          await tx.delete(courseSyllabus).where(eq(courseSyllabus.courseId, id));
          if (c.syllabus.length > 0) {
            await tx.insert(courseSyllabus).values(
              c.syllabus.map((mod: any, idx: number) => ({
                courseId: id,
                moduleOrder: idx + 1,
                moduleTitle: String(mod.moduleTitle || `Module ${idx + 1}`),
                topics: Array.isArray(mod.topics) ? mod.topics : [],
              }))
            );
          }
        }
        return courseRow;
      });
      res.json(updated);
    } catch (error) {
      console.error('Update course error:', error);
      res.status(500).json({ error: 'Failed to update course' });
    }
  });

  app.delete('/api/admin/courses/:id', requireAdmin, async (req, res) => {
    try {
      await db.delete(courses).where(eq(courses.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(400).json({ error: 'Cannot delete a course that has linked admissions. Mark it unavailable instead.' });
    }
  });

  // Gallery CRUD
  app.get('/api/admin/gallery', requireAdmin, async (_req, res) => {
    const [cats, items] = await Promise.all([
      db.select().from(galleryCategories).orderBy(asc(galleryCategories.displayOrder)),
      db.select().from(gallery).orderBy(asc(gallery.displayOrder), desc(gallery.id)),
    ]);
    res.json({ categories: cats, items });
  });

  app.post('/api/admin/gallery-categories', requireAdmin, async (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Category name is required' });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const [row] = await db
      .insert(galleryCategories)
      .values({ name, slug, displayOrder: Number(req.body?.displayOrder || 0) })
      .returning();
    res.status(201).json(row);
  });

  app.post('/api/admin/gallery', requireAdmin, async (req, res) => {
    const g = req.body ?? {};
    if (!g.categoryId || !g.title || !g.imageUrl) {
      return res.status(400).json({ error: 'Category, title, and image are required' });
    }
    const [row] = await db
      .insert(gallery)
      .values({
        categoryId: Number(g.categoryId),
        title: String(g.title).trim(),
        caption: String(g.caption || g.title).trim(),
        imageUrl: String(g.imageUrl),
        displayOrder: Number(g.displayOrder || 0),
        isFeatured: Boolean(g.isFeatured),
      })
      .returning();
    res.status(201).json(row);
  });

  app.put('/api/admin/gallery/:id', requireAdmin, async (req, res) => {
    const g = req.body ?? {};
    const [row] = await db
      .update(gallery)
      .set({
        categoryId: Number(g.categoryId),
        title: String(g.title).trim(),
        caption: String(g.caption || '').trim(),
        imageUrl: String(g.imageUrl),
        displayOrder: Number(g.displayOrder || 0),
        isFeatured: Boolean(g.isFeatured),
      })
      .where(eq(gallery.id, Number(req.params.id)))
      .returning();
    res.json(row);
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, async (req, res) => {
    await db.delete(gallery).where(eq(gallery.id, Number(req.params.id)));
    res.json({ deleted: true });
  });

  // Notices CRUD
  app.get('/api/admin/notices', requireAdmin, async (_req, res) => {
    const rows = await db
      .select()
      .from(notices)
      .orderBy(desc(notices.isPinned), desc(notices.publishDate), desc(notices.id));
    res.json(rows);
  });

  app.post('/api/admin/notices', requireAdmin, async (req, res) => {
    const n = req.body ?? {};
    if (!n.title || !n.category || !n.summary) {
      return res.status(400).json({ error: 'Title, category, and summary are required' });
    }
    const [row] = await db
      .insert(notices)
      .values({
        title: String(n.title).trim(),
        category: String(n.category).trim(),
        summary: String(n.summary).trim(),
        content: String(n.content || n.summary).trim(),
        pdfUrl: n.pdfUrl ? String(n.pdfUrl) : null,
        pdfName: n.pdfName ? String(n.pdfName) : null,
        publishDate: String(n.publishDate || new Date().toISOString().slice(0, 10)),
        expiryDate: n.expiryDate ? String(n.expiryDate) : null,
        isPinned: Boolean(n.isPinned),
        isActive: n.isActive !== false,
      })
      .returning();
    res.status(201).json(row);
  });

  app.put('/api/admin/notices/:id', requireAdmin, async (req, res) => {
    const n = req.body ?? {};
    const [row] = await db
      .update(notices)
      .set({
        title: String(n.title).trim(),
        category: String(n.category).trim(),
        summary: String(n.summary).trim(),
        content: String(n.content || '').trim(),
        pdfUrl: n.pdfUrl ? String(n.pdfUrl) : null,
        pdfName: n.pdfName ? String(n.pdfName) : null,
        publishDate: String(n.publishDate),
        expiryDate: n.expiryDate ? String(n.expiryDate) : null,
        isPinned: Boolean(n.isPinned),
        isActive: Boolean(n.isActive),
      })
      .where(eq(notices.id, Number(req.params.id)))
      .returning();
    res.json(row);
  });

  app.delete('/api/admin/notices/:id', requireAdmin, async (req, res) => {
    await db.delete(notices).where(eq(notices.id, Number(req.params.id)));
    res.json({ deleted: true });
  });

  // Admissions Management & CSV Export
  app.get('/api/admin/admissions', requireAdmin, async (_req, res) => {
    const rows = await db
      .select({
        admission: admissions,
        student: students,
        course: courses,
      })
      .from(admissions)
      .innerJoin(students, eq(admissions.studentId, students.id))
      .innerJoin(courses, eq(admissions.courseId, courses.id))
      .orderBy(desc(admissions.submittedAt));

    const docs = await db.select().from(studentDocuments);
    const docsByAdm = new Map<number, typeof docs>();
    for (const d of docs) {
      const list = docsByAdm.get(d.admissionId) || [];
      list.push(d);
      docsByAdm.set(d.admissionId, list);
    }

    res.json(
      rows.map((r) => ({
        ...r.admission,
        student: r.student,
        course: r.course,
        documents: docsByAdm.get(r.admission.id) || [],
      }))
    );
  });

  app.patch('/api/admin/admissions/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const { admissionStatus, remarks } = req.body ?? {};
    const [updated] = await db
      .update(admissions)
      .set({
        admissionStatus: admissionStatus ? String(admissionStatus) : undefined,
        remarks: remarks !== undefined ? String(remarks) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(admissions.id, id))
      .returning();

    if (updated && admissionStatus === 'Enrolled') {
      await db
        .update(students)
        .set({ status: 'Enrolled', updatedAt: new Date() })
        .where(eq(students.id, updated.studentId));
    }
    res.json(updated);
  });

  app.get('/api/admin/admissions/export', requireAdmin, async (_req, res) => {
    const rows = await db
      .select({
        admission: admissions,
        student: students,
        course: courses,
      })
      .from(admissions)
      .innerJoin(students, eq(admissions.studentId, students.id))
      .innerJoin(courses, eq(admissions.courseId, courses.id))
      .orderBy(desc(admissions.submittedAt));

    const headers = [
      'Application Number',
      'Enrollment Number',
      'Student Name',
      'Father Name',
      'Mobile',
      'Email',
      'Course Code',
      'Course Name',
      'Session',
      'Course Fee',
      'Paid Amount',
      'Payment Status',
      'Admission Status',
      'Submitted At',
    ];
    const lines = [
      headers.map(csvCell).join(','),
      ...rows.map((r) =>
        [
          r.admission.applicationNumber,
          r.student.enrollmentNumber,
          r.student.fullName,
          r.student.fatherName,
          r.student.mobile,
          r.student.email,
          r.course.code,
          r.course.name,
          r.admission.sessionName,
          r.admission.courseFeeSnapshot,
          r.admission.paidAmount,
          r.admission.paymentStatus,
          r.admission.admissionStatus,
          r.admission.submittedAt?.toISOString(),
        ]
          .map(csvCell)
          .join(',')
      ),
    ];

    res
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="vedanta-admissions.csv"')
      .send(lines.join('\n'));
  });

  // Students Management
  app.get('/api/admin/students', requireAdmin, async (_req, res) => {
    const [studentRows, admRows, payRows] = await Promise.all([
      db.select().from(students).orderBy(desc(students.createdAt)),
      db
        .select({
          admission: admissions,
          courseName: courses.name,
          courseCode: courses.code,
        })
        .from(admissions)
        .innerJoin(courses, eq(admissions.courseId, courses.id)),
      db.select().from(payments).orderBy(desc(payments.createdAt)),
    ]);

    res.json(
      studentRows.map((s) => ({
        ...s,
        admissions: admRows
          .filter((a) => a.admission.studentId === s.id)
          .map((a) => ({ ...a.admission, courseName: a.courseName, courseCode: a.courseCode })),
        payments: payRows.filter((p) => p.studentId === s.id),
      }))
    );
  });

  app.post('/api/admin/students', requireAdmin, async (req, res) => {
    try {
      const b = req.body ?? {};
      if (!b.fullName || !b.mobile || !b.courseId) {
        return res.status(400).json({ error: 'Student name, mobile, and course are required' });
      }
      const [course] = await db
        .select()
        .from(courses)
        .where(eq(courses.id, Number(b.courseId)))
        .limit(1);
      if (!course) return res.status(400).json({ error: 'Course not found' });

      const year = new Date().getFullYear();
      const enrollmentNumber = `VA-${year}-${crypto.randomInt(10000, 99999)}`;
      const applicationNumber = `VA-APP-${year}-${crypto.randomInt(100000, 999999)}`;

      const created = await db.transaction(async (tx) => {
        const [stu] = await tx
          .insert(students)
          .values({
            enrollmentNumber,
            fullName: String(b.fullName).trim(),
            fatherName: String(b.fatherName || '-').trim(),
            motherName: String(b.motherName || '-').trim(),
            dob: String(b.dob || '2005-01-01').trim(),
            gender: String(b.gender || 'Other').trim(),
            mobile: String(b.mobile).trim(),
            whatsapp: String(b.whatsapp || b.mobile).trim(),
            email: String(b.email || 'student@vedantaacademybadarpur.in').trim().toLowerCase(),
            villageTown: String(b.villageTown || 'Badarpur').trim(),
            postOffice: String(b.postOffice || 'Badarpur').trim(),
            policeStation: String(b.policeStation || 'Badarpur').trim(),
            district: String(b.district || 'Karimganj').trim(),
            state: String(b.state || 'Assam').trim(),
            pinCode: String(b.pinCode || '788806').trim(),
            completeAddress: String(b.completeAddress || 'Badarpur, Assam').trim(),
            highestQualification: String(b.highestQualification || '12th Pass').trim(),
            schoolCollege: String(b.schoolCollege || '-').trim(),
            passingYear: String(b.passingYear || String(year)).trim(),
            status: 'Enrolled',
          })
          .returning();

        const paid = Number(b.paidAmount || 0);
        const [adm] = await tx
          .insert(admissions)
          .values({
            applicationNumber,
            studentId: stu.id,
            courseId: course.id,
            sessionName: String(b.sessionName || '2026–27'),
            courseFeeSnapshot: course.feeAmount,
            admissionFeeSnapshot: course.admissionFeeAmount,
            paidAmount: paid,
            admissionStatus: 'Enrolled',
            paymentStatus: paid >= course.feeAmount ? 'Paid' : paid > 0 ? 'Partial' : 'Pending',
          })
          .returning();
        return { student: stu, admission: adm };
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('Create student error:', error);
      res.status(500).json({ error: 'Failed to add student' });
    }
  });

  app.put('/api/admin/students/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body ?? {};
    const [updated] = await db
      .update(students)
      .set({
        fullName: b.fullName ? String(b.fullName).trim() : undefined,
        fatherName: b.fatherName ? String(b.fatherName).trim() : undefined,
        mobile: b.mobile ? String(b.mobile).trim() : undefined,
        whatsapp: b.whatsapp ? String(b.whatsapp).trim() : undefined,
        email: b.email ? String(b.email).trim().toLowerCase() : undefined,
        completeAddress: b.completeAddress ? String(b.completeAddress).trim() : undefined,
        status: b.status ? String(b.status).trim() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(students.id, id))
      .returning();
    res.json(updated);
  });

  // Payments Management
  app.get('/api/admin/payments', requireAdmin, async (_req, res) => {
    const rows = await db
      .select({
        payment: payments,
        studentName: students.fullName,
        studentMobile: students.mobile,
        enrollmentNumber: students.enrollmentNumber,
        applicationNumber: admissions.applicationNumber,
        courseCode: courses.code,
        courseName: courses.name,
      })
      .from(payments)
      .innerJoin(students, eq(payments.studentId, students.id))
      .innerJoin(admissions, eq(payments.admissionId, admissions.id))
      .innerJoin(courses, eq(payments.courseId, courses.id))
      .orderBy(desc(payments.createdAt));

    res.json(
      rows.map((r) => ({
        ...r.payment,
        studentName: r.studentName,
        studentMobile: r.studentMobile,
        enrollmentNumber: r.enrollmentNumber,
        applicationNumber: r.applicationNumber,
        courseCode: r.courseCode,
        courseName: r.courseName,
      }))
    );
  });

  // Testimonials CRUD
  app.get('/api/admin/testimonials', requireAdmin, async (_req, res) => {
    const rows = await db
      .select()
      .from(testimonials)
      .orderBy(asc(testimonials.displayOrder), desc(testimonials.id));
    res.json(rows);
  });

  app.post('/api/admin/testimonials', requireAdmin, async (req, res) => {
    const t = req.body ?? {};
    if (!t.studentName || !t.quote) {
      return res.status(400).json({ error: 'Student name and quote are required' });
    }
    const [row] = await db
      .insert(testimonials)
      .values({
        studentName: String(t.studentName).trim(),
        courseName: String(t.courseName || 'ADCA').trim(),
        batchYear: String(t.batchYear || '2026').trim(),
        currentRole: String(t.currentRole || 'Graduate').trim(),
        quote: String(t.quote).trim(),
        photoUrl: t.photoUrl ? String(t.photoUrl) : null,
        isActive: t.isActive !== false,
        displayOrder: Number(t.displayOrder || 0),
      })
      .returning();
    res.status(201).json(row);
  });

  app.put('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
    const t = req.body ?? {};
    const [row] = await db
      .update(testimonials)
      .set({
        studentName: String(t.studentName).trim(),
        courseName: String(t.courseName).trim(),
        batchYear: String(t.batchYear).trim(),
        currentRole: String(t.currentRole).trim(),
        quote: String(t.quote).trim(),
        photoUrl: t.photoUrl ? String(t.photoUrl) : null,
        isActive: Boolean(t.isActive),
        displayOrder: Number(t.displayOrder || 0),
      })
      .where(eq(testimonials.id, Number(req.params.id)))
      .returning();
    res.json(row);
  });

  app.delete('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
    await db.delete(testimonials).where(eq(testimonials.id, Number(req.params.id)));
    res.json({ deleted: true });
  });

  // Social Links & Website Settings
  app.put('/api/admin/social-links', requireAdmin, async (req, res) => {
    const links: Array<{ id?: number; platform: string; label: string; url: string; isActive: boolean }> =
      Array.isArray(req.body?.links) ? req.body.links : [];

    for (const item of links) {
      const cleanUrl = String(item.url || '').trim();
      await db
        .insert(socialLinks)
        .values({
          platform: String(item.platform).toLowerCase().trim(),
          label: String(item.label || item.platform).trim(),
          url: cleanUrl,
          isActive: Boolean(item.isActive && cleanUrl),
          displayOrder: 0,
        })
        .onConflictDoUpdate({
          target: socialLinks.platform,
          set: {
            label: String(item.label || item.platform).trim(),
            url: cleanUrl,
            isActive: Boolean(item.isActive && cleanUrl),
          },
        });
    }
    const updated = await db.select().from(socialLinks).orderBy(asc(socialLinks.displayOrder), asc(socialLinks.id));
    res.json(updated);
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    const s = req.body ?? {};
    const [updated] = await db
      .update(websiteSettings)
      .set({
        instituteName: s.instituteName ? String(s.instituteName).trim() : undefined,
        tagline: s.tagline ? String(s.tagline).trim() : undefined,
        aboutHeading: s.aboutHeading ? String(s.aboutHeading).trim() : undefined,
        aboutHistory: s.aboutHistory ? String(s.aboutHistory).trim() : undefined,
        promoMessage: s.promoMessage ? String(s.promoMessage).trim() : undefined,
        address: s.address ? String(s.address).trim() : undefined,
        phone1: s.phone1 ? String(s.phone1).trim() : undefined,
        phone2: s.phone2 ? String(s.phone2).trim() : undefined,
        phone3: s.phone3 ? String(s.phone3).trim() : undefined,
        email: s.email ? String(s.email).trim() : undefined,
        whatsappNumber: s.whatsappNumber ? String(s.whatsappNumber).trim() : undefined,
        websiteUrl: s.websiteUrl ? String(s.websiteUrl).trim() : undefined,
        logoUrl: s.logoUrl ? String(s.logoUrl).trim() : undefined,
        rgcsmLogoUrl: s.rgcsmLogoUrl ? String(s.rgcsmLogoUrl).trim() : undefined,
        seoTitle: s.seoTitle ? String(s.seoTitle).trim() : undefined,
        seoDescription: s.seoDescription ? String(s.seoDescription).trim() : undefined,
        footerText: s.footerText ? String(s.footerText).trim() : undefined,
        googleAnalyticsId: s.googleAnalyticsId !== undefined ? String(s.googleAnalyticsId).trim() : undefined,
        googleSearchConsoleCode:
          s.googleSearchConsoleCode !== undefined ? String(s.googleSearchConsoleCode).trim() : undefined,
        razorpayKeyId: s.razorpayKeyId !== undefined ? String(s.razorpayKeyId).trim() : undefined,
        razorpayMode: s.razorpayMode === 'live' ? 'live' : 'test',
        updatedAt: new Date(),
      })
      .where(eq(websiteSettings.key, 'default'))
      .returning();

    res.json(sanitizeSettings(updated));
  });

  // Contact Messages
  app.patch('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    const [updated] = await db
      .update(contactMessages)
      .set({ status: String(req.body?.status || 'Reviewed') })
      .where(eq(contactMessages.id, Number(req.params.id)))
      .returning();
    res.json(updated);
  });

  // Admin User Management
  app.get('/api/admin/users', requireAdmin, async (_req, res) => {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    res.json(rows);
  });

  app.post('/api/admin/users', requireAdmin, async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const displayName = String(req.body?.displayName || email.split('@')[0]).trim();
    const role = ['admin', 'staff', 'student'].includes(req.body?.role) ? req.body.role : 'staff';
    const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions : ['admissions', 'notices'];
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      const [updated] = await db
        .update(users)
        .set({ role, permissions, displayName, isActive: true, updatedAt: new Date() })
        .where(eq(users.id, existing[0].id))
        .returning();
      return res.json(updated);
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: `pending:${email}`,
        email,
        displayName,
        role,
        permissions,
        isActive: true,
      })
      .returning();
    res.status(201).json(created);
  });

  app.patch('/api/admin/users/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const { role, permissions, isActive } = req.body ?? {};
    const [updated] = await db
      .update(users)
      .set({
        role: role ? String(role) : undefined,
        permissions: Array.isArray(permissions) ? permissions : undefined,
        isActive: typeof isActive === 'boolean' ? isActive : undefined,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    res.json(updated);
  });

  // =========================================================================
  // Vite Dev Middleware or Static Production Build (skipped in Vercel serverless)
  // =========================================================================
  if (!isVercel) {
    if (!isProduction) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

let cachedAppPromise: Promise<express.Express> | null = null;
export function getApp(): Promise<express.Express> {
  if (!cachedAppPromise) {
    cachedAppPromise = createApp();
  }
  return cachedAppPromise;
}

if (!isVercel) {
  getApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Vedanta Academy Badarpur server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

