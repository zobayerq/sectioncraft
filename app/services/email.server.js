import { Resend } from 'resend';

let resend;
if (process.env.RESEND_API_KEY) {
  resend = new Resend(process.env.RESEND_API_KEY);
}

export const sendPurchaseReceipt = async ({ to, shop, section }) => {
  if (!resend) {
    console.warn(`[Email Mock] No RESEND_API_KEY found. Mocking receipt to ${to} for section: ${section.name}`);
    return { success: true, messageId: `msg_mock_${Date.now()}` };
  }

  try {
    const data = await resend.emails.send({
      from: 'Section Craft <noreply@sectioncraft.com>',
      to,
      subject: `Your Receipt for ${section.name} (Section Craft)`,
      html: `
        <h1>Thank you for your purchase!</h1>
        <p>Your license for <strong>${section.name}</strong> is now active on your store (<strong>${shop}</strong>).</p>
        <p>You can add this section directly to your theme from the Section Craft app dashboard.</p>
        <p>Thanks,<br>The Section Craft Team</p>
      `
    });
    return { success: true, data };
  } catch (error) {
    console.error("Failed to send receipt:", error);
    return { success: false, error };
  }
};

export const sendUpdateNotification = async ({ to, section, version }) => {
  if (!resend) {
    console.warn(`[Email Mock] No RESEND_API_KEY found. Mocking notification to ${to} about update for ${section.name}`);
    return { success: true, messageId: `msg_mock_${Date.now()}` };
  }

  try {
    const data = await resend.emails.send({
      from: 'Section Craft Updates <updates@sectioncraft.com>',
      to,
      subject: `Update Available: ${section.name} v${version}`,
      html: `
        <h1>An update is available!</h1>
        <p>We just released version <strong>${version}</strong> for <strong>${section.name}</strong>.</p>
        <p>Check the changelog in the Section Craft app to see what's new.</p>
      `
    });
    return { success: true, data };
  } catch (error) {
    console.error("Failed to send notification:", error);
    return { success: false, error };
  }
};
