import { enrichPromptWithSkills } from "@/lib/match-photo-skill";
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id') || '113';
    const recipesDir = path.resolve(process.cwd(), '..', '.skills', 'code-to-video-cpp', 'library', 'recipes');

    if (!fs.existsSync(recipesDir)) {
      return NextResponse.json({ error: 'Folder recipes tidak ditemukan', path: recipesDir }, { status: 404 });
    }

    if (searchParams.get('list') === '1') {
      const files = fs.readdirSync(recipesDir)
        .filter((f) => f.endsWith('.json'))
        .slice(0, 30)
        .map((f) => f.replace('.json', ''));
      return NextResponse.json({ count: files.length, recipes: files });
    }

    const filePath = path.join(recipesDir, `${id}.json`);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: `Resep ${id}.json tidak ditemukan` }, { status: 404 });
    }

    const raw = fs.readFileSync(filePath, 'utf-8');
    return NextResponse.json({ id, recipe: JSON.parse(raw) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membaca resep';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
