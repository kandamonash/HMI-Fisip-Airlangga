import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Mail, Trash2, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FilterToolbar } from '@/src/components/ui/FilterToolbar';
import { Pagination } from '@/src/components/ui/Pagination';
import { ResponsiveDataView } from '@/src/components/ui/ResponsiveDataView';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/ui/StateBlocks';
import { StatusBadge, type StatusTone } from '@/src/components/ui/StatusBadge';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { formatDateTimeId } from '@/src/lib/format';
import {
  deleteContactMessage,
  listContactMessages,
  updateContactMessageStatus,
} from '@/src/services/contactService';
import type {
  ContactMessage,
  ContactMessageStatus,
  PaginatedResult,
} from '@/src/types/models';

const PAGE_SIZE = 12;

const STATUS_LABEL: Record<ContactMessageStatus, string> = {
  unread: 'Belum Dibaca',
  read: 'Sudah Dibaca',
  resolved: 'Selesai',
};

const STATUS_TONE: Record<ContactMessageStatus, StatusTone> = {
  unread: 'warning',
  read: 'info',
  resolved: 'success',
};

export function MessagesAdminPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [result, setResult] = useState<PaginatedResult<ContactMessage>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: PAGE_SIZE,
    totalPages: 1,
  });
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContactMessageStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeMessage, setActiveMessage] = useState<ContactMessage | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const modalId = useId();
  const modalTitleId = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listContactMessages({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter,
        search: appliedSearch,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pesan masuk.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, appliedSearch]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const closeModal = useCallback(() => {
    setActiveMessage(null);
    window.setTimeout(() => {
      previousFocusRef.current?.focus();
    }, 0);
  }, []);

  // Focus trap & Escape handler untuk modal detail pesan
  useEffect(() => {
    if (!activeMessage) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeMessage, closeModal]);

  const handleOpenMessage = async (msg: ContactMessage) => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setActiveMessage(msg);

    // Otomatis menandai Sudah Dibaca saat membuka pesan Belum Dibaca
    if (msg.status === 'unread' && profile) {
      try {
        const updated = await updateContactMessageStatus(msg, 'read', profile);
        setActiveMessage(updated);
        setResult((prev) => ({
          ...prev,
          items: prev.items.map((item) => (item.id === updated.id ? updated : item)),
        }));
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Gagal memperbarui status baca pesan.',
          'error'
        );
      }
    }
  };

  const handleChangeStatus = async (msg: ContactMessage, nextStatus: ContactMessageStatus) => {
    if (!profile || msg.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateContactMessageStatus(msg, nextStatus, profile);
      if (activeMessage?.id === updated.id) {
        setActiveMessage(updated);
      }
      showToast(`Status pesan diperbarui menjadi ${STATUS_LABEL[nextStatus]}.`, 'success');
      await loadMessages();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status pesan.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !profile) return;
    setDeleting(true);
    try {
      await deleteContactMessage(deleteTarget, profile);
      if (activeMessage?.id === deleteTarget.id) {
        setActiveMessage(null);
      }
      setDeleteTarget(null);
      showToast('Pesan kontak berhasil dihapus.', 'success');
      await loadMessages();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus pesan.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isFiltered = appliedSearch.trim().length > 0 || statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('all');
    setPage(1);
  };

  return (
    <AdminLayout title="Pesan Kontak Masuk">
      <p className="text-sm text-[var(--color-ink-muted)] mb-6 m-0">
        Baca, tindak lanjuti, dan kelola pesan yang dikirim pengunjung melalui formulir halaman Kontak.
      </p>

      <FilterToolbar
        searchLabel="Cari Pengirim atau Subjek"
        searchPlaceholder="Nama pengirim, surel, atau subjek..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => {
          setAppliedSearch(searchInput);
          setPage(1);
        }}
        filters={[
          {
            id: 'msg-status-filter',
            label: 'Status Pesan',
            value: statusFilter,
            options: [
              { value: 'all', label: 'Semua Status' },
              { value: 'unread', label: 'Belum Dibaca' },
              { value: 'read', label: 'Sudah Dibaca' },
              { value: 'resolved', label: 'Selesai' },
            ],
            onChange: (val) => {
              setStatusFilter(val as ContactMessageStatus | 'all');
              setPage(1);
            },
          },
        ]}
        isFiltered={isFiltered}
        resultCount={result.total}
        onReset={handleResetFilters}
      />

      {loading ? (
        <LoadingState message="Memuat daftar pesan kontak..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadMessages} />
      ) : result.items.length === 0 ? (
        <EmptyState
          title={isFiltered ? 'Pesan Tidak Ditemukan' : 'Belum Ada Pesan Masuk'}
          description={
            isFiltered
              ? 'Tidak ada pesan yang sesuai dengan pencarian atau status yang dipilih.'
              : 'Belum ada pesan dari pengunjung melalui formulir Kontak.'
          }
          isFilteredEmpty={isFiltered}
          onResetFilter={handleResetFilters}
        />
      ) : (
        <>
          <ResponsiveDataView
            items={result.items}
            keyExtractor={(item) => item.id}
            tableLabel="Daftar pesan kontak masuk"
            columns={[
              {
                key: 'subject',
                header: 'Subjek & Pengirim',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-[var(--color-ink-primary)] m-0">
                      {item.subject}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)] m-0 mt-0.5">
                      {item.sender_name}
                    </p>
                  </div>
                ),
              },
              {
                key: 'email',
                header: 'Alamat Surel',
                render: (item) => (
                  <span className="text-sm text-[var(--color-ink-primary)] break-all">
                    {item.sender_email}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (item) => (
                  <StatusBadge label={STATUS_LABEL[item.status]} tone={STATUS_TONE[item.status]} />
                ),
              },
              {
                key: 'created_at',
                header: 'Tanggal Masuk',
                className: 'tabular-nums whitespace-nowrap',
                render: (item) => formatDateTimeId(item.created_at),
              },
            ]}
            mobilePrimaryTitle={(item) => item.subject}
            mobileStatus={(item) => (
              <StatusBadge label={STATUS_LABEL[item.status]} tone={STATUS_TONE[item.status]} />
            )}
            mobileMetadata={(item) => [
              { label: 'Pengirim', value: item.sender_name },
              { label: 'Surel', value: item.sender_email },
              { label: 'Tanggal Masuk', value: formatDateTimeId(item.created_at) },
            ]}
            actions={{
              primary: {
                label: 'Buka Pesan',
                onClick: (item) => void handleOpenMessage(item),
              },
              secondary: (item) => [
                ...(item.status !== 'read'
                  ? [
                      {
                        label: 'Tandai Sudah Dibaca',
                        onClick: () => void handleChangeStatus(item, 'read'),
                      },
                    ]
                  : []),
                ...(item.status !== 'resolved'
                  ? [
                      {
                        label: 'Tandai Selesai',
                        onClick: () => void handleChangeStatus(item, 'resolved'),
                      },
                    ]
                  : []),
                ...(item.status !== 'unread'
                  ? [
                      {
                        label: 'Tandai Belum Dibaca',
                        onClick: () => void handleChangeStatus(item, 'unread'),
                      },
                    ]
                  : []),
                {
                  label: 'Hapus',
                  destructive: true,
                  onClick: () => setDeleteTarget(item),
                },
              ],
            }}
          />

          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            onPageChange={setPage}
            ariaLabel="Navigasi halaman pesan masuk"
          />
        </>
      )}

      {/* Modal Detail Pesan */}
      {activeMessage && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 'var(--z-modal-backdrop)', backgroundColor: 'rgba(24, 26, 24, 0.55)' }}
          onClick={closeModal}
        >
          <div
            ref={modalRef}
            id={modalId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={modalTitleId}
            style={{ zIndex: 'var(--z-modal)' }}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[6px] p-5 sm:p-6 shadow-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--color-border-hairline)]">
              <div className="min-w-0 flex-1">
                <div className="mb-2">
                  <StatusBadge
                    label={STATUS_LABEL[activeMessage.status]}
                    tone={STATUS_TONE[activeMessage.status]}
                  />
                </div>
                <h2
                  id={modalTitleId}
                  className="text-xl font-bold text-[var(--color-ink-primary)] break-words"
                >
                  {activeMessage.subject}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Tutup rincian pesan"
                onClick={closeModal}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4 border-b border-[var(--color-border-hairline)] text-sm m-0">
              <div>
                <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Nama Pengirim</dt>
                <dd className="mt-0.5 font-semibold text-[var(--color-ink-primary)] m-0">
                  {activeMessage.sender_name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Alamat Surel</dt>
                <dd className="mt-0.5 text-[var(--color-ink-primary)] m-0 break-all">
                  <a
                    href={`mailto:${encodeURIComponent(activeMessage.sender_email)}`}
                    className="text-[var(--color-link-default)] underline underline-offset-4"
                  >
                    {activeMessage.sender_email}
                  </a>
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-[var(--color-ink-muted)]">Waktu Masuk</dt>
                <dd className="mt-0.5 text-[var(--color-ink-primary)] tabular-nums m-0">
                  {formatDateTimeId(activeMessage.created_at)}
                </dd>
              </div>
            </dl>

            <div className="py-5">
              <p className="text-xs font-semibold text-[var(--color-ink-muted)] mb-2">Isi Pesan</p>
              <div className="p-4 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] text-sm text-[var(--color-ink-primary)] leading-relaxed whitespace-pre-wrap break-words">
                {activeMessage.message_body}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--color-border-hairline)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${encodeURIComponent(activeMessage.sender_email)}?subject=${encodeURIComponent(`Re: ${activeMessage.subject}`)}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-sm font-semibold rounded-[4px] bg-[var(--color-btn-primary-bg)] text-[var(--color-btn-primary-text)] hover:bg-[var(--color-btn-primary-hover)] no-underline on-brand"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Balas via Surel</span>
                </a>

                {activeMessage.status !== 'resolved' && (
                  <Button
                    variant="secondary"
                    disabled={updatingStatus}
                    onClick={() => void handleChangeStatus(activeMessage, 'resolved')}
                  >
                    Tandai Selesai
                  </Button>
                )}

                {activeMessage.status !== 'unread' && (
                  <Button
                    variant="secondary"
                    disabled={updatingStatus}
                    onClick={() => void handleChangeStatus(activeMessage, 'unread')}
                  >
                    Tandai Belum Dibaca
                  </Button>
                )}
              </div>

              <Button
                variant="destructive"
                onClick={() => setDeleteTarget(activeMessage)}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Hapus Pesan</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pesan Kontak"
        description={`Yakin ingin menghapus pesan "${deleteTarget?.subject || ''}" dari ${deleteTarget?.sender_name || ''}? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Pesan"
        destructive
        isSubmitting={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
