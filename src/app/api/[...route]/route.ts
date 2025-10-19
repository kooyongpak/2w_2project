import { createHonoApp } from '@/backend/hono/app';
import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';

const app = createHonoApp();

export async function GET(req: NextRequest) {
  return app.fetch(req);
}

export async function POST(req: NextRequest) {
  return app.fetch(req);
}

export async function PUT(req: NextRequest) {
  return app.fetch(req);
}

export async function PATCH(req: NextRequest) {
  return app.fetch(req);
}

export async function DELETE(req: NextRequest) {
  return app.fetch(req);
}

export async function OPTIONS(req: NextRequest) {
  return app.fetch(req);
}
