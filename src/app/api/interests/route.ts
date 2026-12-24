import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { SEED_INTERESTS } from "@/lib/constants";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    let interests = await prisma.interest.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });

    if (interests.length === 0) {
      await Promise.all(
        SEED_INTERESTS.map((item) =>
          prisma.interest.upsert({
            where: { slug: item.slug },
            update: {},
            create: {
              name: item.name,
              slug: item.slug,
              category: item.category,
              icon: item.icon,
            },
          })
        )
      );
      interests = await prisma.interest.findMany({
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });
    }

    return NextResponse.json({ interests });
  } catch (err) {
    return handleApiError(err);
  }
}
