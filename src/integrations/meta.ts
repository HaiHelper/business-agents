import axios from 'axios';

const GRAPH_URL = 'https://graph.facebook.com/v19.0';

function token() {
  return process.env.META_ACCESS_TOKEN;
}

// ── Facebook ──────────────────────────────────────────────────────────────────

export async function getFacebookPageInfo() {
  const res = await axios.get(`${GRAPH_URL}/${process.env.META_PAGE_ID}`, {
    params: { access_token: token(), fields: 'name,fan_count,followers_count' },
  });
  return res.data;
}

export async function scheduleFacebookPost(params: {
  message: string;
  scheduledTime?: Date;
  imageUrl?: string;
}) {
  const scheduledUnix = params.scheduledTime
    ? Math.floor(params.scheduledTime.getTime() / 1000)
    : undefined;

  const payload: Record<string, unknown> = {
    message: params.message,
    access_token: token(),
    published: !scheduledUnix,
    ...(scheduledUnix && { scheduled_publish_time: scheduledUnix }),
  };

  if (params.imageUrl) {
    payload.url = params.imageUrl;
    const res = await axios.post(`${GRAPH_URL}/${process.env.META_PAGE_ID}/photos`, payload);
    return res.data;
  }

  const res = await axios.post(`${GRAPH_URL}/${process.env.META_PAGE_ID}/feed`, payload);
  return res.data;
}

export async function getPageInsights(metric = 'page_impressions,page_engaged_users') {
  const res = await axios.get(`${GRAPH_URL}/${process.env.META_PAGE_ID}/insights`, {
    params: {
      access_token: token(),
      metric,
      period: 'day',
    },
  });
  return res.data.data;
}

// ── Instagram ─────────────────────────────────────────────────────────────────

export async function scheduleInstagramPost(params: {
  imageUrl: string;
  caption: string;
}) {
  // Step 1: Create media container
  const containerRes = await axios.post(
    `${GRAPH_URL}/${process.env.META_IG_USER_ID}/media`,
    null,
    {
      params: {
        access_token: token(),
        image_url: params.imageUrl,
        caption: params.caption,
      },
    }
  );

  // Step 2: Publish
  const publishRes = await axios.post(
    `${GRAPH_URL}/${process.env.META_IG_USER_ID}/media_publish`,
    null,
    {
      params: {
        access_token: token(),
        creation_id: containerRes.data.id,
      },
    }
  );
  return publishRes.data;
}

export async function getInstagramInsights() {
  const res = await axios.get(`${GRAPH_URL}/${process.env.META_IG_USER_ID}/insights`, {
    params: {
      access_token: token(),
      metric: 'impressions,reach,profile_views',
      period: 'day',
    },
  });
  return res.data.data;
}
