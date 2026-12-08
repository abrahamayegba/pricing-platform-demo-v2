import { Prisma, QuoteStatus, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const ZERO = new Prisma.Decimal(0);

type QuoteStatusSummary = {
  status: QuoteStatus;
  _count: { _all: number };
  _sum: { totalYear1: Prisma.Decimal | null } | null;
};

function getCountByStatus(
  rows: QuoteStatusSummary[],
  status: QuoteStatus,
): number {
  return rows.find((row) => row.status === status)?._count._all ?? 0;
}

function getValueByStatus(
  rows: QuoteStatusSummary[],
  status: QuoteStatus,
): Prisma.Decimal {
  return rows.find((row) => row.status === status)?._sum?.totalYear1 ?? ZERO;
}

export const dashboardService = {
  async getDashboard({
    companyId,
    userId,
    role,
  }: {
    companyId: string;
    userId: string;
    role: UserRole.ADMIN | UserRole.VIEWER;
  }) {
    const quoteWhere: Prisma.QuoteWhereInput = {
      companyId,
      ...(role === UserRole.ADMIN ? {} : { createdById: userId }),
    };

    const [statusSummaries, recentQuotes] = await Promise.all([
      prisma.quote.groupBy({
        by: ["status"],
        where: quoteWhere,
        _count: { _all: true },
        _sum: { totalYear1: true },
      }),
      prisma.quote.findMany({
        where: quoteWhere,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: 5,
        select: {
          id: true,
          reference: true,
          clientName: true,
          status: true,
          totalYear1: true,
          updatedAt: true,
          sites: {
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            take: 1,
            select: { name: true },
          },
        },
      }),
    ]);

    const draftCount = getCountByStatus(statusSummaries, QuoteStatus.DRAFT);
    const sentCount = getCountByStatus(statusSummaries, QuoteStatus.SENT);
    const acceptedCount = getCountByStatus(
      statusSummaries,
      QuoteStatus.ACCEPTED,
    );

    const totalQuotes = statusSummaries.reduce(
      (total, row) => total + row._count._all,
      0,
    );
    const pipelineValue = getValueByStatus(
      statusSummaries,
      QuoteStatus.DRAFT,
    ).add(getValueByStatus(statusSummaries, QuoteStatus.SENT));
    const acceptedValue = getValueByStatus(
      statusSummaries,
      QuoteStatus.ACCEPTED,
    );

    return {
      summary: {
        totalQuotes,
        pipelineValue: pipelineValue.toFixed(2),
        acceptedValue: acceptedValue.toFixed(2),
        acceptedCount,
        pendingCount: draftCount + sentCount,
        sentCount,
        draftCount,
      },
      recentQuotes: recentQuotes.map((quote) => ({
        id: quote.id,
        reference: quote.reference,
        clientName: quote.clientName,
        siteName: quote.sites[0]?.name ?? null,
        status: quote.status,
        totalYear1: quote.totalYear1.toFixed(2),
        updatedAt: quote.updatedAt,
      })),
    };
  },
};
