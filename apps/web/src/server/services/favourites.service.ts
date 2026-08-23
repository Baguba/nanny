import "server-only";
import { prisma } from "@adera/database";

export async function toggleFavourite(parentId: string, caregiverId: string): Promise<"added" | "removed"> {
  const existing = await prisma.favourite.findUnique({
    where: { parentId_caregiverId: { parentId, caregiverId } },
  });
  if (existing) {
    await prisma.favourite.delete({ where: { parentId_caregiverId: { parentId, caregiverId } } });
    return "removed";
  }
  await prisma.favourite.create({ data: { parentId, caregiverId } });
  return "added";
}

export async function isFavourited(parentId: string, caregiverId: string): Promise<boolean> {
  const row = await prisma.favourite.findUnique({
    where: { parentId_caregiverId: { parentId, caregiverId } },
    select: { caregiverId: true },
  });
  return Boolean(row);
}

export async function listFavourites(parentId: string) {
  const favourites = await prisma.favourite.findMany({
    where: { parentId },
    orderBy: { createdAt: "desc" },
    include: {
      caregiver: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          avatarKey: true,
          city: true,
          subcity: true,
          caregiverProfile: {
            select: {
              slug: true, serviceTypes: true, tagline: true, hourlyRateCents: true,
              yearsExperience: true, ratingSum: true, ratingCount: true, completedBookings: true,
            },
          },
        },
      },
    },
  });
  return favourites
    .filter((f) => f.caregiver.caregiverProfile)
    .map((f) => ({
      userId: f.caregiver.id,
      slug: f.caregiver.caregiverProfile!.slug,
      name: `${f.caregiver.firstName} ${f.caregiver.lastName.charAt(0)}.`,
      tagline: f.caregiver.caregiverProfile!.tagline,
      serviceTypes: f.caregiver.caregiverProfile!.serviceTypes,
      subcity: f.caregiver.subcity,
      rateCents: f.caregiver.caregiverProfile!.hourlyRateCents,
      yearsExperience: f.caregiver.caregiverProfile!.yearsExperience,
      ratingAvg:
        f.caregiver.caregiverProfile!.ratingCount > 0
          ? Math.round((f.caregiver.caregiverProfile!.ratingSum / f.caregiver.caregiverProfile!.ratingCount) * 10) / 10
          : 0,
      ratingCount: f.caregiver.caregiverProfile!.ratingCount,
      completedBookings: f.caregiver.caregiverProfile!.completedBookings,
      avatarKey: f.caregiver.avatarKey,
    }));
}
