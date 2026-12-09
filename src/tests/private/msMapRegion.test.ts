import { describe, expect, it } from 'vitest';
import { resolvePathRegion } from '@/components/map/msMapRegion';

describe('MS map region detection', () => {
  it.each([
    ['D1B21B', 'pantanal'], ['84A24B', 'rota-cerrado-pantanal'],
    ['D84642', 'costa-leste'], ['76448E', 'campo-grande-ipes'],
    ['B1B2D4', 'celeiro-ms'], ['81C7D1', 'bonito-serra-bodoquena'],
    ['77694D', 'caminhos-fronteira'], ['118DC2', 'vale-das-aguas'],
    ['E0511F', 'caminhos-natureza-cone-sul'],
  ])('maps %s to %s', (fill, slug) => {
    expect(resolvePathRegion(fill, { y: 400, height: 100 })).toBe(slug);
  });
  it('distinguishes southern purple paths by their vertical center', () => {
    expect(resolvePathRegion('76448E', { y: 700, height: 100 })).toBe('celeiro-ms');
  });
  it('does not assign paths spanning neighboring regions', () => {
    expect(resolvePathRegion('BEAFC9', { y: 400, height: 500 })).toBeNull();
  });
});