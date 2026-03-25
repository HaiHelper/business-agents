import { scheduleFacebookPost, scheduleInstagramPost } from '../../integrations/meta';

export async function execute(payload: {
  platform: 'facebook' | 'instagram' | 'both';
  caption: string;
  hashtags: string[];
  scheduledFor: string;
  type: string;
}) {
  const fullCaption = `${payload.caption}\n\n${payload.hashtags.join(' ')}`;
  const scheduledTime = new Date(payload.scheduledFor);

  if (payload.platform === 'facebook' || payload.platform === 'both') {
    await scheduleFacebookPost({ message: fullCaption, scheduledTime });
    console.log('Posted to Facebook.');
  }

  if (payload.platform === 'instagram' || payload.platform === 'both') {
    // Instagram requires an image URL — log for manual action if not provided
    console.log('Instagram post queued — attach image URL and post manually or via Canva export.');
  }
}
