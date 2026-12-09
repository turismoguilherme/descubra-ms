import { describe, expect, it } from 'vitest';
import { createEmptyCheckpoint } from '@/components/admin/passport/checkpoints/checkpointTypes';
import { validateCheckpointForm } from '@/components/admin/passport/checkpoints/checkpointValidation';
import { checkpointInfoUrl } from '@/lib/checkpointLinks';

describe('Checkpoint validation is preserved by the new editor', () => {
  const base = { ...createEmptyCheckpoint(), name: 'Atrativo de teste' };
  it('requires coordinates in GPS mode', () => {
    expect(validateCheckpointForm({ ...base, validation_mode: 'geofence' })).not.toBeNull();
    expect(validateCheckpointForm({ ...base, validation_mode: 'geofence', latitude: -20.46, longitude: -54.62 })).toBeNull();
  });
  it('requires both partner and code in code mode without requiring GPS', () => {
    expect(validateCheckpointForm({ ...base, validation_mode: 'code', partner_id: 'partner' })).not.toBeNull();
    expect(validateCheckpointForm({ ...base, validation_mode: 'code', partner_code: 'MS-4281' })).not.toBeNull();
    expect(validateCheckpointForm({ ...base, validation_mode: 'code', partner_id: 'partner', partner_code: 'MS-4281' })).toBeNull();
  });
  it('requires both GPS and partner code in mixed mode', () => {
    const mixed = { ...base, validation_mode: 'mixed' as const, partner_id: 'partner', partner_code: 'MS-4281' };
    expect(validateCheckpointForm(mixed)).not.toBeNull();
    expect(validateCheckpointForm({ ...mixed, latitude: -20.46, longitude: -54.62, partner_code: '' })).not.toBeNull();
    expect(validateCheckpointForm({ ...mixed, latitude: -20.46, longitude: -54.62 })).toBeNull();
  });
  it('never encodes the partner validation code in the public QR link', () => {
    const url = new URL(checkpointInfoUrl('route-id', 'checkpoint-id'));
    expect(url.origin).toBe('https://descubrams.com');
    expect(url.pathname).toBe('/descubrams/passaporte/route-id');
    expect([...url.searchParams.entries()]).toEqual([['checkpoint', 'checkpoint-id'], ['info', '1']]);
  });
});