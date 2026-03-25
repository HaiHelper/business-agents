import { createCampaign, sendCampaign } from '../../integrations/emailoctopus';

export async function execute(payload: {
  name: string;
  subject: string;
  htmlContent: string;
  plainTextContent: string;
  fromName: string;
  fromEmail: string;
}) {
  const campaign = await createCampaign({
    name: payload.name,
    subject: payload.subject,
    fromName: payload.fromName,
    fromEmailAddress: payload.fromEmail,
    htmlContent: payload.htmlContent,
    plainTextContent: payload.plainTextContent,
  });

  console.log(`Created campaign ${campaign.id} — sending...`);
  await sendCampaign(campaign.id);
  console.log(`Campaign sent via EmailOctopus.`);
}
