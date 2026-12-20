import { initBotId } from 'botid/client/core';

// Every route here must also call isBot() from lib/bots.js, and the other way round.
initBotId({
  protect: [
    { path: '/api/enquiry', method: 'POST' },
    { path: '/api/subscribe', method: 'POST' },
    { path: '/admin/login', method: 'POST' },
  ],
});
