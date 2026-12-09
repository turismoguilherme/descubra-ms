import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Loader2, MapPin, Phone, Stamp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import UniversalLayout from '@/components/layout/UniversalLayout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import type { CheckpointRecord } from '@/components/admin/passport/checkpoints/checkpointTypes';

// Explicit allowlist excludes validation secrets and partner details from this public page.
const PUBLIC_FIELDS = 'id,route_id,name,name_en,name_es,description,description_en,description_es,history,history_en,history_es,address,opening_hours,phone,website_url,instagram_url,video_url,image_url';
interface Props { routeId: string; checkpointId: string }
type PublicCheckpoint = Pick<CheckpointRecord, 'id' | 'route_id' | 'name' | 'name_en' | 'name_es' | 'description' | 'description_en' | 'description_es' | 'history' | 'history_en' | 'history_es' | 'address' | 'opening_hours' | 'phone' | 'website_url' | 'instagram_url' | 'video_url' | 'image_url'>;

function safeWebUrl(value?: string | null): string | null {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
  catch { return null; }
}

export default function CheckpointPublicInfo({ routeId, checkpointId }: Props) {
  const { t, i18n } = useTranslation('public');
  const [checkpoint, setCheckpoint] = useState<PublicCheckpoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    setCheckpoint(null);
    void supabase.from('route_checkpoints').select(PUBLIC_FIELDS)
      .eq('id', checkpointId).eq('route_id', routeId).eq('is_active', true).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setFailed(Boolean(error));
        setCheckpoint(error ? null : data as PublicCheckpoint | null);
        setLoading(false);
      });
    return () => { active = false; };
  }, [routeId, checkpointId]);

  const language = i18n.language.split('-')[0];
  const name = (language === 'en' ? checkpoint?.name_en : language === 'es' ? checkpoint?.name_es : null) || checkpoint?.name;
  const description = (language === 'en' ? checkpoint?.description_en : language === 'es' ? checkpoint?.description_es : null) || checkpoint?.description;
  const history = (language === 'en' ? checkpoint?.history_en : language === 'es' ? checkpoint?.history_es : null) || checkpoint?.history;
  const links = [
    { label: t('checkpoint.website'), href: safeWebUrl(checkpoint?.website_url) },
    { label: 'Instagram', href: safeWebUrl(checkpoint?.instagram_url) },
    { label: t('checkpoint.video'), href: safeWebUrl(checkpoint?.video_url) },
  ].filter((link) => link.href);

  return (
    <UniversalLayout>
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <p className="mb-4 text-sm font-medium text-muted-foreground">{t('checkpoint.passport')}</p>
        {loading ? <div role="status" className="flex items-center gap-2 py-12"><Loader2 className="h-5 w-5 animate-spin" />{t('checkpoint.loading')}</div> : checkpoint ? (
          <article className="space-y-6">
            <h1 className="break-words text-3xl font-bold">{name}</h1>
            {checkpoint.image_url && <img src={checkpoint.image_url} alt={name || ''} className="aspect-[16/9] w-full rounded-lg object-cover" />}
            {description && <p className="whitespace-pre-wrap leading-relaxed">{description}</p>}
            {history && <section className="space-y-3 border-t pt-6"><h2 className="text-xl font-semibold">{t('checkpoint.history')}</h2><p className="whitespace-pre-wrap leading-relaxed">{history}</p></section>}
            <div className="space-y-3 border-t pt-6 text-sm text-muted-foreground">
              {checkpoint.address && <p className="flex gap-2"><MapPin className="h-4 w-4 shrink-0" />{checkpoint.address}</p>}
              {checkpoint.opening_hours && <p className="flex gap-2"><Clock className="h-4 w-4 shrink-0" />{checkpoint.opening_hours}</p>}
              {checkpoint.phone && <p className="flex gap-2"><Phone className="h-4 w-4 shrink-0" />{checkpoint.phone}</p>}
            </div>
            {links.length > 0 && <div className="flex flex-wrap gap-2">{links.map((link) => <Button key={link.label} variant="outline" asChild><a href={link.href || undefined} target="_blank" rel="noopener noreferrer">{link.label}</a></Button>)}</div>}
            <Button asChild><Link to={`/descubrams/passaporte/${encodeURIComponent(routeId)}`}><Stamp className="mr-2 h-4 w-4" />{t('checkpoint.open')}</Link></Button>
          </article>
        ) : <div className="space-y-4 py-12"><h1 className="text-2xl font-semibold">{t(failed ? 'checkpoint.error' : 'checkpoint.unavailable')}</h1><Button variant="outline" asChild><Link to="/descubrams/passaporte">{t('checkpoint.back')}</Link></Button></div>}
      </main>
    </UniversalLayout>
  );
}