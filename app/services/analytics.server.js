import prisma from "../lib/db.server";

export const trackEvent = async ({ type, amount = 0 }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let analytics = await prisma.analyticsDaily.findUnique({
    where: { date: today }
  });

  if (!analytics) {
    analytics = await prisma.analyticsDaily.create({
      data: { date: today }
    });
  }

  const updateData = {};
  if (type === 'view') updateData.views = { increment: 1 };
  if (type === 'install') updateData.installs = { increment: 1 };
  if (type === 'purchase') {
    updateData.purchases = { increment: 1 };
    updateData.revenue = { increment: amount };
  }

  if (Object.keys(updateData).length > 0) {
    await prisma.analyticsDaily.update({
      where: { id: analytics.id },
      data: updateData
    });
  }
};

export const logAudit = async ({ shop, action, details }) => {
  await prisma.auditLog.create({
    data: {
      shop,
      action,
      details
    }
  });
};
