import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TouristRegion2025 } from '@/data/touristRegions2025';
import { useTouristRegions } from '@/hooks/useTouristRegions';
import { annotateSvgRegions, highlightSvgRegion } from './msMapRegion';
import { useTranslation } from 'react-i18next';

interface MSInteractiveMapProps {
  onRegionClick: (region: TouristRegion2025) => void;
  onRegionHover?: (region: TouristRegion2025 | null) => void;
  selectedRegion?: string | null;
  className?: string;
}

const MSInteractiveMap: React.FC<MSInteractiveMapProps> = ({
  onRegionClick,
  onRegionHover,
  selectedRegion,
  className = '',
}) => {
  const { t } = useTranslation('public');
  const { regions: touristRegions } = useTouristRegions();
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onRegionClick, onRegionHover, touristRegions });
  callbacksRef.current = { onRegionClick, onRegionHover, touristRegions };

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);

    fetch('/images/mapa-ms-regioes.svg')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((content) => {
        if (!active) return;
        if (!content.trim()) throw new Error('SVG vazio');
        setSvgContent(content);
      })
      .catch((error) => {
        console.error('Erro ao carregar o mapa interativo:', error);
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const regionFromTarget = useCallback((target: EventTarget | null): TouristRegion2025 | undefined => {
    if (!(target instanceof Element)) return undefined;
    const slug = target.closest<SVGPathElement>('path[data-region]')?.dataset.region;
    return slug ? callbacksRef.current.touristRegions.find((region) => region.slug === slug) : undefined;
  }, []);

  useLayoutEffect(() => {
    const svg = containerRef.current?.querySelector('svg');
    if (!svgContent || !svg || touristRegions.length === 0) return;

    annotateSvgRegions(svg);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.display = 'block';
    svg.style.maxHeight = '850px';

    const handleClick = (event: MouseEvent) => {
      const region = regionFromTarget(event.target);
      if (!region) return;
      event.stopPropagation();
      setHoveredRegion(null);
      callbacksRef.current.onRegionClick(region);
    };

    const handleMouseOver = (event: MouseEvent) => {
      const region = regionFromTarget(event.target);
      if (!region) return;
      setHoveredRegion(region.slug);
      callbacksRef.current.onRegionHover?.(region);
    };

    const handleMouseOut = (event: MouseEvent) => {
      if (event.relatedTarget instanceof Node && svg.contains(event.relatedTarget)) {
        const nextRegion = regionFromTarget(event.relatedTarget);
        if (nextRegion) return;
      }
      setHoveredRegion(null);
      callbacksRef.current.onRegionHover?.(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const region = regionFromTarget(event.target);
      if (!region) return;
      event.preventDefault();
      callbacksRef.current.onRegionClick(region);
    };

    const handleFocus = (event: FocusEvent) => {
      const region = regionFromTarget(event.target);
      if (!region) return;
      setHoveredRegion(region.slug);
      callbacksRef.current.onRegionHover?.(region);
    };
    const handleBlur = () => {
      setHoveredRegion(null);
      callbacksRef.current.onRegionHover?.(null);
    };

    svg.querySelectorAll<SVGPathElement>('path[data-region]').forEach((path) => {
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'button');
      const region = touristRegions.find((item) => item.slug === path.dataset.region);
      if (region) path.setAttribute('aria-label', `${t('regions.explore')}: ${region.name}`);
    });

    svg.addEventListener('click', handleClick);
    svg.addEventListener('mouseover', handleMouseOver);
    svg.addEventListener('mouseout', handleMouseOut);
    svg.addEventListener('keydown', handleKeyDown);
    svg.addEventListener('focusin', handleFocus);
    svg.addEventListener('focusout', handleBlur);

    return () => {
      svg.removeEventListener('click', handleClick);
      svg.removeEventListener('mouseover', handleMouseOver);
      svg.removeEventListener('mouseout', handleMouseOut);
      svg.removeEventListener('keydown', handleKeyDown);
      svg.removeEventListener('focusin', handleFocus);
      svg.removeEventListener('focusout', handleBlur);
    };
  }, [svgContent, touristRegions, regionFromTarget, t]);

  const activeSlug = hoveredRegion || selectedRegion || null;

  useEffect(() => {
    const svg = containerRef.current?.querySelector('svg');
    if (svg) highlightSvgRegion(svg, activeSlug);
  }, [activeSlug, svgContent, touristRegions]);

  const activeRegion = activeSlug ? touristRegions.find((region) => region.slug === activeSlug) : null;

  return (
    <div className={`relative ${className}`}>
      <div className="relative h-full min-h-[400px] w-full">
        {svgContent && (
          <div
            ref={containerRef}
            className="h-full max-h-[850px] w-full"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        )}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-gray-50">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-ms-primary-blue border-t-transparent" />
              <p className="mt-4 text-sm text-gray-600">{t('regions.mapLoading')}</p>
            </div>
          </div>
        )}
        {loadError && !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-6 text-center">
            <p className="font-medium text-gray-600">{t('regions.mapError')}</p>
          </div>
        )}
      </div>

      {activeRegion && !selectedRegion && (
        <div className="pointer-events-none absolute right-4 top-4 z-20 rounded-lg border-l-4 border-ms-primary-blue bg-white px-4 py-3 shadow-xl">
          <p className="font-bold text-gray-800">{activeRegion.name}</p>
          <p className="mt-1 text-xs text-gray-500">{t('regions.explore')}</p>
        </div>
      )}
    </div>
  );
};

export default MSInteractiveMap;
