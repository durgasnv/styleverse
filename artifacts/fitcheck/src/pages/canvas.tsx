import { useState, useRef, useEffect, useMemo } from 'react';
import type { Product } from '../data/mock-data';
import { useProducts } from '../hooks/use-catalog';
import { useStore } from '../hooks/use-store';
import { useLocation, useSearch } from 'wouter';
import { useTryOn, MAX_TRYON_GARMENTS, type RecentTryOnResult } from '../hooks/use-tryon';
import { subcategoryToRegion } from '../lib/garment-region';
import { PRESET_MODELS } from '../data/preset-models';
import { fileToResizedDataUrl } from '../lib/image-utils';
import { Button } from '@/components/ui/button';
import { X, ChevronsLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { createVotingRoom } from '../lib/voting-api';
import { useIdentity } from '../hooks/use-identity';
import { useSaveLook } from '../hooks/use-looks';

interface CanvasItem {
  id: string; // unique ID for this instance on canvas
  product: Product;
  x: number;
  y: number;
  z: number;
}

type StudioMode = 'canvas' | 'tryon';

// Size of a piece on the board, frame included. Used to keep pieces inside it.
const PIECE_W = 120;
const PIECE_H = 156;
const PIECE_GAP = 12;

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, Math.max(0, max)));

function downloadImage(dataUrl: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'try-on.png';
  a.click();
}

