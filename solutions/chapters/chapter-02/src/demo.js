import { listPublicArticlePreviews } from './articles.js';
import { listPublicEvents } from './events.js';

try {
  console.log(JSON.stringify({ articles: await listPublicArticlePreviews(), events: listPublicEvents() }, null, 2));
} catch (error) {
  console.error('Could not build previews:', error.message);
  process.exitCode = 1;
}
