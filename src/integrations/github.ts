import axios from 'axios';

const BASE_URL = 'https://api.github.com';

function headers() {
  return {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
  };
}

const owner = () => process.env.GITHUB_OWNER ?? 'HaiHelper';
const repo = () => process.env.GITHUB_REPO ?? 'business-agents';

export async function pushFile(params: {
  path: string;
  content: string;
  message: string;
  branch?: string;
}) {
  const branch = params.branch ?? 'main';
  const encoded = Buffer.from(params.content).toString('base64');

  // Check if file exists to get SHA
  let sha: string | undefined;
  try {
    const existing = await axios.get(
      `${BASE_URL}/repos/${owner()}/${repo()}/contents/${params.path}`,
      { headers: headers(), params: { ref: branch } }
    );
    sha = existing.data.sha;
  } catch {
    // File doesn't exist yet — that's fine
  }

  const res = await axios.put(
    `${BASE_URL}/repos/${owner()}/${repo()}/contents/${params.path}`,
    { message: params.message, content: encoded, branch, ...(sha && { sha }) },
    { headers: headers() }
  );
  return res.data;
}

export async function createIssue(params: { title: string; body: string; labels?: string[] }) {
  const res = await axios.post(
    `${BASE_URL}/repos/${owner()}/${repo()}/issues`,
    { title: params.title, body: params.body, labels: params.labels ?? [] },
    { headers: headers() }
  );
  return res.data;
}

export async function listRepoFiles(path = '') {
  const res = await axios.get(
    `${BASE_URL}/repos/${owner()}/${repo()}/contents/${path}`,
    { headers: headers() }
  );
  return res.data;
}
