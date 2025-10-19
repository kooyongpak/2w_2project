import { Hono } from 'hono';
import { errorBoundary } from '@/backend/middleware/error';
import { withAppContext } from '@/backend/middleware/context';
import { withSupabase } from '@/backend/middleware/supabase';
import { registerExampleRoutes } from '@/features/example/backend/route';
import { registerSignupRoutes } from '@/features/signup/backend/route';
import { registerLoginRoutes } from '@/features/login/backend/route';
import { registerUserRoutes } from '@/features/user/backend/route';
import { registerChatRoomRoutes } from '@/features/chat-room/backend/route';
import { registerMessageRoutes } from '@/features/message/backend/route';
import type { AppEnv } from '@/backend/hono/context';

let singletonApp: Hono<AppEnv> | null = null;

export const createHonoApp = () => {
  if (singletonApp) {
    return singletonApp;
  }

  const app = new Hono<AppEnv>({ strict: false });

  app.use('*', errorBoundary());
  app.use('*', withAppContext());
  app.use('*', withSupabase());

  // Create basePath app for /api
  const api = new Hono<AppEnv>();

  // Debug route to verify Hono is working
  api.get('/health', (c) => {
    return c.json({ status: 'ok', message: 'Hono app is running' });
  });

  registerExampleRoutes(api);
  registerSignupRoutes(api);
  registerLoginRoutes(api);
  registerUserRoutes(api);
  registerChatRoomRoutes(api);
  registerMessageRoutes(api);

  // Mount api routes under /api
  app.route('/api', api);

  // Log all registered routes
  console.log('Registered Hono routes:');
  app.routes.forEach((route) => {
    console.log(`  ${route.method} ${route.path}`);
  });

  singletonApp = app;

  return app;
};
