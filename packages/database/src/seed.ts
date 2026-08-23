import { PrismaClient, Role, ServiceType, VerificationStatus, BookingStatus, PaymentMethod, PaymentStatus, PayoutStatus, JobStatus, ApplicationStatus, ReportCategory, ReportSeverity, ReportStatus, ReportTarget } from "@prisma/client";
import { createHash, randomBytes, scryptSync } from "node:crypto";

const db = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

let n = 0;
const slugFor = (first: string, last: string) =>
  `${slugify(first)}-${slugify(last)}-${(n++).toString(36)}`;

const days = (d: number) => new Date(Date.now() + d * 86_400_000);
const at = (dayOffset: number, hour: number, minute = 0) => {
  const d = days(dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
};

async function main() {
  console.log("Seeding Adera…");
  await db.auditLog.deleteMany();
  await db.emailOutbox.deleteMany();
  await db.notification.deleteMany();
  await db.safetyReport.deleteMany();
  await db.review.deleteMany();
  await db.message.deleteMany();
  await db.conversation.deleteMany();
  await db.jobApplication.deleteMany();
  await db.jobPost.deleteMany();
  await db.payout.deleteMany();
  await db.payment.deleteMany();
  await db.booking.deleteMany();
  await db.favourite.deleteMany();
  await db.availabilityBlock.deleteMany();
  await db.availabilityRule.deleteMany();
  await db.document.deleteMany();
  await db.caregiverProfile.deleteMany();
  await db.parentProfile.deleteMany();
  await db.verificationToken.deleteMany();
  await db.session.deleteMany();
  await db.user.deleteMany();

  const pw = hashPassword("Password123!");
  const users: Record<string, string> = {};

  async function addUser(u: {
    key: string; role: Role; email: string; firstName: string; lastName: string;
    phone?: string; city?: string; subcity?: string;
  }) {
    const { key, ...data } = u;
    const user = await db.user.create({
      data: { ...data, emailVerifiedAt: new Date(), passwordHash: pw },
    });
    users[key] = user.id;
    return user;
  }

  await addUser({ key: "admin", role: Role.ADMIN, email: "admin@adera.et", firstName: "Adera", lastName: "Trust & Safety", phone: "+251911000000", city: "Addis Ababa" });

  // ── Parents ──────────────────────────────────────────────────────────────
  const parents = [
    { key: "p1", email: "daniel@example.com", firstName: "Daniel", lastName: "Girma", phone: "+251911234567", city: "Addis Ababa", subcity: "Bole" },
    { key: "p2", email: "liya@example.com", firstName: "Liya", lastName: "Fikru", phone: "+251912345678", city: "Addis Ababa", subcity: "Yeka" },
    { key: "p3", email: "marta@example.com", firstName: "Marta", lastName: "Alemayehu", phone: "+251913456789", city: "Addis Ababa", subcity: "Kirkos" },
    { key: "p4", email: "yonas@example.com", firstName: "Yonas", lastName: "Tadesse", phone: "+251914567890", city: "Addis Ababa", subcity: "Arada" },
  ];
  for (const p of parents) {
    await addUser({ ...p, role: Role.PARENT });
    await db.parentProfile.create({
      data: {
        userId: users[p.key],
        childrenCount: p.key === "p1" ? 2 : p.key === "p2" ? 1 : 3,
        emergencyName: "Family contact",
        emergencyPhone: "+251911999888",
      },
    });
  }

  // ── Caregivers ───────────────────────────────────────────────────────────
  type CG = {
    key: string; email: string; firstName: string; lastName: string; phone: string;
    subcity: string; types: ServiceType[]; years: number; rate: number;
    tagline: string; bio: string; langs: string[]; skills: string[];
    edu: string; eduDetail: string; ratingSum: number; ratingCount: number;
    completed: number; featured?: boolean; verification?: VerificationStatus;
  };
  const caregivers: CG[] = [
    {
      key: "c1", email: "hanna.tesfaye@example.com", firstName: "Hanna", lastName: "Tesfaye", phone: "+251921111111",
      subcity: "Bole", types: [ServiceType.NANNY], years: 8, rate: 35000,
      tagline: "Gentle, structured nanny with Montessori training",
      bio: "Eight years caring for children from 6 months to 10 years across Bole and Old Airport. Montessori-certified assistant teacher. I build gentle daily routines — healthy meals, Amharic and English story time, creative play, and homework support. References available from three long-term families.",
      langs: ["Amharic", "English"], skills: ["Montessori method", "First aid certified", "Newborn care", "Homework help", "Cooking (kid-friendly)"],
      edu: "Diploma", eduDetail: "Diploma in Early Childhood Care, Alpha University College (2017)",
      ratingSum: 47, ratingCount: 10, completed: 34, featured: true,
    },
    {
      key: "c2", email: "meron.alemu@example.com", firstName: "Meron", lastName: "Alemu", phone: "+251922222222",
      subcity: "Yeka", types: [ServiceType.NANNY, ServiceType.HOUSEMAID], years: 5, rate: 22000,
      tagline: "Caring nanny and tidy homemaker in Yeka & Megenagna",
      bio: "I have cared for twins and toddler pairs and keep homes calm and organised. Comfortable with baby-led weaning, school runs on the 4 bus route, laundry, and light cleaning. Warm with grandparents too.",
      langs: ["Amharic", "Afaan Oromo"], skills: ["Toddler care", "Meal prep", "Laundry & ironing", "Light housekeeping"],
      edu: "High school", eduDetail: "Menelik II Secondary School certificate",
      ratingSum: 33, ratingCount: 7, completed: 21, featured: true,
    },
    {
      key: "c3", email: "selam.bekele@example.com", firstName: "Selam", lastName: "Bekele", phone: "+251933333333",
      subcity: "Kirkos", types: [ServiceType.HOUSEMAID], years: 6, rate: 18000,
      tagline: "Deep-cleaning specialist, punctual and discreet",
      bio: "Six years of housekeeping for busy professional families around Kazanchis. Deep cleans, organising wardrobes and kitchens, careful with delicate fabrics. I bring my own checklist and finish on schedule.",
      langs: ["Amharic"], skills: ["Deep cleaning", "Organisation", "Laundry & ironing", "Grocery shopping"],
      edu: "High school", eduDetail: "Kirkos Secondary School certificate",
      ratingSum: 28, ratingCount: 6, completed: 40,
    },
    {
      key: "c4", email: "dawit.haile@example.com", firstName: "Dawit", lastName: "Haile", phone: "+251944444444",
      subcity: "Nifas Silk-Lafto", types: [ServiceType.NANNY], years: 10, rate: 42000,
      tagline: "Male nanny (mannny), sports-loving and patient",
      bio: "A decade of childcare including special-needs experience (ADHD-friendly routines). Football coach on weekends — expect active outdoor play done safely. CPR and first-aid certified.",
      langs: ["Amharic", "English"], skills: ["Special needs experience", "CPR certified", "Outdoor play", "Tutoring (math)"],
      edu: "Bachelor's degree", eduDetail: "BA in Psychology, Addis Ababa University (2015)",
      ratingSum: 46, ratingCount: 10, completed: 52, featured: true,
    },
    {
      key: "c5", email: "tigist.girma@example.com", firstName: "Tigist", lastName: "Girma", phone: "+251955555555",
      subcity: "Gullele", types: [ServiceType.HOUSEMAID], years: 4, rate: 16000,
      tagline: "Reliable full-day housekeeping, great with elders",
      bio: "Experienced in households that include elderly family members — patient, soft-spoken, and hygienic. Cooking injera and wot to your family's taste.",
      langs: ["Amharic", "Tigrigna"], skills: ["Elderly companionship", "Ethiopian cooking", "Cleaning", "Market shopping"],
      edu: "High school", eduDetail: "Gullele Secondary School",
      ratingSum: 19, ratingCount: 4, completed: 15,
    },
    {
      key: "c6", email: "rahel.tadesse@example.com", firstName: "Rahel", lastName: "Tadesse", phone: "+251966666666",
      subcity: "Lideta", types: [ServiceType.NANNY], years: 3, rate: 20000,
      tagline: "Energetic nanny, newborn specialist",
      bio: "Trained newborn care specialist — sleep routines, sterilising, breastfeeding support for mothers returning to work. Also happy with school-age kids' homework.",
      langs: ["Amharic", "English"], skills: ["Newborn care", "Sleep training", "Sterilising", "Homework help"],
      edu: "Certificate", eduDetail: "Newborn Care Specialist certificate, Ethiopian Nursing Association (2022)",
      ratingSum: 14, ratingCount: 3, completed: 9,
    },
    {
      key: "c7", email: "samuel.negash@example.com", firstName: "Samuel", lastName: "Negash", phone: "+251977777777",
      subcity: "Akaky Kaliti", types: [ServiceType.NANNY, ServiceType.HOUSEMAID], years: 7, rate: 25000,
      tagline: "Flexible live-out helper, driver's license",
      bio: "Seven years supporting families around Summit and CMC. Can do school pick-ups (valid license), cook lunch, and manage household supplies inventory.",
      langs: ["Amharic", "English", "Afaan Oromo"], skills: ["School runs", "Driving", "Household management", "Cooking"],
      edu: "Diploma", eduDetail: "Level III Auto Mechanics, Entoto Polytechnic (role changed to caregiving 2019)",
      ratingSum: 30, ratingCount: 7, completed: 27,
    },
    {
      key: "c8", email: "hiwot.abera@example.com", firstName: "Hiwot", lastName: "Abera", phone: "+251988888888",
      subcity: "Arada", types: [ServiceType.HOUSEMAID], years: 9, rate: 19000,
      tagline: "Meticulous housekeeper, cat-friendly",
      bio: "Nearly a decade keeping Arada and Piassa homes spotless. Pet-friendly, especially cats. Weekly and fortnightly deep-clean slots open.",
      langs: ["Amharic"], skills: ["Deep cleaning", "Pet care", "Windows & floors", "Laundry"],
      edu: "High school", eduDetail: "Arada Comprehensive Secondary School",
      ratingSum: 35, ratingCount: 8, completed: 61,
    },
    {
      key: "c9", email: "bezawit.solomon@example.com", firstName: "Bezawit", lastName: "Solomon", phone: "+251999999999",
      subcity: "Bole", types: [ServiceType.NANNY], years: 6, rate: 38000,
      tagline: "Bilingual nanny — French and English speaking families welcome",
      bio: "Worked two years with an expatriate family in Bole Medhanialem. Bilingual storytime, structured learning through play, screen-time discipline respected.",
      langs: ["Amharic", "English", "French"], skills: ["Bilingual education", "Learning through play", "First aid certified"],
      edu: "Bachelor's degree", eduDetail: "BA in Foreign Languages & Literature, AAU (2019)",
      ratingSum: 29, ratingCount: 6, completed: 18,
    },
    {
      key: "c10", email: "kalkidan.assefa@example.com", firstName: "Kalkidan", lastName: "Assefa", phone: "+251970000000",
      subcity: "Kolfe Keranio", types: [ServiceType.HOUSEMAID], years: 2, rate: 14000,
      tagline: "Hard-working, quick learner, morning shifts",
      bio: "Newer to professional housekeeping but fast, honest, and strong references from my training placement. Available mornings and afternoons.",
      langs: ["Amharic"], skills: ["Cleaning", "Dishwashing", "Simple meals"],
      edu: "High school", eduDetail: "Kolfe Secondary School",
      ratingSum: 9, ratingCount: 2, completed: 6,
    },
    {
      key: "c11", email: "genet.mekonnen@example.com", firstName: "Genet", lastName: "Mekonnen", phone: "+251971111111",
      subcity: "Addis Ketema", types: [ServiceType.NANNY], years: 12, rate: 30000,
      tagline: "Grandmotherly warmth, 12 years infant experience",
      bio: "Raised my own five children and cared for dozens of babies over twelve years. Calm with colic, expert at traditional soothing, gentle weaning foods.",
      langs: ["Amharic", "Guragigna"], skills: ["Infant care", "Colic & soothing", "Weaning", "Traditional baby massage"],
      edu: "Primary", eduDetail: "Community-based midwifery training (2009)",
      ratingSum: 38, ratingCount: 8, completed: 44,
    },
    {
      key: "c12", email: "eyob.worku@example.com", firstName: "Eyob", lastName: "Worku", phone: "+251972222222",
      subcity: "Yeka", types: [ServiceType.NANNY], years: 1, rate: 15000,
      tagline: "University student nanny for evenings & weekends",
      bio: "Third-year nursing student available evenings and weekends. Homework help in maths and science, patient with shy children.",
      langs: ["Amharic", "English"], skills: ["Homework help", "Science tutoring", "Board games", "First aid basics"],
      edu: "Some university", eduDetail: "BSc Nursing (in progress), St. Paul's Hospital MMC",
      ratingSum: 0, ratingCount: 0, completed: 0,
    },
  ];

  for (const c of caregivers) {
    await addUser({
      key: c.key, role: Role.CAREGIVER, email: c.email, firstName: c.firstName,
      lastName: c.lastName, phone: c.phone, subcity: c.subcity,
    });
    await db.caregiverProfile.create({
      data: {
        userId: users[c.key],
        slug: slugFor(c.firstName, c.lastName),
        serviceTypes: c.types,
        yearsExperience: c.years,
        hourlyRateCents: c.rate,
        tagline: c.tagline,
        bio: c.bio,
        languages: c.langs,
        skills: c.skills,
        educationLevel: c.edu,
        educationDetail: c.eduDetail,
        emergencyName: `${c.firstName}'s emergency contact`,
        emergencyPhone: "+251911123456",
        bankName: "Commercial Bank of Ethiopia",
        bankAccountName: `${c.firstName} ${c.lastName}`,
        bankAccountNumber: `1000${Math.floor(10000000 + Math.random() * 80000000)}`,
        verification: c.verification ?? VerificationStatus.VERIFIED,
        submittedAt: days(-30),
        verifiedAt: days(-28),
        isFeatured: !!c.featured,
        ratingSum: c.ratingSum,
        ratingCount: c.ratingCount,
        completedBookings: c.completed,
      },
    });
    for (let wd = 1; wd <= 5; wd++) {
      await db.availabilityRule.create({
        data: { caregiverProfileId: users[c.key], weekday: wd, startMinute: 8 * 60, endMinute: 18 * 60 },
      });
    }
    if (c.key === "c1") {
      await db.availabilityRule.createMany({
        data: [
          { caregiverProfileId: users[c.key], weekday: 6, startMinute: 9 * 60, endMinute: 13 * 60 },
          { caregiverProfileId: users[c.key], weekday: 0, startMinute: 14 * 60, endMinute: 18 * 60 },
        ],
      });
    }
  }

  await db.caregiverProfile.update({
    where: { userId: users["c12"] },
    data: { verification: VerificationStatus.SUBMITTED, verifiedAt: null, submittedAt: days(-2) },
  });

  await db.document.createMany({
    data: caregivers.slice(0, 11).flatMap((c) => [
      { userId: users[c.key], type: "NATIONAL_ID" as const, label: "National ID", storageKey: `seed/${c.key}-id.png`, mimeType: "image/png", sizeBytes: 240_000, status: "APPROVED" as const, reviewedBy: users["admin"], reviewedAt: days(-28) },
      { userId: users[c.key], type: "EDUCATION" as const, label: c.eduDetail.slice(0, 60), storageKey: `seed/${c.key}-edu.png`, mimeType: "image/png", sizeBytes: 180_000, status: "APPROVED" as const, reviewedBy: users["admin"], reviewedAt: days(-28) },
    ]),
  });
  await db.document.createMany({
    data: [
      { userId: users["c12"], type: "NATIONAL_ID" as const, label: "National ID", storageKey: `seed/c12-id.png`, mimeType: "image/png", sizeBytes: 210_000, status: "PENDING" as const },
      { userId: users["c12"], type: "EDUCATION" as const, label: "Nursing student card", storageKey: `seed/c12-edu.png`, mimeType: "image/png", sizeBytes: 160_000, status: "PENDING" as const },
    ],
  });

  // ── Bookings across the lifecycle ────────────────────────────────────────
  async function makeBooking(o: {
    pk: string; ck: string; type: ServiceType; start: Date; hours: number;
    status: BookingStatus; rate: number; notes?: string;
  }) {
    const subtotal = Math.round((o.hours * o.rate));
    const fee = Math.round(subtotal * 0.12);
    const booking = await db.booking.create({
      data: {
        parentId: users[o.pk],
        caregiverId: users[o.ck],
        serviceType: o.type,
        startAt: o.start,
        endAt: new Date(o.start.getTime() + o.hours * 3_600_000),
        durationMinutes: o.hours * 60,
        rateCents: o.rate,
        subtotalCents: subtotal,
        feeCents: fee,
        totalCents: subtotal + fee,
        status: o.status,
        notes: o.notes,
        addressLine: "Bole, near Friendship Center, Addis Ababa",
        requestedAt: new Date(o.start.getTime() - 5 * 86_400_000),
        respondedAt: [BookingStatus.REQUESTED].includes(o.status) ? null : new Date(o.start.getTime() - 4 * 86_400_000),
        paidAt: [BookingStatus.PAID, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED].includes(o.status)
          ? new Date(o.start.getTime() - 4 * 86_400_000) : undefined,
        startedAt: o.status === BookingStatus.IN_PROGRESS ? new Date() : undefined,
        completedAt: o.status === BookingStatus.COMPLETED ? new Date(o.start.getTime() + o.hours * 3_600_000) : undefined,
      },
    });
    if ([BookingStatus.PAID, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED].includes(o.status)) {
      await db.payment.create({
        data: {
          bookingId: booking.id, payerId: users[o.pk], method: PaymentMethod.TELEBIRR,
          amountCents: subtotal + fee, feeCents: fee, providerRef: `MOCK-${booking.id}`,
          status: o.status === BookingStatus.COMPLETED ? PaymentStatus.SUCCEEDED : PaymentStatus.SUCCEEDED,
          settledAt: new Date(o.start.getTime() - 4 * 86_400_000), payload: { simulated: true },
        },
      });
      if (o.status === BookingStatus.COMPLETED) {
        await db.payout.create({
          data: { bookingId: booking.id, caregiverId: users[o.ck], amountCents: subtotal, status: PayoutStatus.RELEASED, scheduledFor: new Date(o.start.getTime() + 86_400_000), releasedAt: new Date(o.start.getTime() + 90_000_000) },
        });
      } else {
        await db.payout.create({
          data: { bookingId: booking.id, caregiverId: users[o.ck], amountCents: subtotal, status: PayoutStatus.PENDING, scheduledFor: new Date(o.start.getTime() + 90_000_000) },
        });
      }
    }
    return booking;
  }

  const bDone1 = await makeBooking({ pk: "p1", ck: "c1", type: ServiceType.NANNY, start: at(-14, 9), hours: 6, status: BookingStatus.COMPLETED, rate: 35000, notes: "Our two boys, ages 3 and 6. Snacks in the fridge." });
  const bDone2 = await makeBooking({ pk: "p2", ck: "c2", type: ServiceType.NANNY, start: at(-10, 13), hours: 4, status: BookingStatus.COMPLETED, rate: 22000 });
  const bDone3 = await makeBooking({ pk: "p3", ck: "c3", type: ServiceType.HOUSEMAID, start: at(-7, 8), hours: 5, status: BookingStatus.COMPLETED, rate: 18000 });
  const bDone4 = await makeBooking({ pk: "p1", ck: "c4", type: ServiceType.NANNY, start: at(-4, 10), hours: 5, status: BookingStatus.COMPLETED, rate: 42000 });
  const bDone5 = await makeBooking({ pk: "p4", ck: "c8", type: ServiceType.HOUSEMAID, start: at(-3, 8), hours: 6, status: BookingStatus.COMPLETED, rate: 19000 });
  await makeBooking({ pk: "p2", ck: "c6", type: ServiceType.NANNY, start: at(+2, 9), hours: 8, status: BookingStatus.PAID, rate: 20000, notes: "Baby naps 10–12 and 14–16." });
  await makeBooking({ pk: "p3", ck: "c1", type: ServiceType.NANNY, start: at(+3, 9), hours: 7, status: BookingStatus.ACCEPTED, rate: 35000 });
  await makeBooking({ pk: "p4", ck: "c9", type: ServiceType.NANNY, start: at(+5, 14), hours: 4, status: BookingStatus.REQUESTED, rate: 38000, notes: "French-speaking preferred." });
  await makeBooking({ pk: "p1", ck: "c5", type: ServiceType.HOUSEMAID, start: at(+1, 8), hours: 6, status: BookingStatus.IN_PROGRESS, rate: 16000 });

  // ── Reviews ──────────────────────────────────────────────────────────────
  const reviews = [
    { b: bDone1, author: "p1", cg: "c1", rating: 5, comment: "Hanna is wonderful with our boys — patient, creative, and genuinely caring. The house was calm when we returned. Already rebooked." },
    { b: bDone2, author: "p2", cg: "c2", rating: 5, comment: "Meron handled nap time like a pro and even prepped dinner for us. Very trustworthy." },
    { b: bDone3, author: "p3", cg: "c3", rating: 4, comment: "Kitchen has never been cleaner. Slightly quiet but very thorough and finished exactly on time." },
    { b: bDone4, author: "p1", cg: "c4", rating: 5, comment: "Our son still talks about football coach Dawit! Great balance of play and homework." },
    { b: bDone5, author: "p4", cg: "c8", rating: 4, comment: "Reliable and meticulous. Would book Hiwot again for the monthly deep clean." },
  ];
  for (const r of reviews) {
    await db.review.create({
      data: {
        bookingId: r.b.id, authorId: users[r.author], caregiverId: users[r.cg],
        rating: r.rating, comment: r.comment,
        reply: r.cg === "c1" ? "Thank you Daniel! The boys are lovely — see you next week." : undefined,
        repliedAt: r.cg === "c1" ? days(-12) : undefined,
        createdAt: r.b.completedAt!,
      },
    });
  }

  // ── Conversations ────────────────────────────────────────────────────────
  async function convo(pk: string, ck: string, label: string, msgs: { from: "p" | "c"; body: string; minsAgo: number }[]) {
    const c = await db.conversation.create({
      data: { parentUserId: users[pk], caregiverUserId: users[ck], contextLabel: label, lastMessageAt: days(0) },
    });
    let last = days(-1);
    for (const m of msgs) last = new Date(Date.now() - m.minsAgo * 60_000);
    await db.message.createMany({
      data: msgs.map((m, i) => ({
        conversationId: c.id,
        senderId: m.from === "p" ? users[pk] : users[ck],
        body: m.body,
        createdAt: new Date(Date.now() - m.minsAgo * 60_000),
        readAt: i < msgs.length - 1 ? new Date(Date.now() - m.minsAgo * 60_000 + 60_000) : null,
      })),
    });
    await db.conversation.update({ where: { id: c.id }, data: { lastMessageAt: last } });
  }
  await convo("p1", "c1", "Booking · Hanna Tesfaye", [
    { from: "p", body: "Hi Hanna! Are you available next Saturday for our two boys (3 and 6)?", minsAgo: 240 },
    { from: "c", body: "Selam Daniel! Yes, Saturday works. I can come at 9 and stay until 4.", minsAgo: 210 },
    { from: "p", body: "Perfect, I've sent the request with those times.", minsAgo: 200 },
  ]);
  await convo("p2", "c6", "Newborn care", [
    { from: "p", body: "Good morning — how much experience do you have with 3-month-olds?", minsAgo: 90 },
    { from: "c", body: "Good morning! Several families with newborns, mostly sleep routines and feeding support.", minsAgo: 75 },
  ]);
  await convo("p3", "c1", "Availability", [
    { from: "c", body: "Thank you for the request! I accept — looking forward to meeting your family.", minsAgo: 30 },
  ]);

  // ── Job posts (reverse jobs) ─────────────────────────────────────────────
  const j1 = await db.jobPost.create({
    data: {
      parentId: users["p1"], title: "Full-time nanny for 2 kids in Bole", description:
        "Looking for a warm, experienced nanny for our 2-year-old and 5-year-old, Monday–Friday 8:00–17:00 starting next month. Must be comfortable cooking lunch and light homework help. Househelp comes separately — this role is child-focused.",
      serviceType: ServiceType.NANNY, city: "Addis Ababa", subcity: "Bole",
      startAt: days(20), scheduleNote: "Mon–Fri · 08:00–17:00", budgetMinCents: 28000, budgetMaxCents: 40000,
    },
  });
  const j2 = await db.jobPost.create({
    data: {
      parentId: users["p2"], title: "Housemaid 3 mornings/week — Yeka", description:
        "Need reliable housemaid for Tuesday, Thursday, Saturday mornings: cleaning, laundry, and simple meal prep. We have one friendly dog.",
      serviceType: ServiceType.HOUSEMAID, city: "Addis Ababa", subcity: "Yeka",
      scheduleNote: "Tue/Thu/Sat · 08:00–13:00", budgetMinCents: 15000, budgetMaxCents: 20000,
    },
  });
  const j3 = await db.jobPost.create({
    data: {
      parentId: users["p3"], title: "Weekend babysitter near Kirkos", description:
        "Occasional Saturday evenings, ~4 hours. One child (7). Must be non-smoker.",
      serviceType: ServiceType.NANNY, city: "Addis Ababa", subcity: "Kirkos",
      scheduleNote: "Occasional Saturdays · 18:00–22:00", budgetMinCents: 20000, budgetMaxCents: 26000,
    },
  });
  await db.jobApplication.createMany({
    data: [
      { jobId: j1.id, caregiverId: users["c1"], coverNote: "I have 8 years with this exact age range and love homework help hour!", proposedRateCents: 35000 },
      { jobId: j1.id, caregiverId: users["c9"], coverNote: "Bonjour! Bilingual nanny, happy to do a trial day.", proposedRateCents: 38000 },
      { jobId: j2.id, caregiverId: users["c8"], coverNote: "Dog-friendly and I'm in nearby Arada — easy commute.", proposedRateCents: 18000 },
      { jobId: j3.id, caregiverId: users["c12"], coverNote: "Evening student schedule fits perfectly. Non-smoker.", proposedRateCents: 22000 },
    ],
  });
  await db.jobApplication.update({
    where: { jobId_caregiverId: { jobId: j1.id, caregiverId: users["c1"] } },
    data: { status: ApplicationStatus.SHORTLISTED },
  });

  // ── Favourites ───────────────────────────────────────────────────────────
  await db.favourite.createMany({
    data: [
      { parentId: users["p1"], caregiverId: users["c1"] },
      { parentId: users["p1"], caregiverId: users["c4"] },
      { parentId: users["p2"], caregiverId: users["c6"] },
      { parentId: users["p3"], caregiverId: users["c1"] },
      { parentId: users["p4"], caregiverId: users["c9"] },
    ],
  });

  // ── Safety reports ───────────────────────────────────────────────────────
  await db.safetyReport.createMany({
    data: [
      {
        reporterId: users["p2"], targetType: ReportTarget.PROFILE, targetId: users["c7"],
        category: ReportCategory.FALSE_INFORMATION, severity: ReportSeverity.MEDIUM,
        description: "The profile says 'driver's license' but when I asked about insurance for school runs the answer was unclear. Please verify the license document.",
        status: ReportStatus.INVESTIGATING, assignedToId: users["admin"], createdAt: days(-2),
      },
      {
        reporterId: users["p4"], targetType: ReportTarget.BOOKING, targetId: bDone5.id,
        category: ReportCategory.PAYMENT_FRAUD, severity: ReportSeverity.LOW,
        description: "Someone claiming to be from Adera called asking me to pay outside the app. I did not pay them, reporting for awareness.",
        status: ReportStatus.RESOLVED, assignedToId: users["admin"], resolutionNotes: "Confirmed scam call pattern. User advised correctly; banner added to dashboard.",
        resolvedAt: days(-1), createdAt: days(-3),
      },
    ],
  });

  // ── Notifications ────────────────────────────────────────────────────────
  await db.notification.createMany({
    data: [
      { userId: users["c1"], type: "BOOKING_REQUESTED" as const, title: "New booking request", body: "Daniel Girma requested Sat 09:00–16:00.", linkUrl: "/dashboard/bookings" },
      { userId: users["p1"], type: "BOOKING_ACCEPTED" as const, title: "Booking accepted", body: "Genet Mekonnen accepted your request — complete payment to confirm.", linkUrl: "/dashboard/bookings" },
      { userId: users["c12"], type: "VERIFICATION_UPDATE" as const, title: "Documents received", body: "We're reviewing your National ID and education document. You'll get an update within 24h.", linkUrl: "/dashboard/profile" },
      { userId: users["p3"], type: "NEW_MESSAGE" as const, title: "New message", body: "Genet Mekonnen: “Thank you for the request!”", linkUrl: "/dashboard/messages" },
    ],
  });

  await db.emailOutbox.createMany({
    data: [
      { to: "hanna.tesfaye@example.com", subject: "New booking request from Daniel G.", body: "You have a new booking request on Adera. Open your dashboard to respond." },
      { to: "daniel@example.com", subject: "Verify your email", body: "Welcome to Adera! Confirm your email to unlock bookings." },
    ],
  });

  await db.auditLog.create({
    data: {
      actorId: users["admin"], action: "caregiver.verified", entityType: "User", entityId: users["c1"],
      meta: { documentsChecked: ["NATIONAL_ID", "EDUCATION"] },
    },
  });

  const counts = await db.user.count();
  console.log(`Seed complete — ${counts} users.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
