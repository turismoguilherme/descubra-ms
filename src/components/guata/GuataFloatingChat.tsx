import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Maximize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useGuataAvatar } from '@/hooks/useGuataAvatar';
import GuataExperience from './GuataExperience';

export default function GuataFloatingChat() {
  const { t } = useTranslation('public');
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const avatarUrl = useGuataAvatar();
  const [teaser, setTeaser] = useState<'hidden' | 'message'>('hidden');
  const location = useLocation();
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => panel.current?.querySelector<HTMLInputElement>('textarea, input:not([type=file])')?.focus(), 100);
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); launcher.current?.focus(); } };
    window.addEventListener('keydown', escape);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', escape); };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTeaser('hidden');
      return;
    }
    setTeaser('hidden');
    const show = window.setTimeout(() => setTeaser('message'), 2800);
    const hide = window.setTimeout(() => setTeaser('hidden'), 10000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [open, location.pathname]);

  if (location.pathname.includes('/guata') || location.pathname.endsWith('/chatguata')) return null;

  const tip = location.pathname.includes('passaport') || location.pathname.includes('passaporte')
    ? 'passport' : location.pathname.includes('eventos') ? 'events'
      : /destinos|regioes/.test(location.pathname) ? 'regions' : 'default';

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div ref={panel} role="dialog" aria-label={t('guata.dialog')} className="w-[min(400px,calc(100vw-2rem))] h-[min(580px,calc(100dvh-9rem))] rounded-lg overflow-hidden shadow-xl bg-ms-primary-blue flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 bg-ms-primary-blue text-primary-foreground">
            <span className="font-semibold">{t('guata.talk')}</span>
            <div className="flex gap-1">
              <Button asChild variant="ghost" size="icon" title={t('guata.open')}><Link to="/descubrams/guata" aria-label={t('guata.open')}><Maximize2 className="h-4 w-4" /></Link></Button>
              <Button variant="ghost" size="icon" title={t('guata.close')} aria-label={t('guata.close')} onClick={() => { setOpen(false); launcher.current?.focus(); }}><X className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="flex-1 min-h-0"><GuataExperience compact /></div>
        </div>
      )}
      <AnimatePresence>
        {!open && teaser !== 'hidden' && <motion.div initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          <Button variant="secondary" onClick={() => setOpen(true)} className="max-w-[15rem] h-auto whitespace-normal rounded-lg px-3 py-2 text-left text-sm leading-snug shadow-lg">
            {t(`guata.tip.${tip}`)}
          </Button>
        </motion.div>}
      </AnimatePresence>
      <motion.div initial={reduceMotion ? false : { x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: reduceMotion ? 0 : 0.7 }}>
        <motion.div animate={!reduceMotion && !open ? { y: [0, -2, 0], scale: [1, 1.035, 1] } : { y: 0, scale: 1 }} transition={{ duration: 4, repeat: !reduceMotion && !open ? Infinity : 0, ease: 'easeInOut' }}>
          <Button ref={launcher} onClick={() => setOpen(value => !value)} aria-label={t(open ? 'guata.closeLauncher' : 'guata.launch')} aria-expanded={open} title={t('guata.launch')} className="h-14 w-14 p-0 rounded-full border-2 border-background shadow-lg overflow-hidden">
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}
