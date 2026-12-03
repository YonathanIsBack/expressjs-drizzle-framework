import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const allowedHosts = process.env.CORS_ALLOWED_HOSTS || '*';

const corsConfiguration: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (allowedHosts === '*') {
      callback(null, true);
    } else {
      const origins = allowedHosts.split(',').map((host) => host.trim());
      if (!origin || origins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
};

export const corsMiddleware = cors(corsConfiguration);
