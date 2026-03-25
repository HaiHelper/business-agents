import axios from 'axios';

const BASE_URL = 'https://api.canva.com/rest/v1';

function headers() {
  return { Authorization: `Bearer ${process.env.CANVA_ACCESS_TOKEN}` };
}

export async function listDesigns() {
  const res = await axios.get(`${BASE_URL}/designs`, { headers: headers() });
  return res.data.items;
}

export async function createDesignFromTemplate(params: {
  templateId: string;
  title: string;
}) {
  const res = await axios.post(
    `${BASE_URL}/designs`,
    { asset_id: params.templateId, title: params.title },
    { headers: headers() }
  );
  return res.data;
}

export async function exportDesign(designId: string, format: 'PNG' | 'JPG' | 'PDF' = 'PNG') {
  // Step 1: Create export job
  const jobRes = await axios.post(
    `${BASE_URL}/exports`,
    { design_id: designId, format: { type: format } },
    { headers: headers() }
  );

  const jobId = jobRes.data.job.id;

  // Step 2: Poll for completion
  for (let i = 0; i < 10; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const pollRes = await axios.get(`${BASE_URL}/exports/${jobId}`, { headers: headers() });
    if (pollRes.data.job.status === 'success') {
      return pollRes.data.job.urls;
    }
  }
  throw new Error('Canva export timed out');
}

export async function getBrandKit() {
  const res = await axios.get(`${BASE_URL}/brand-templates`, { headers: headers() });
  return res.data.items;
}
