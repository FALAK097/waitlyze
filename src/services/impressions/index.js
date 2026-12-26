import { isUniqueConstraintError } from "@/lib/db/sqlite-helpers.mjs";
import prisma from "@/lib/prisma";

export const createImpression = async (data) => {
  // Remove waitListId from data and attach it via the relation below.
  const finalData = Object.fromEntries(
    Object.entries(data).filter(([key]) => key !== "waitListId"),
  );

  try {
    const impression = await prisma.impression.create({
      data: {
        ...finalData,
        waitList: {
          connect: { id: data.waitListId },
        },
      },
    });
    return impression;
  } catch (error) {
    // A concurrent request (double-fired tracker, retry) may win the insert
    // race; the unique [waitListId, uniqueUserId] pair makes this idempotent.
    if (!isUniqueConstraintError(error)) throw error;
    const existingImpression = await prisma.impression.findUnique({
      where: {
        waitListId_uniqueUserId: {
          waitListId: data.waitListId,
          uniqueUserId: data.uniqueUserId,
        },
      },
    });
    if (existingImpression) return existingImpression;
    throw error;
  }
};