export default function Canvas() {
  const { addToBag } = useStore();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  const { products: allProducts } = useProducts();
  const identity = useIdentity();
  const saveLook = useSaveLook(identity?.userId);
  const {
    baseImage,
    resultImage,
    fitNote,
    isGenerating,
    generateError,
    recentResults,
    imgRef: tryOnImgRef,
    selectPresetModel,
    selectUploadedPhoto,
    generateTryOn,
    resetBaseImage,
  } = useTryOn();

  const [items, setItems] = useState<CanvasItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSubcategory, setActiveSubcategory] = useState('All');
  // Driven by the URL (not local state) so the page's existing Back button
  // (plain browser history) naturally exits try-on mode back to the canvas —
  // entering try-on pushes a history entry instead of a separate toggle.
  const mode: StudioMode = new URLSearchParams(search).get('tryon') === '1' ? 'tryon' : 'canvas';
  const [tryOnImgAspect, setTryOnImgAspect] = useState<number | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const tryOnFileInputRef = useRef<HTMLInputElement>(null);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null); // catalog product id
  const [highestZ, setHighestZ] = useState(1);
  const [isSharing, setIsSharing] = useState(false);

  // The outfit currently on the canvas, deduped by product — this is what
  // both "Shop All"/"Save Look" and Try On operate on, so the outfit stays
  // a single source of truth regardless of which view is showing.
  const uniqueProducts = useMemo(() => {
    const byId = new Map<string, Product>();
    items.forEach((item) => byId.set(item.product.id, item.product));
    return Array.from(byId.values());
  }, [items]);

  // "Open in Canvas" / "Try It On" from the product page link here with
  // ?add=<productId> (and ?tryon=1 for the latter) — pick it up once
  // products have loaded and drop it onto the canvas.
  const appliedAddParam = useRef<string | null>(null);
  useEffect(() => {
    const addId = new URLSearchParams(search).get('add');
    if (!addId || addId === appliedAddParam.current || allProducts.length === 0) return;

    const product = allProducts.find(p => p.id === addId);
    if (!product) return;

    appliedAddParam.current = addId;
    setHighestZ(z => {
      setItems(prev => [...prev, {
        id: `canvas_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        product,
        x: 60,
        y: 60,
        z: z + 1,
      }]);
      return z + 1;
    });
  }, [search, allProducts]);

  const categories = ['All', ...Array.from(new Set(allProducts.map(p => p.category)))];

  // Second-level filter shown once a top-level category (e.g. Women) is picked,
  // so the grid doesn't dump every subcategory (tops, dresses, trousers...)
  // into one confusing list — this is the actual item type within that category.
  const subcategories = activeCategory === 'All'
    ? []
    : ['All', ...Array.from(new Set(allProducts.filter(p => p.category === activeCategory).map(p => p.subcategory)))];

  const handleSelectCategory = (cat: string) => {
    setActiveCategory(cat);
    setActiveSubcategory('All');
  };

  const filteredProducts = allProducts.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesSubcat = activeSubcategory === 'All' || p.subcategory === activeSubcategory;
    return matchesSearch && matchesCat && matchesSubcat;
  });

  const addToCanvas = (product: Product, x: number, y: number) => {
    const z = highestZ + 1;
    setHighestZ(z);
    setItems((prev) => [...prev, { id: `canvas_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, product, x, y, z }]);
  };

  // Tap, click or Enter on a catalog piece. Dragging needs a mouse, so this is
  // how pieces are added on a phone. They land in rows across the board.
  const handlePickFromCatalog = (product: Product) => {
    const board = canvasRef.current;
    if (!board) return addToCanvas(product, 60, 60); // try-on mode: no board on screen to place it on
    const perRow = Math.max(1, Math.floor((board.clientWidth - PIECE_GAP) / (PIECE_W + PIECE_GAP)));
    const rows = Math.max(1, Math.floor((board.clientHeight - PIECE_GAP) / (PIECE_H + PIECE_GAP)));
    const slot = items.length % (perRow * rows);
    addToCanvas(product, PIECE_GAP + (slot % perRow) * (PIECE_W + PIECE_GAP), PIECE_GAP + Math.floor(slot / perRow) * (PIECE_H + PIECE_GAP));
  };

  const handleDragStartCatalog = (e: React.DragEvent, product: Product) => {
    setDraggedProductId(product.id);
    // This is required for Firefox
    e.dataTransfer.setData('text/plain', product.id);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const product = allProducts.find((p) => p.id === draggedProductId);
    setDraggedProductId(null);
    if (!canvasRef.current || !product) return;
    const rect = canvasRef.current.getBoundingClientRect();
    // Centre the piece on the cursor.
    addToCanvas(
      product,
      clamp(e.clientX - rect.left - PIECE_W / 2, rect.width - PIECE_W),
      clamp(e.clientY - rect.top - PIECE_H / 2, rect.height - PIECE_H),
    );
  };

  // Moving a piece already on the board uses pointer events rather than HTML
  // drag and drop, which touch screens don't fire.
  const grabOffset = useRef<{ x: number; y: number } | null>(null);

  const handlePieceDown = (e: React.PointerEvent, item: CanvasItem) => {
    if (e.button !== 0) return;
    const z = highestZ + 1;
    setHighestZ(z);
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, z } : i)));
    grabOffset.current = { x: e.clientX - item.x, y: e.clientY - item.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePieceMove = (e: React.PointerEvent, id: string) => {
    const grab = grabOffset.current;
    const board = canvasRef.current;
    if (!grab || !board) return;
    const x = clamp(e.clientX - grab.x, board.clientWidth - PIECE_W);
    const y = clamp(e.clientY - grab.y, board.clientHeight - PIECE_H);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, x, y } : i)));
  };

  const handlePieceUp = () => {
    grabOffset.current = null;
  };

  const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  // Lets you drag a new catalog item straight onto the try-on stage (image
  // area or the selected-items tray) to add it to the outfit without leaving
  // try-on mode. Unlike handleDrop, there's no board position to compute.
  const handleDropOnTryOnStage = (e: React.DragEvent) => {
    e.preventDefault();
    const product = allProducts.find((p) => p.id === draggedProductId);
    setDraggedProductId(null);
    if (product) addToCanvas(product, 60, 60);
  };

  const handleSaveLook = async () => {
    if (items.length === 0) {
      toast({ title: "Canvas is empty", description: "Add some items before saving.", variant: "destructive" });
      return;
    }
    if (!identity) return;

    const uniqueProductIds = uniqueProducts.map(p => p.id);
    const lookName = `Look ${new Date().toLocaleDateString()}`;

    try {
      await saveLook.mutateAsync({ name: lookName, productIds: uniqueProductIds });
      toast({
        title: "Look saved",
        description: "You can find this in My Looks.",
        action: <Button variant="outline" size="sm" onClick={() => setLocation('/my-looks')}>View</Button>
      });
    } catch (err) {
      toast({ title: "Could not save look", description: (err as Error).message, variant: "destructive" });
    }
  };

  const checkWithCompanion = () => {
    if (items.length === 0) {
      toast({ title: "Canvas is empty", description: "Add some items to get advice.", variant: "destructive" });
      return;
    }
    // Pass the draft directly via the URL instead of persisting it to My Looks —
    // checking with the companion shouldn't silently create a saved look.
    const uniqueProductIds = uniqueProducts.map(p => p.id);
    setLocation(`/companion?items=${uniqueProductIds.join(',')}`);
  };

  const shareForVoting = async () => {
    if (items.length === 0) {
      toast({ title: "Canvas is empty", description: "Add some items before sharing for votes.", variant: "destructive" });
      return;
    }
    if (!identity) return;
    const uniqueProductIds = uniqueProducts.map(p => p.id);
    setIsSharing(true);
    try {
      const room = await createVotingRoom({
        productIds: uniqueProductIds,
        // Include the AI try-on render when one's been generated for this
        // outfit, so voters see the look on a person, not just flat items.
        tryOnImage: mode === 'tryon' ? resultImage ?? undefined : undefined,
        creatorVoterId: identity.userId,
      });
      setLocation(`/vote/${room.id}`);
    } catch (err) {
      toast({ title: "Could not create voting room", description: (err as Error).message, variant: "destructive" });
    } finally {
      setIsSharing(false);
    }
  };

  const addAllToBag = () => {
    if (items.length === 0) return;

    uniqueProducts.forEach(product => {
      // Pick first available size as default for one-click add
      const availableSize = product.sizes.find(s => s.inStock)?.label || 'One Size';
      addToBag(product.id, availableSize, 1);
    });

    toast({
      title: "Added to bag",
      description: `${uniqueProducts.length} items added to your bag.`,
      action: <Button variant="outline" size="sm" onClick={() => setLocation('/bag')}>View bag</Button>
    });
  };

  const handleTryOnFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const resized = await fileToResizedDataUrl(file);
      selectUploadedPhoto(resized);
    } catch (err) {
      toast({ title: "Could not use that photo", description: (err as Error).message, variant: "destructive" });
    }
  };

  const handleTryOnImageLoad = () => {
    const img = tryOnImgRef.current;
    if (img && img.naturalWidth && img.naturalHeight) {
      setTryOnImgAspect(img.naturalWidth / img.naturalHeight);
    }
  };

  useEffect(() => {
    setTryOnImgAspect(null);
  }, [baseImage?.src]);

  const [comparePos, setComparePos] = useState(50);
  const compareContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setComparePos(50);
  }, [resultImage]);

  const updateComparePos = (clientX: number) => {
    const rect = compareContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setComparePos(Math.min(100, Math.max(0, pct)));
  };

  const handleComparePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateComparePos(e.clientX);
  };

  const handleComparePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    updateComparePos(e.clientX);
  };

  const handleGenerateTryOn = () => {
    if (uniqueProducts.length > MAX_TRYON_GARMENTS) {
      toast({
        title: `Only the first ${MAX_TRYON_GARMENTS} items will be used`,
        description: "Remove some items from the canvas to try on the rest.",
      });
    }
    generateTryOn(uniqueProducts.map(p => ({ name: `${p.brand} ${p.name}`, image: p.images[0], region: subcategoryToRegion(p.subcategory) })));
  };

  const handleDownloadTryOn = () => {
    if (!resultImage) return;
    downloadImage(resultImage);
  };

  const [lightboxResult, setLightboxResult] = useState<RecentTryOnResult | null>(null);
  const [lightboxFromGallery, setLightboxFromGallery] = useState(false);
  const lightboxIndex = lightboxResult
    ? recentResults.findIndex((r) => r.timestamp === lightboxResult.timestamp)
    : -1;
  const [showAllResults, setShowAllResults] = useState(false);

  const chips = (options: string[], active: string, onSelect: (value: string) => void, label: string) => (
    <div className="hide-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={active === option} className="chip shrink-0" onClick={() => onSelect(option)}>
          {option}
        </button>
      ))}
    </div>
  );

  return (
    <div className="container pb-(--space-xl)">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pb-5">
        <h1 className="page-head">Style Canvas</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="link" size="sm" className="px-2" onClick={() => setItems([])} disabled={items.length === 0}>Clear</Button>
          <Button variant="outline" size="sm" onClick={addAllToBag} disabled={items.length === 0}>Shop all</Button>
          <Button variant="outline" size="sm" onClick={handleSaveLook} disabled={items.length === 0 || saveLook.isPending}>
            {saveLook.isPending ? 'Saving…' : 'Save look'}
          </Button>
          <Button variant="outline" size="sm" onClick={checkWithCompanion} disabled={items.length === 0}>Ask Companion</Button>
          <Button variant={mode === 'canvas' ? 'secondary' : 'outline'} size="sm" onClick={shareForVoting} disabled={items.length === 0 || isSharing}>
            {isSharing ? 'Sharing…' : 'Share for voting'}
          </Button>
          {mode === 'tryon' && baseImage && (
            <>
              <Button variant="outline" size="sm" onClick={resetBaseImage}>Change model</Button>
              {resultImage && <Button variant="outline" size="sm" onClick={handleDownloadTryOn}>Download</Button>}
              <Button size="sm" onClick={handleGenerateTryOn} disabled={uniqueProducts.length === 0 || isGenerating}>
                {isGenerating ? 'Generating…' : resultImage ? 'Regenerate' : 'Generate AI try-on'}
              </Button>
            </>
          )}
          {mode === 'canvas' && (
            <Button size="sm" onClick={() => setLocation('/canvas?tryon=1')} disabled={items.length === 0}>Try on</Button>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-4 lg:h-[calc(100dvh-13.5rem)] lg:min-h-[34rem] lg:flex-row">
        {/* Catalog. A sideways rail on phones, a column beside the board from lg. */}
        <div className={`sheet flex min-h-0 shrink-0 flex-col ${mode === 'tryon' ? 'lg:w-64' : 'lg:w-[22rem]'}`}>
          <div className="shrink-0 space-y-3 border-b border-rule-2 p-4">
            <label htmlFor="canvas-search" className="visually-hidden">Search products</label>
            <Input id="canvas-search" placeholder="Search products" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            {chips(categories, activeCategory, handleSelectCategory, 'Category')}
            {subcategories.length > 0 && chips(subcategories, activeSubcategory, setActiveSubcategory, 'Type')}
          </div>

          <div className="grid min-h-0 flex-1 auto-cols-[8.5rem] grid-flow-col content-start gap-3 overflow-auto p-4 lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-2">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                role="button"
                tabIndex={0}
                aria-label={`Add ${product.name}`}
                draggable
                onDragStart={(e) => handleDragStartCatalog(e, product)}
                onClick={() => handlePickFromCatalog(product)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePickFromCatalog(product);
                  }
                }}
                className="min-w-0 cursor-grab outline-offset-4 hover:outline-2 hover:outline-ink active:cursor-grabbing"
              >
                <img src={product.images[0]} alt={product.name} width="150" height="200" loading="lazy" className="pointer-events-none aspect-[3/4] w-full bg-paper-4 object-cover" draggable={false} />
                <p className="pointer-events-none mt-1.5 truncate text-sm leading-snug font-medium">{product.name}</p>
                <p className="num pointer-events-none flex justify-between gap-2 text-sm text-ink-3"><span className="truncate">{product.brand}</span><span>₹{product.price}</span></p>
              </div>
            ))}
          </div>
        </div>

        {mode === 'canvas' ? (
          <div
            className="relative min-h-[26rem] min-w-0 flex-1 overflow-hidden border-2 border-ink bg-paper-2"
            ref={canvasRef}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            {items.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <p className="poster text-[clamp(3rem,7vw,7rem)]">Drop a fit here</p>
                <p className="mt-3 text-lg">Tap a piece to add it, or drag it onto the board.</p>
              </div>
            )}

            {items.map((item) => (
              <div
                key={item.id}
                onPointerDown={(e) => handlePieceDown(e, item)}
                onPointerMove={(e) => handlePieceMove(e, item.id)}
                onPointerUp={handlePieceUp}
                onPointerCancel={handlePieceUp}
                className="absolute cursor-move touch-none select-none"
                style={{
                  left: item.x,
                  top: item.y,
                  zIndex: item.z,
                  width: PIECE_W,
                }}
              >
                <div className="bg-paper-3 p-1.5 shadow-sheet">
                  <img src={item.product.images[0]} alt={item.product.name} width="120" height="160" className="pointer-events-none aspect-[3/4] w-full object-cover" draggable={false} />
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${item.product.name}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => removeItem(item.id)}
                  className="absolute top-0 right-0 grid size-8 place-content-center bg-paper-3 hover:bg-ink hover:text-paper-3"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          /* Try On stage: replaces the canvas area while active */
          <div
            className="sheet relative flex min-h-[32rem] min-w-0 flex-1 flex-col overflow-hidden"
            onDragOver={handleDragOver}
            onDrop={handleDropOnTryOnStage}
          >
            {!baseImage ? (
              <div className="flex-1 overflow-y-auto p-5 sm:p-8">
                <h2>Choose a model</h2>
                <p className="mt-2">Pick a model to preview your outfit on, or upload your own photo.</p>
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                  {PRESET_MODELS.map((model) => (
                    <button key={model.id} type="button" onClick={() => selectPresetModel(model.id, model.image)} className="outline-offset-4 hover:outline-2 hover:outline-ink">
                      <img src={model.image} alt={model.alt} width="300" height="400" className="aspect-[3/4] w-full object-cover" />
                    </button>
                  ))}
                </div>
                <input ref={tryOnFileInputRef} type="file" accept="image/*" className="hidden" aria-label="Your photo" onChange={handleTryOnFileChange} />
                <Button variant="outline" className="mt-7" onClick={() => tryOnFileInputRef.current?.click()}>Upload your own photo</Button>
              </div>
            ) : (
              <>
                {generateError && (
                  <div role="alert" className="flex shrink-0 items-center justify-between gap-4 bg-error px-4 py-2 text-paper-3">
                    <span>{generateError}</span>
                    <button type="button" onClick={handleGenerateTryOn} className="link min-h-10 shrink-0 font-medium">Retry</button>
                  </div>
                )}

                <div className="relative flex min-h-[24rem] flex-1 items-center justify-center overflow-hidden bg-paper-4 p-3 lg:min-h-0">
                  <div
                    ref={compareContainerRef}
                    className="relative h-[24rem] max-w-full select-none lg:h-full"
                    style={{ aspectRatio: tryOnImgAspect ?? 3 / 4 }}
                  >
                    {resultImage ? (
                      <>
                        <img
                          ref={tryOnImgRef}
                          src={resultImage}
                          alt="AI-generated try-on result"
                          className="absolute inset-0 h-full w-full object-contain"
                          onLoad={handleTryOnImageLoad}
                        />
                        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}>
                          <img src={baseImage.src} alt="Original photo" className="absolute inset-0 h-full w-full object-contain" />
                        </div>
                        <div
                          onPointerDown={handleComparePointerDown}
                          onPointerMove={handleComparePointerMove}
                          className="absolute inset-y-0 z-10 -ml-5 flex w-10 cursor-ew-resize touch-none items-center justify-center"
                          style={{ left: `${comparePos}%` }}
                        >
                          <div className="absolute inset-y-0 w-0.5 bg-ink" />
                          <div className="relative grid size-10 place-content-center bg-ink text-paper-3">
                            <ChevronsLeftRight className="size-4" aria-hidden="true" />
                          </div>
                        </div>
                        <span className="absolute top-2 left-2 bg-ink px-2 py-0.5 text-sm text-paper-3">Before</span>
                        <span className="absolute top-2 right-2 bg-ink px-2 py-0.5 text-sm text-paper-3">After</span>
                      </>
                    ) : (
                      <img
                        ref={tryOnImgRef}
                        src={baseImage.src}
                        alt="The model your outfit goes on"
                        className="h-full w-full object-contain"
                        crossOrigin="anonymous"
                        onLoad={handleTryOnImageLoad}
                      />
                    )}

                    {isGenerating && (
                      <div role="status" className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 bg-ink px-4 py-3 text-paper-3">
                        <Spinner aria-hidden="true" />
                        <span className="font-medium">Generating your AI try-on…</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Capped so these panels can never crowd out the result image above. */}
                <div className="max-h-[26dvh] shrink-0 overflow-y-auto">
                  {!isGenerating && resultImage && fitNote && (
                    <div className="border-t border-rule-2 px-5 py-3">
                      <p className="font-medium">AI fit note</p>
                      <p className="mt-1">{fitNote}</p>
                      <button type="button" onClick={checkWithCompanion} className="link min-h-10 font-medium">
                        Ask the Style Companion for more advice
                      </button>
                    </div>
                  )}

                  {recentResults.length > 0 && (
                    <div className="border-t border-rule-2 px-5 py-3">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">Recently tried on</p>
                        {recentResults.length > 1 && (
                          <button type="button" onClick={() => setShowAllResults(true)} className="link min-h-10 font-medium">View all</button>
                        )}
                      </div>
                      <div className="mt-1 flex gap-2">
                        {recentResults.map((r) => (
                          <button
                            key={r.timestamp}
                            type="button"
                            onClick={() => {
                              setLightboxFromGallery(false);
                              setLightboxResult(r);
                            }}
                            title="View this look"
                            className="block aspect-[2/3] max-w-16 flex-1 outline-offset-2 hover:outline-2 hover:outline-ink"
                          >
                            <img src={r.image} alt="Past try-on result" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {mode === 'tryon' && baseImage && (
          /* Selected garments rail: also a drop target, so dragging a new
             item here adds it to the outfit without leaving try-on mode. */
          <div className="sheet flex shrink-0 flex-col overflow-y-auto p-4 lg:w-64" onDragOver={handleDragOver} onDrop={handleDropOnTryOnStage}>
            <p className="num font-medium">
              Selected items{uniqueProducts.length > 0 && ` (${uniqueProducts.length})`}
              {uniqueProducts.length > MAX_TRYON_GARMENTS && `, only the first ${MAX_TRYON_GARMENTS} are used`}
            </p>
            {uniqueProducts.length === 0 ? (
              <p className="mt-2 text-ink-3">Tap or drag items from the catalog to try them on.</p>
            ) : (
              <ul className="mt-2">
                {uniqueProducts.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 border-t border-rule-2 py-2">
                    <img src={product.images[0]} alt="" width="48" height="64" className="h-16 w-12 shrink-0 object-cover" draggable={false} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{product.name}</p>
                      <p className="truncate text-sm text-ink-3">{product.brand}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => setItems((prev) => prev.filter((i) => i.product.id !== product.id))}
                      className="grid size-9 shrink-0 place-content-center hover:bg-paper-4"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <Dialog open={showAllResults} onOpenChange={setShowAllResults}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>All your try-ons</DialogTitle>
          <div className="grid grid-cols-2 gap-4 p-1 sm:grid-cols-3">
            {recentResults.map((r) => (
              <button
                key={r.timestamp}
                type="button"
                onClick={() => {
                  setShowAllResults(false);
                  setLightboxFromGallery(true);
                  setLightboxResult(r);
                }}
                title="View this look"
                className="block aspect-[2/3] min-w-0 outline-offset-2 hover:outline-2 hover:outline-ink"
              >
                <img src={r.image} alt="Past try-on result" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!lightboxResult} onOpenChange={(open) => !open && setLightboxResult(null)}>
        <DialogContent className="max-w-2xl p-5">
          {lightboxResult && (
            <div className="flex flex-col items-center gap-4">
              <DialogTitle className="visually-hidden">Try-on result, full size</DialogTitle>
              <div className="relative flex w-full items-center justify-center">
                {lightboxIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setLightboxResult(recentResults[lightboxIndex - 1])}
                    title="Previous try-on"
                    aria-label="Previous try-on"
                    className="absolute top-1/2 left-0 z-10 grid size-11 -translate-y-1/2 place-content-center bg-ink text-paper-3"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                )}
                <img src={lightboxResult.image} alt="Past try-on result, full size" className="max-h-[66dvh] w-auto object-contain" />
                {lightboxIndex >= 0 && lightboxIndex < recentResults.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setLightboxResult(recentResults[lightboxIndex + 1])}
                    title="Next try-on"
                    aria-label="Next try-on"
                    className="absolute top-1/2 right-0 z-10 grid size-11 -translate-y-1/2 place-content-center bg-ink text-paper-3"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                )}
              </div>
              {lightboxResult.fitNote && <p className="max-w-[52ch]">{lightboxResult.fitNote}</p>}
              <div className="flex gap-3">
                {lightboxFromGallery && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setLightboxResult(null);
                      setShowAllResults(true);
                    }}
                  >
                    Back
                  </Button>
                )}
                <Button onClick={() => downloadImage(lightboxResult.image)}>Download</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
