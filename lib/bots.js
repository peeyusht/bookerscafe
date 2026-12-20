import 'server-only';
import { checkBotId } from 'botid/server';

// Vercel BotID works only on Vercel. If the check itself fails, let the visitor
// through: a missed bot costs less than a lost enquiry.
export async function isBot() {
  if (!process.env.VERCEL) return false;
  try {
    return (await checkBotId()).isBot;
  } catch (err) {
    console.error('Bot check failed:', err.name);
    return false;
  }
}
export const BOT_ERROR = 'We couldn’t verify your browser. Please reload the page and try again.';
