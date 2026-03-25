import { pushFile } from '../../integrations/github';

export async function execute(payload: {
  request: { type: string; topic: string };
  content: string;
  fileName: string;
  githubPath: string;
}) {
  await pushFile({
    path: payload.githubPath,
    content: payload.content,
    message: `feat(content): add ${payload.request.type} - ${payload.request.topic}`,
  });
  console.log(`Pushed ${payload.fileName} to GitHub.`);
}
