import { NextResponse } from 'next/server';
import { listFiles, deleteFile } from '@/lib/r2';

/**
 * GET /api/files
 * List all CSV files from R2 bucket
 */
export async function GET() {
  try {
    console.log('Listing files from bucket:', process.env.R2_BUCKET_NAME);
    const files = await listFiles();
    console.log('Files found:', files.length);
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Failed to list files:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to list files', details: errorMessage },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/files?key=filename.csv
 * Delete a file from R2 bucket
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key');

    if (!key) {
      return NextResponse.json(
        { error: 'File key is required' },
        { status: 400 }
      );
    }

    await deleteFile(key);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}
