export function checkpointInfoPath(routeId: string, checkpointId: string): string {
  const query = new URLSearchParams({ checkpoint: checkpointId, info: '1' });
  return `/descubrams/passaporte/${encodeURIComponent(routeId)}?${query}`;
}

export function checkpointInfoUrl(routeId: string, checkpointId: string): string {
  // Physical signs must not point to a temporary preview or local development host.
  return new URL(checkpointInfoPath(routeId, checkpointId), 'https://descubrams.com').href;
}