import { createApp, analytics, genie, server } from '@databricks/appkit';

createApp({
  plugins: [
    analytics(),
    genie({
      spaces: {
        parc: process.env.DATABRICKS_GENIE_SPACE_ID ?? '',
      },
      // Genie can take a while on a cold warehouse; give it room before giving up.
      timeout: 300_000,
    }),
    server(),
  ],
}).catch(console.error);
