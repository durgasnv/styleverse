import { useState, useMemo, useEffect } from 'react';
import { useSearch } from 'wouter';
import type { Category } from '../data/mock-data';
import { useProducts } from '../hooks/use-catalog';
import { ProductCard } from '../components/ProductCard';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { SlidersHorizontal, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { PageLoading } from '../components/PageState';

export default function Search() {
  const searchString = useSearch();
  const { products: allProducts, isLoading } = useProducts();
  const searchParams = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const urlQuery = searchParams.get('q') || '';
  const urlCategory = searchParams.get('c') || '';

  const [query, setQuery] = useState(urlQuery);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(urlCategory ? [urlCategory] : []);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState([0, 10000]);
  const [sort, setSort] = useState('recommended');

  // Re-sync filters when navigating to /search with new query params (e.g. from the Navbar)
  // without a full remount, since wouter keeps this component mounted across query-only changes.
  useEffect(() => {
    setQuery(urlQuery);
    setSelectedCategories(urlCategory ? [urlCategory] : []);
  }, [searchString]);

  const categories = Array.from(new Set(allProducts.map(p => p.category)));
  const brands = Array.from(new Set(allProducts.map(p => p.brand)));

  const filteredProducts = useMemo(() => {
    let result = allProducts;

    if (query) {
      const q = query.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }

    if (selectedCategories.length > 0) {
      result = result.filter(p => selectedCategories.includes(p.category));
    }

    if (selectedBrands.length > 0) {
      result = result.filter(p => selectedBrands.includes(p.brand));
    }

    result = result.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);

    switch (sort) {
      case 'new':
        result.sort((a, b) => parseInt(b.id.slice(1)) - parseInt(a.id.slice(1)));
        break;
      case 'price_asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'discount':
        result.sort((a, b) => b.discountPercent - a.discountPercent);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      default: // recommended
        result.sort((a, b) => (b.rating * b.reviewCount) - (a.rating * a.reviewCount));
    }

    return result;
  }, [allProducts, query, selectedCategories, selectedBrands, priceRange, sort]);

  const toggleFilter = (setFn: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setFn(prev => prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]);
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setPriceRange([0, 10000]);
  };

  const checkboxes = (group: string, options: string[], selected: string[], setFn: React.Dispatch<React.SetStateAction<string[]>>) =>
    options.map((option) => (
      <div key={option} className="flex min-h-10 items-center gap-3">
        <Checkbox id={`${group}-${option}`} checked={selected.includes(option)} onCheckedChange={() => toggleFilter(setFn, option)} />
        <Label htmlFor={`${group}-${option}`} className="flex-1 cursor-pointer py-2 text-base font-normal">{option}</Label>
      </div>
    ));

  const filters = (
    <div>
      <div className="flex items-center justify-between pb-2">
        <h2 className="text-3xl">Filters</h2>
        <Button variant="link" size="sm" className="px-0" onClick={clearFilters}>Clear all</Button>
      </div>

      <Collapsible defaultOpen className="border-t border-rule-2 py-2">
        <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-between font-medium">
          Category <ChevronDown className="size-4" aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent>{checkboxes('cat', categories, selectedCategories, setSelectedCategories)}</CollapsibleContent>
      </Collapsible>

      <Collapsible defaultOpen className="border-t border-rule-2 py-2">
        <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-between font-medium">
          Brand <ChevronDown className="size-4" aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent className="max-h-60 overflow-y-auto">{checkboxes('brand', brands, selectedBrands, setSelectedBrands)}</CollapsibleContent>
      </Collapsible>

      <div className="border-t border-rule-2 pt-4">
        <p className="font-medium">Price range</p>
        <Slider max={10000} step={100} value={priceRange} onValueChange={setPriceRange} className="my-5" />
        <div className="num flex justify-between text-sm">
          <span>₹{priceRange[0]}</span>
          <span>₹{priceRange[1]}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container pt-2 pb-(--section-gap-s)">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <h1 className="page-head max-w-none">
            {query ? `Results for “${query}”` : selectedCategories.length > 0 ? selectedCategories.join(', ') : 'All products'}
          </h1>
          <p className="num mt-1 font-medium">{filteredProducts.length} items</p>
        </div>

        <div className="flex items-end gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden">
                <SlidersHorizontal aria-hidden="true" /> Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 max-w-[88vw] overflow-y-auto pt-14">
              <SheetTitle className="visually-hidden">Filters</SheetTitle>
              {filters}
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <label htmlFor="sort" className="hidden text-[0.9375rem] font-medium sm:block">Sort by</label>
            <select
              id="sort"
              aria-label="Sort by"
              className="h-11 border border-ink bg-paper-3 px-3 text-base font-medium"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="recommended">Recommended</option>
              <option value="new">What’s new</option>
              <option value="rating">Customer rating</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="discount">Better discount</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-(--gap-columns) lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="sheet sticky top-[calc(var(--nav-height)+var(--space-md))] hidden max-h-[calc(100dvh-var(--nav-height)-var(--space-xl))] overflow-y-auto p-5 lg:block">
          {filters}
        </aside>

        {isLoading ? (
          <PageLoading />
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="sheet p-6 sm:p-12">
            <h2>No matches</h2>
            <p className="lead mt-3">Check the spelling, or try searching for something else.</p>
            <Button
              className="mt-6"
              onClick={() => {
                setQuery('');
                clearFilters();
              }}
            >
              Clear all filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
