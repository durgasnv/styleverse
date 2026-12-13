import { useLocation } from 'wouter';
import { useProducts } from '../hooks/use-catalog';
import { useStore } from '../hooks/use-store';
import { useLooks } from '../hooks/use-looks';
import { useIdentity } from '../hooks/use-identity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { PageEmpty, PageLoading } from '../components/PageState';
import { useToast } from '@/hooks/use-toast';
import { FindAlternativesModal } from '../components/FindAlternativesModal';
import { computeColorHarmonyScore } from '../lib/color-theory';
import { computeMoodMatchScore } from '../lib/mood-match';
import type { Product } from '../data/mock-data';

const PRESET_MOODS = ['confident', 'relaxed', 'bold', 'romantic'];
const SKIN_TONES = ['light', 'medium', 'dark', 'cool', 'warm'];

export default function Companion() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const lookId = searchParams.get('lookId');
  // Canvas's "Ask Companion" links here with ?items=<id,id,...> for a draft
  // that hasn't been saved as a look yet — take priority over lookId/dummy fallback.
  const itemsParam = searchParams.get('items');
  const { state, updatePrefs } = useStore();
  const { products: allProducts, isLoading } = useProducts();
  const identity = useIdentity();
  const { looks, isLoading: looksLoading } = useLooks(identity?.userId);
  const { toast } = useToast();

  const [mood, setMood] = useState(state.prefs.mood);
  const [customMood, setCustomMood] = useState(() => (PRESET_MOODS.includes(state.prefs.mood) ? '' : state.prefs.mood));
  const [weather, setWeather] = useState(state.prefs.weather);
  const [skinTone, setSkinTone] = useState(state.prefs.skinTone);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showResults, setShowResults] = useState(true);
  const [mentorTip, setMentorTip] = useState<string | null>(null);
  const [mentorTipLoading, setMentorTipLoading] = useState(false);
  const [mentorTipError, setMentorTipError] = useState<string | null>(null);
  const [mentorTipRetryToken, setMentorTipRetryToken] = useState(0);
  // originalProductId -> replacementProductId. Session-only: never persisted
  // to the saved Look or the Canvas draft. Reset whenever the look/draft
  // being analyzed changes, so a stale swap can't bleed into a new outfit.
  const [swaps, setSwaps] = useState<Record<string, string>>({});
  const [alternativesModalOpen, setAlternativesModalOpen] = useState(false);

  // If no look/items are provided, we can either prompt them to select one or just use a dummy one for the demo
  const look = lookId ? looks.find(l => l.id === lookId) : (!itemsParam ? looks[0] : undefined);

  const rawProducts = itemsParam
    ? itemsParam.split(',').filter(Boolean).map(id => allProducts.find(p => p.id === id)).filter(Boolean) as typeof allProducts
    : look
    ? look.productIds.map(id => allProducts.find(p => p.id === id)).filter(Boolean) as typeof allProducts
    : [];

  const products = rawProducts.map((p) => {
    const replacementId = swaps[p.id];
    if (!replacementId) return p;
    return allProducts.find((candidate) => candidate.id === replacementId) ?? p;
  });

  const lookName = look?.name ?? 'your Canvas look';

  const handleSwap = useCallback(
    (originalId: string, replacement: Product) => {
      setSwaps((prev) => ({ ...prev, [originalId]: replacement.id }));
      setAlternativesModalOpen(false);
      toast({ title: 'Look updated', description: `Swapped in ${replacement.name} and scored it again.` });
    },
    [toast],
  );

  const handleAnalyze = () => {
    updatePrefs({ mood, weather, skinTone });
    setIsAnalyzing(true);
    setShowResults(false);
    setTimeout(() => {
      setIsAnalyzing(false);
      setShowResults(true);
    }, 1500);
  };

  useEffect(() => {
    setSwaps({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookId, itemsParam]);

  useEffect(() => {
    if (products.length === 0) return;

    const controller = new AbortController();
    setMentorTipLoading(true);
    setMentorTipError(null);

    fetch('/api/companion/mentor-tip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        items: products.map(p => ({
          name: p.name,
          brand: p.brand,
          category: p.category,
          colors: p.colors,
          occasionTags: p.occasionTags,
        })),
        mood,
        weather,
        skinTone,
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `Request failed (${res.status})`);
        return res.json();
      })
      .then((data: { tip: string }) => setMentorTip(data.tip))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setMentorTipError(err.message || 'The style mentor is temporarily busy. Please tap Retry in a moment.');
      })
      .finally(() => setMentorTipLoading(false));

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products.map(p => p.id).join(','), mood, weather, skinTone, mentorTipRetryToken]);

  const retryMentorTip = useCallback(() => setMentorTipRetryToken(t => t + 1), []);

  // Deterministic fake scoring algorithm based on categories and selections
  const analysisData = useMemo(() => {
    if (products.length === 0) return null;

    const categories = new Set(products.map(p => p.category));
    const colors = products.flatMap(p => p.colors);
    const occasions = products.flatMap(p => p.occasionTags);
    const totalPrice = products.reduce((sum, p) => sum + p.price, 0);
    
    // Color Harmony uses real color-wheel relationships (analogous/complementary
    // vs. clashing hues) plus a seasonal-color-analysis undertone bonus — see
    // lib/color-theory.ts. The other three axes are still simple heuristics.
    let colorScore = computeColorHarmonyScore(products.map(p => p.colors), skinTone);

    let styleScore = 50 + (categories.size * 10); // More categories = better put together
    if (categories.has('Footwear')) styleScore += 10;
    if (categories.has('Accessories')) styleScore += 5;

    let occasionScore = 70;
    if (weather === 'rainy' && !occasions.includes('monsoon')) occasionScore -= 20;
    if (weather === 'sunny' && occasions.includes('summer')) occasionScore += 20;
    
    let moodScore = computeMoodMatchScore(products.map(p => p.occasionTags), products.map(p => p.colors), mood);

    // Cap at 100
    colorScore = Math.min(100, colorScore);
    styleScore = Math.min(100, styleScore);
    occasionScore = Math.min(100, occasionScore);
    moodScore = Math.min(100, moodScore);

    const overallScore = Math.round((colorScore + styleScore + occasionScore + moodScore) / 4);

    return {
      overallScore,
      radarData: [
        { subject: 'Color Harmony', A: colorScore, fullMark: 100 },
        { subject: 'Style Cohesion', A: styleScore, fullMark: 100 },
        { subject: 'Occasion Fit', A: occasionScore, fullMark: 100 },
        { subject: 'Mood Match', A: moodScore, fullMark: 100 },
        { subject: 'Completeness', A: Math.min(100, categories.size * 25), fullMark: 100 },
      ],
      missing: !categories.has('Footwear') ? 'footwear' : !categories.has('Accessories') ? 'an accessory' : null,
      priciest: [...products].sort((a,b) => b.price - a.price)[0]
    };
  }, [products, mood, weather, skinTone]);

  if (isLoading || looksLoading) return <PageLoading />;

  if (products.length === 0) {
    return (
      <PageEmpty
        title="Style Companion"
        action={
          <>
            <Button size="lg" onClick={() => setLocation('/canvas')}>Go to Canvas</Button>
            <Button size="lg" onClick={() => setLocation('/my-looks')} variant="outline">Browse My Looks</Button>
          </>
        }
      >
        Create a look in the Style Canvas, or pick a saved one, to get it scored with styling advice.
      </PageEmpty>
    );
  }

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <h1 className="page-head max-w-none">Style Companion</h1>
      <p className="lead mt-1">Scoring {lookName}</p>

      <div className="mt-8 grid items-start gap-(--gap-columns) lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div className="sheet p-5 sm:p-6">
          <div className="flex gap-2 overflow-x-auto">
            {products.map((p) => (
              <img key={p.id} src={p.images[0]} alt={p.name} title={p.name} width="72" height="96" className="aspect-[3/4] w-18 shrink-0 bg-paper-4 object-cover" />
            ))}
          </div>

          <div className="mt-6" role="group" aria-labelledby="mood-label">
            <p id="mood-label" className="font-medium">Mood</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESET_MOODS.map((m) => (
                <button key={m} type="button" aria-pressed={mood === m} className="chip capitalize" onClick={() => { setMood(m); setCustomMood(''); }}>
                  {m}
                </button>
              ))}
            </div>
            <label htmlFor="own-mood" className="mt-3 block text-sm">Or describe your own</label>
            <Input
              id="own-mood"
              type="text"
              value={customMood}
              onChange={(e) => setCustomMood(e.target.value)}
              onBlur={() => { if (customMood.trim()) setMood(customMood.trim()); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customMood.trim()) {
                  e.preventDefault();
                  setMood(customMood.trim());
                  (e.target as HTMLInputElement).blur();
                }
              }}
              className="mt-1"
            />
          </div>

          <div className="mt-6" role="group" aria-labelledby="weather-label">
            <p id="weather-label" className="font-medium">Weather</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {['sunny', 'rainy', 'cold', 'humid'].map((weatherOption) => (
                <button key={weatherOption} type="button" aria-pressed={weather === weatherOption} className="chip capitalize" onClick={() => setWeather(weatherOption)}>
                  {weatherOption}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6" role="group" aria-labelledby="tone-label">
            <p id="tone-label" className="font-medium">Skin tone</p>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {SKIN_TONES.map((tone) => (
                <button key={tone} type="button" aria-pressed={skinTone === tone} onClick={() => setSkinTone(tone)} className="group text-center">
                  <span className="block h-11 border border-ink group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-ink" style={{ background: `var(--swatch-${tone})` }} />
                  <span className="mt-1.5 block text-sm capitalize group-aria-pressed:font-medium group-aria-pressed:underline">{tone}</span>
                </button>
              ))}
            </div>
          </div>

          <Button size="lg" onClick={handleAnalyze} disabled={isAnalyzing} className="mt-7 w-full">
            {isAnalyzing ? 'Scoring…' : 'Score it again'}
          </Button>
        </div>

        <div className="sheet-lift min-h-[32rem] min-w-0 p-5 sm:p-10">
          {isAnalyzing ? (
            <p className="poster grid min-h-[28rem] place-content-center text-5xl" role="status">Scoring your look…</p>
          ) : showResults && analysisData ? (
            <>
              <div className="grid items-center gap-x-10 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                <div>
                  <p className="poster num text-[clamp(9rem,17vw,15rem)]">{analysisData.overallScore}</p>
                  <p className="text-lg font-medium">out of 100</p>
                  <p className="mt-3 max-w-[34ch]">
                    {analysisData.overallScore >= 80
                      ? 'These pieces belong together.'
                      : analysisData.overallScore >= 60
                        ? 'Solid foundation. A few tweaks would lift it.'
                        : 'A bit mismatched. The breakdown shows where.'}
                  </p>
                </div>
                <div className="min-w-0">
                  <div className="h-[260px] w-full" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" outerRadius="92%" data={analysisData.radarData}>
                        <PolarGrid stroke="var(--color-rule)" />
                        <PolarAngleAxis dataKey="subject" tick={false} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Score" dataKey="A" stroke="var(--color-ink)" strokeWidth={2} fill="var(--color-accent)" fillOpacity={0.85} isAnimationActive={false} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                  <dl className="num mt-4">
                    {analysisData.radarData.map((axis) => (
                      <div key={axis.subject} className="flex justify-between border-t border-rule-2 py-1.5">
                        <dt>{axis.subject}</dt>
                        <dd className="font-medium">{axis.A}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <section className="mt-10 border-t border-ink pt-6" aria-live="polite">
                <h2>Mentor tip</h2>
                {mentorTipLoading ? (
                  <p className="mt-3 flex items-center gap-2"><Spinner /> Your style mentor is thinking…</p>
                ) : mentorTipError ? (
                  <div className="mt-3">
                    <p>{mentorTipError}</p>
                    <Button size="sm" variant="outline" className="mt-3" onClick={retryMentorTip}>Retry</Button>
                  </div>
                ) : mentorTip ? (
                  <p className="lead mt-3">{mentorTip}</p>
                ) : null}
              </section>

              <ul className="mt-8">
                {analysisData.missing && (
                  <li className="flex flex-wrap items-center justify-between gap-4 border-t border-rule-2 py-5">
                    <div>
                      <h3>Missing {analysisData.missing}</h3>
                      <p className="mt-1">Adding {analysisData.missing} would complete this outfit.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setLocation('/search')}>Shop {analysisData.missing}</Button>
                  </li>
                )}
                {analysisData.priciest && (
                  <li className="flex flex-wrap items-center justify-between gap-4 border-t border-rule-2 py-5">
                    <div>
                      <h3>Swap the priciest piece</h3>
                      <p className="mt-1">See what else goes with it for less.</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setAlternativesModalOpen(true)}>Find alternatives</Button>
                  </li>
                )}
                <li className="flex flex-wrap items-center justify-between gap-4 border-t border-rule-2 py-5">
                  <div>
                    <h3>Enter it in a challenge</h3>
                    <p className="mt-1">Submit this look to an active fashion challenge.</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setLocation('/challenges')}>View challenges</Button>
                </li>
              </ul>
            </>
          ) : null}
        </div>
      </div>

      <FindAlternativesModal
        priciest={alternativesModalOpen ? (analysisData?.priciest ?? null) : null}
        allProducts={allProducts}
        currentOutfitIds={products.map((p) => p.id)}
        onSwap={handleSwap}
        onOpenChange={setAlternativesModalOpen}
      />
    </div>
  );
}
