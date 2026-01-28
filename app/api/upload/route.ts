import { NextResponse } from 'next/server';
import { uploadFile } from '@/lib/r2';

/**
 * POST /api/upload
 * Upload a CSV file to R2 bucket
 */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type
    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Only CSV files are allowed' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate safe filename (remove special characters, keep only alphanumeric and underscores)
    const safeName = file.name
      .replace(/\.csv$/i, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .toLowerCase();
    const key = `${safeName}.csv`;

    // Upload to R2
    const uploadedFile = await uploadFile(key, buffer, 'text/csv');

    return NextResponse.json({
      success: true,
      file: uploadedFile,
    });
  } catch (error) {
    console.error('Failed to upload file:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}
