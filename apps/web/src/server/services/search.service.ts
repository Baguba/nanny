import "server-only";
import type { Prisma, ServiceType } from "@adera/database";
import { prisma } from "@adera/database";
import type { SearchQuery } from "@adera/validation";
import { publicNameForCaregiver } from "@adera/core";

const PAGE_SIZE = 12;

export interface CaregiverCard {
  userId: string;
  slug: string;
  name: string;
  tagline: string | null;
  serviceTypes: string[];
  subcity: string | null;
  city: string | null;
  rateCents: number;
  yearsExperience: number;
  ratingAvg: number;
  ratingCount: number;
  completedBookings: number;
  languages: string[];
  skills: string[];
  avatarKey: string | null;
  isFeatured: boolean;
}

function toCard(row: {
  user: { id: string; firstName: string; lastName: string; city: string | null; subcity: string | null; avatarKey: string | null };
  slug: string;
  serviceTypes: ServiceType[];
  yearsExperience: number;
  hourlyRateCents: number;
  tagline: string | null;
  bio?: string;
  languages: string[];
  skills: string[];
  ratingSum: number;
  ratingCount: number;
  completedBookings: number;
  isFeatured: boolean;
}): CaregiverCard {
  return {
    userId: row.user.id,
    slug: row.slug,
    name: publicNameForCaregiver(row.user.firstName, row.user.lastName),
    tagline: row.tagline,
    serviceTypes: row.serviceTypes,
    subcity: row.user.subcity,
    city: row.user.city,
    rateCents: row.hourlyRateCents,
    yearsExperience: row.yearsExperience,
    ratingAvg: row.ratingCount > 0 ? Math.round((row.ratingSum / row.ratingCount) * 10) / 10 : 0,
    ratingCount: row.ratingCount,
    completedBookings: row.completedBookings,
    languages: row.languages,
    skills: row.skills,
    avatarKey: row.user.avatarKey,
    isFeatured: row.isFeatured,
  };
}

export async function searchCaregivers(query: SearchQuery): Promise<{ items: CaregiverCard[]; total: number; page: number; pages: number }> {
  const where: Prisma.CaregiverProfileWhereInput = {
    verification: "VERIFIED",
    user: { status: "ACTIVE" },
  };
  if (query.type) where.serviceTypes = { has: query.type };
  if (query.subcity) where.user = { ...where.user as Prisma.UserWhereInput, subcity: { contains: query.subcity, mode: "insensitive" } };
  if (query.language) where.languages = { has: query.language };
  if (query.maxRateBirr) where.hourlyRateCents = { lte: query.maxRateBirr * 100 };
  if (query.q) {
    const q = query.q.toLowerCase();
    where.OR = [
      { user: { firstName: { contains: q, mode: "insensitive" } } },
      { user: { lastName: { contains: q, mode: "insensitive" } } },
      { tagline: { contains: q, mode: "insensitive" } },
      { bio: { contains: q, mode: "insensitive" } },
      { skills: { has: query.q } },
    ];
  }

  const [rows, count] = await Promise.all([
    prisma.caregiverProfile.findMany({
      where,
      include: { user: { select: { id: true, firstName: true, lastName: true, city: true, subcity: true, avatarKey: true } } },
      take: 400,
    }),
    prisma.caregiverProfile.count({ where }),
  ]);

  let cards = rows.map(toCard);
  if (query.minRating !== undefined && query.minRating > 0) {
    cards = cards.filter((c) => c.ratingAvg >= (query.minRating ?? 0));
  }
  switch (query.sort) {
    case "rating":
      cards.sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);
      break;
    case "rate_asc":
      cards.sort((a, b) => a.rateCents - b.rateCents);
      break;
    case "experience":
      cards.sort((a, b) => b.yearsExperience - a.yearsExperience);
      break;
    default:
      cards.sort(
        (a, b) =>
          Number(b.isFeatured) - Number(a.isFeatured) ||
          Math.min(b.completedBookings, 60) - Math.min(a.completedBookings, 60) ||
          b.ratingAvg - a.ratingAvg,
      );
  }

  const page = query.page;
  const pages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const items = cards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return { items, total: cards.length, page, pages };
}

export async function getFeaturedCaregivers(limit = 6): Promise<CaregiverCard[]> {
  const rows = await prisma.caregiverProfile.findMany({
    where: { verification: "VERIFIED", isFeatured: true, user: { status: "ACTIVE" } },
    include: { user: { select: { id: true, firstName: true, lastName: true, city: true, subcity: true, avatarKey: true } } },
    take: limit,
    orderBy: [{ ratingSum: "desc" }],
  });
  return rows.map(toCard);
}

export async function getPublicCaregiverBySlug(slug: string) {
  const profile = await prisma.caregiverProfile.findUnique({
    where: { slug },
    include: {
      user: {
        select: {
          id: true, firstName: true, lastName: true, emailVerifiedAt: true,
          city: true, subcity: true, avatarKey: true, status: true,
        },
      },
    },
  });
  if (!profile || profile.verification !== "VERIFIED" || profile.user.status !== "ACTIVE") return null;

  const safeReviews = await prisma.review.findMany({
    where: { caregiverId: profile.userId },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { author: { select: { firstName: true } } },
  });

  const rules = await prisma.availabilityRule.findMany({ where: { caregiverProfileId: profile.userId } });
  const blocks = await prisma.availabilityBlock.findMany({ where: { caregiverProfileId: profile.userId, endAt: { gt: new Date() } } });

  return {
    card: toCard(profile),
    publicName: publicNameForCaregiver(profile.user.firstName, profile.user.lastName),
    fullNameInitial: `${profile.user.firstName} ${profile.user.lastName.charAt(0)}.`,
    bio: profile.bio,
    educationLevel: profile.educationLevel,
    verifiedAt: profile.verifiedAt,
    memberSince: profile.user.emailVerifiedAt ?? undefined,
    availabilityRules: rules,
    availabilityBlocks: blocks,
    reviews: safeReviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      reply: r.reply,
      createdAt: r.createdAt,
      authorFirstName: r.author.firstName,
    })),
  };
}
