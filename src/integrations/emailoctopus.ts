import axios from 'axios';

const BASE_URL = 'https://emailoctopus.com/api/1.6';

function apiUrl(path: string) {
  return `${BASE_URL}${path}?api_key=${process.env.EMAILOCTOPUS_API_KEY}`;
}

export async function getLists() {
  const res = await axios.get(apiUrl('/lists'));
  return res.data.data;
}

export async function getSubscribers(listId?: string) {
  const id = listId ?? process.env.EMAILOCTOPUS_LIST_ID;
  const res = await axios.get(apiUrl(`/lists/${id}/contacts`));
  return res.data.data;
}

export async function getCampaigns() {
  const res = await axios.get(apiUrl('/campaigns'));
  return res.data.data;
}

export async function createCampaign(params: {
  name: string;
  subject: string;
  fromName: string;
  fromEmailAddress: string;
  htmlContent: string;
  plainTextContent: string;
}) {
  const res = await axios.post(apiUrl('/campaigns'), {
    api_key: process.env.EMAILOCTOPUS_API_KEY,
    status: 'DRAFT',
    name: params.name,
    subject: params.subject,
    from: {
      name: params.fromName,
      email_address: params.fromEmailAddress,
    },
    content: {
      html: params.htmlContent,
      text: params.plainTextContent,
    },
  });
  return res.data;
}

export async function sendCampaign(campaignId: string, listId?: string) {
  const id = listId ?? process.env.EMAILOCTOPUS_LIST_ID;
  const res = await axios.put(apiUrl(`/campaigns/${campaignId}`), {
    api_key: process.env.EMAILOCTOPUS_API_KEY,
    status: 'SENDING',
    to: [{ type: 'LIST', list: { id } }],
    scheduled_at: new Date().toISOString(),
  });
  return res.data;
}
