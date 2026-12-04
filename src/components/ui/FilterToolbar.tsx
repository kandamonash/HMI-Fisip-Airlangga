import React, { useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from './Button';
import { SelectInput, TextInput } from './FormControls';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterSelectConfig {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

interface FilterToolbarProps {
  searchLabel: string;
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  filters?: FilterSelectConfig[];
  isFiltered: boolean;
  resultCount: number;
  onReset: () => void;
  extraControl?: React.ReactNode;
}

export function FilterToolbar({
  searchLabel,
  searchPlaceholder = 'Masukkan kata kunci...',
  searchValue,
  onSearchChange,
  onSearchSubmit,
  filters = [],
  isFiltered,
  resultCount,
  onReset,
  extraControl,
}: FilterToolbarProps) {
  const searchId = useId();
  const filterPanelId = useId();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const shouldCollapseMobileFilters = filters.length >= 3;
  // Rule 5.5.B: Single reset button — shown in toolbar ONLY when filtered and resultCount > 0
  const showToolbarReset = isFiltered && resultCount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <div className="mb-6 pb-5 border-b border-[var(--color-border-hairline)]">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
      >
        {/* Row 1 on mobile: Search input + Cari button */}
        <div className="flex items-end gap-2 w-full sm:w-auto sm:flex-1 sm:min-w-[16rem]">
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <label htmlFor={searchId} className="text-sm font-medium text-[var(--color-ink-primary)]">
              {searchLabel}
            </label>
            <TextInput
              id={searchId}
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
            />
          </div>
          <Button type="submit" variant="primary" className="px-4">
            Cari
          </Button>
        </div>

        {/* Mobile collapsible filter trigger when >= 3 filters */}
        {shouldCollapseMobileFilters && (
          <div className="sm:hidden">
            <Button
              type="button"
              variant="secondary"
              aria-expanded={mobileFilterOpen}
              aria-controls={filterPanelId}
              onClick={() => setMobileFilterOpen((prev) => !prev)}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Filter</span>
            </Button>
          </div>
        )}

        {/* Filters */}
        {filters.length > 0 && (
          <div
            id={filterPanelId}
            className={`${
              shouldCollapseMobileFilters && !mobileFilterOpen ? 'hidden sm:flex' : 'flex'
            } flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3 w-full sm:w-auto`}
          >
            {filters.map((filter) => (
              <div key={filter.id} className="flex flex-col gap-1 min-w-0 sm:min-w-[11rem]">
                <label
                  htmlFor={filter.id}
                  className="text-sm font-medium text-[var(--color-ink-primary)]"
                >
                  {filter.label}
                </label>
                <SelectInput
                  id={filter.id}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                >
                  {filter.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectInput>
              </div>
            ))}
          </div>
        )}

        {extraControl && <div className="flex items-end">{extraControl}</div>}

        {showToolbarReset && (
          <div className="flex items-end">
            <Button type="button" variant="secondary" onClick={onReset}>
              Atur Ulang Filter
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
