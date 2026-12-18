import { NextRequest, NextResponse } from 'next/server';
import { isServerAuthenticated } from '@/lib/server-auth';
import { readPortalState, writePortalState } from '@/lib/indicators-store';
import { IndicatorItem, SyncConfig } from '@/types/indicator';

export async function GET() {
  const { state, backend } = await readPortalState();
  return NextResponse.json({ ...state, backend });
}

export async function POST(req: NextRequest) {
  if (!(await isServerAuthenticated())) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      indicators?: IndicatorItem[];
      syncConfig?: SyncConfig;
    };
    if (!Array.isArray(body.indicators) || !body.syncConfig) {
      return NextResponse.json(
        { error: 'Dữ liệu lưu không hợp lệ' },
        { status: 400 }
      );
    }
    const result = await writePortalState({
      indicators: body.indicators,
      syncConfig: body.syncConfig,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: 'Lỗi khi lưu dữ liệu lên server' },
      { status: 500 }
    );
  }
}
