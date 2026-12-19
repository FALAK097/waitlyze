import prisma from "@/lib/prisma";

import { createWorkspaceEmailSender } from "./customer-email-sender.mjs";

export function createTransactionalEmailSender({ db = prisma } = {}) {
  return createWorkspaceEmailSender({ db });
}
