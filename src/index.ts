import express from 'express';
import path from 'path';
import { corsMiddleware } from './configurations/CorsConfiguration';
import routes from './routes/index.routes';
import openApiV1Routes from './routes/open-api/v1';

const app = express();
app.use(corsMiddleware);
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/v1', openApiV1Routes);

routes(app);
const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

export default app;
