import React from 'react';
import { Button } from './Button';
import { DisclosurePopover, type DisclosureActionItem } from './DisclosurePopover';

export interface TableColumn<T> {
  key: string;
  header: string;
  className?: string;
  render: (item: T) => React.ReactNode;
}

export interface MobileRowField {
  label: string;
  value: React.ReactNode;
}

export interface RowActionConfig<T> {
  primary?: {
    label: string;
    onClick: (item: T) => void;
    disabled?: boolean;
  };
  secondary?: (item: T) => DisclosureActionItem[];
}

interface ResponsiveDataViewProps<T> {
  items: T[];
  keyExtractor: (item: T) => string;
  tableLabel: string;
  columns: TableColumn<T>[];
  mobilePrimaryTitle: (item: T) => React.ReactNode;
  mobileStatus?: (item: T) => React.ReactNode;
  mobileMetadata: (item: T) => MobileRowField[];
  actions?: RowActionConfig<T>;
}

export function ResponsiveDataView<T>({
  items,
  keyExtractor,
  tableLabel,
  columns,
  mobilePrimaryTitle,
  mobileStatus,
  mobileMetadata,
  actions,
}: ResponsiveDataViewProps<T>) {
  const hasActions = Boolean(actions?.primary || actions?.secondary);

  return (
    <>
      {/* Desktop & Tablet (>= 640px): Semantic Table */}
      <div
        tabIndex={0}
        aria-label={tableLabel}
        className="hidden sm:block overflow-x-auto border border-[var(--color-border-hairline)] rounded-[4px] bg-[var(--color-surface-canvas)]"
      >
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[var(--color-surface-paper)] border-b border-[var(--color-border-hairline)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 text-[0.8125rem] font-semibold text-[var(--color-ink-primary)] whitespace-nowrap ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
              {hasActions && (
                <th
                  scope="col"
                  className="px-4 py-3 text-[0.8125rem] font-semibold text-[var(--color-ink-primary)] text-right whitespace-nowrap"
                >
                  Tindakan
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-hairline)]">
            {items.map((item) => {
              const secondaryActions = actions?.secondary ? actions.secondary(item) : [];
              return (
                <tr
                  key={keyExtractor(item)}
                  className="hover:bg-[var(--color-surface-paper)]/60 transition-colors"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 text-sm text-[var(--color-ink-primary)] align-top ${col.className || ''}`}
                    >
                      {col.render(item)}
                    </td>
                  ))}
                  {hasActions && (
                    <td className="px-4 py-3 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-2">
                        {actions?.primary && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={actions.primary.disabled}
                            onClick={() => actions.primary!.onClick(item)}
                          >
                            {actions.primary.label}
                          </Button>
                        )}
                        {secondaryActions.length > 0 && (
                          <DisclosurePopover actions={secondaryActions} compact />
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile (< 640px): Stacked Editorial Row using semantic ul/li + dl/dt/dd */}
      <ul
        aria-label={tableLabel}
        className="block sm:hidden list-none p-0 m-0 divide-y divide-[var(--color-border-hairline)] border border-[var(--color-border-hairline)] rounded-[4px] bg-[var(--color-surface-canvas)]"
      >
        {items.map((item) => {
          const meta = mobileMetadata(item);
          const secondaryActions = actions?.secondary ? actions.secondary(item) : [];
          return (
            <li key={keyExtractor(item)} className="p-4 flex flex-col gap-3">
              {/* Layer 1: Primary Title + Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 font-semibold text-base text-[var(--color-ink-primary)] leading-snug">
                  {mobilePrimaryTitle(item)}
                </div>
                {mobileStatus && <div className="shrink-0">{mobileStatus(item)}</div>}
              </div>

              {/* Layer 2: Secondary Metadata */}
              {meta.length > 0 && (
                <dl className="grid grid-cols-1 gap-1.5 text-sm m-0">
                  {meta.map((field) => (
                    <div key={field.label} className="flex flex-wrap items-baseline gap-x-2">
                      <dt className="text-[var(--color-ink-muted)] font-medium">{field.label}:</dt>
                      <dd className="text-[var(--color-ink-primary)] m-0 tabular-nums">
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {/* Layer 3: Actions */}
              {hasActions && (
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  {actions?.primary && (
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={actions.primary.disabled}
                      onClick={() => actions.primary!.onClick(item)}
                    >
                      {actions.primary.label}
                    </Button>
                  )}
                  {secondaryActions.length > 0 && <DisclosurePopover actions={secondaryActions} />}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
