import {
    createInventoryItem,
    getInventoryState,
    recordAdjustment,
    recordStockMovement,
    recordWaste,
    submitStockOpname
} from '../services/inventoryApi.js';
import { InventoryToolbar } from '../components/InventoryToolbar.js';
import { InventoryTable } from '../components/InventoryTable.js';
import { StockOpnameTable } from '../components/StockOpnameTable.js';
import { MovementHistoryTable } from '../components/MovementHistoryTable.js';
import { InventoryModal } from '../components/InventoryModal.js';
import { ErrorState, LoadingState } from '../../../shared/components/UiPrimitives.js';

const viewState = {
    activeView: 'daily-stock',
    query: '',
    category: 'Semua',
    status: 'Semua',
    loading: true,
    error: '',
    modalMode: '',
    selectedItemId: '',
    state: {
        items: [],
        batches: [],
        movements: [],
        opnameRecords: [],
        wasteRecords: []
    }
};

const views = [
    { id: 'daily-stock', label: 'Stok Harian' },
    { id: 'transactions', label: 'Transaksi' },
    { id: 'audit-control', label: 'Kontrol & Audit' }
];

function statusFor(item) {
    if (item.currentStock <= item.minStock * 0.5) return 'Kritis';
    if (item.currentStock <= item.minStock) return 'Reorder';
    return 'Aman';
}

function getInventoryExceptions(state) {
    const criticalItems = state.items.filter((item) => item.currentStock <= item.minStock * 0.5);
    const reorderItems = state.items.filter((item) => item.currentStock > item.minStock * 0.5 && item.currentStock <= item.minStock);
    const expiredBatches = state.items.reduce((sum, item) => sum + item.expiredBatchCount, 0);
    const expiringSoon = state.items.reduce((sum, item) => sum + item.expiringSoonCount, 0);
    const pendingOpname = state.opnameRecords.filter((record) => ['pending', 'submitted', 'menunggu'].includes(String(record.status || '').toLowerCase())).length;
    const wasteCount = state.wasteRecords.length;

    return { criticalItems, reorderItems, expiredBatches, expiringSoon, pendingOpname, wasteCount };
}

function renderExceptionPanel(state) {
    const exceptions = getInventoryExceptions(state);
    const exceptionRows = [
        {
            label: 'Stok kritis',
            value: exceptions.criticalItems.length,
            note: exceptions.criticalItems.length > 0 ? 'Di bawah batas aman.' : 'Stok aman hari ini.',
            badge: exceptions.criticalItems.length > 0 ? 'kt-badge-destructive' : 'kt-badge-success',
            icon: 'ki-information-2',
            tone: exceptions.criticalItems.length > 0 ? 'text-red-600 bg-red-100' : 'text-green-700 bg-green-100',
            view: 'daily-stock',
            actionLabel: 'Tinjau'
        },
        {
            label: 'Perlu restok',
            value: exceptions.reorderItems.length,
            note: exceptions.reorderItems.length > 0 ? 'Mendekati minimum.' : 'Tidak ada restok mendesak.',
            badge: exceptions.reorderItems.length > 0 ? 'kt-badge-warning' : 'kt-badge-success',
            icon: 'ki-handcart',
            tone: exceptions.reorderItems.length > 0 ? 'text-yellow-700 bg-yellow-100' : 'text-green-700 bg-green-100',
            action: 'open-stock-in',
            actionLabel: 'Jadwalkan'
        },
        {
            label: 'Batch perlu cek',
            value: exceptions.expiredBatches + exceptions.expiringSoon,
            note: exceptions.expiredBatches || exceptions.expiringSoon ? 'Cek FEFO sebelum pakai.' : 'Batch aman dipakai.',
            badge: exceptions.expiredBatches > 0 ? 'kt-badge-destructive' : exceptions.expiringSoon > 0 ? 'kt-badge-warning' : 'kt-badge-success',
            icon: 'ki-abstract-26',
            tone: exceptions.expiredBatches > 0 ? 'text-red-600 bg-red-100' : exceptions.expiringSoon > 0 ? 'text-yellow-700 bg-yellow-100' : 'text-green-700 bg-green-100',
            view: 'daily-stock',
            actionLabel: 'Cek Batch'
        },
        {
            label: 'Opname pending',
            value: exceptions.pendingOpname,
            note: exceptions.pendingOpname > 0 ? 'Selisih menunggu review.' : 'Belum ada selisih terbuka.',
            badge: exceptions.pendingOpname > 0 ? 'kt-badge-warning' : 'kt-badge-secondary',
            icon: 'ki-clipboard',
            tone: exceptions.pendingOpname > 0 ? 'text-yellow-700 bg-yellow-100' : 'text-muted-foreground bg-muted',
            view: 'audit-control',
            actionLabel: 'Buka Opname'
        }
    ];

    return `
        <section class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                ${exceptionRows.map((row) => `
                    <article class="kt-card kt-card-border shadow-none p-4 gap-3 ${row.value > 0 ? 'bg-background' : 'bg-muted/20'}">
                        <div class="flex items-center gap-3">
                            <span class="flex size-11 shrink-0 items-center justify-center rounded-full ${row.tone}">
                                <i class="ki-filled ${row.icon} text-lg"></i>
                            </span>
                            <div class="min-w-0 flex-1">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="truncate text-sm font-medium text-mono">${row.label}</div>
                                    <span class="kt-badge kt-badge-sm kt-badge-light ${row.badge}">${row.value > 0 ? 'Perlu cek' : 'Aman'}</span>
                                </div>
                                <div class="mt-1 text-3xl font-semibold leading-none text-mono">${row.value}</div>
                            </div>
                        </div>
                        <p class="truncate text-sm text-secondary-foreground">${row.note}</p>
                        ${row.view
                            ? `<button class="kt-btn kt-btn-sm ${row.value > 0 ? 'kt-btn-outline kt-btn-primary' : 'kt-btn-ghost'} w-full" data-inventory-view="${row.view}" type="button">${row.actionLabel}</button>`
                            : `<button class="kt-btn kt-btn-sm ${row.value > 0 ? 'kt-btn-outline kt-btn-primary' : 'kt-btn-ghost'} w-full" data-action="${row.action}" type="button">${row.actionLabel}</button>`}
                    </article>
                `).join('')}
        </section>
    `;
}

function getFilteredItems(items) {
    const query = viewState.query.toLowerCase();
    return items.filter((item) => {
        const matchesQuery = !query
            || item.name.toLowerCase().includes(query)
            || item.batchCode.toLowerCase().includes(query)
            || item.location.toLowerCase().includes(query);
        const matchesCategory = viewState.category === 'Semua' || item.category === viewState.category;
        const matchesStatus = viewState.status === 'Semua' || statusFor(item) === viewState.status;
        return matchesQuery && matchesCategory && matchesStatus;
    });
}

function serializeForm(form) {
    return Object.fromEntries(new FormData(form).entries());
}

function renderViewNav() {
    return `
        <div class="flex items-center gap-6 border-b border-border">
            ${views.map((view) => `
                <button class="border-b-2 px-0 py-2 text-sm font-medium ${viewState.activeView === view.id ? 'border-primary text-primary' : 'border-transparent text-secondary-foreground hover:text-foreground'}" data-inventory-view="${view.id}" type="button">
                    ${view.label}
                </button>
            `).join('')}
        </div>
    `;
}

function renderTransactionTile({ title, description, when, action, actionLabel, tone = 'primary' }) {
    const buttonClass = tone === 'danger'
        ? 'kt-btn kt-btn-sm kt-btn-destructive'
        : 'kt-btn kt-btn-sm kt-btn-primary';
    const icon = tone === 'danger'
        ? 'ki-trash'
        : action === 'open-adjustment' ? 'ki-setting-4' : 'ki-delivery';
    const iconTone = tone === 'danger'
        ? 'text-red-600 bg-red-100'
        : 'text-blue-600 bg-blue-100';

    return `
        <article class="kt-card kt-card-border shadow-none p-5 gap-4">
            <div class="flex items-start gap-4">
                <span class="flex size-12 shrink-0 items-center justify-center rounded-full ${iconTone}">
                    <i class="ki-filled ${icon} text-xl"></i>
                </span>
                <div class="grid gap-1">
                    <h3 class="text-base font-semibold text-mono">${title}</h3>
                    <p class="text-sm text-secondary-foreground">${description}</p>
                </div>
            </div>
            <div class="rounded-md bg-muted/40 px-3 py-2 text-sm text-secondary-foreground">
                ${when}
            </div>
            <div>
                <button class="${buttonClass}" data-action="${action}" type="button">
                    <i class="ki-filled ${icon}"></i>
                    ${actionLabel}
                </button>
            </div>
        </article>
    `;
}

function renderReceivingChecklist() {
    const sections = [
        {
            title: '1. Data inti',
            tone: 'border-blue-100 bg-blue-50',
            icon: 'ki-document',
            rows: ['Item', 'Qty diterima', 'Supplier', 'Batch', 'Tanggal terima']
        },
        {
            title: '2. QC ringkas',
            tone: 'border-green-100 bg-green-50',
            icon: 'ki-shield-tick',
            rows: ['Kondisi baik', 'Label valid', 'Belum expired', 'Suhu sesuai']
        },
        {
            title: '3. Jika bermasalah',
            tone: 'border-red-100 bg-red-50',
            icon: 'ki-information-2',
            rows: ['Ditahan QC', 'Ditolak', 'Catatan masalah']
        }
    ];

    return `
        <section class="kt-card">
            <div class="kt-card-header flex-wrap gap-3">
                <div>
                    <h3 class="kt-card-title">Checklist Penerimaan Ringkas</h3>
                    <p class="kt-card-description">Cukup cek hal penting. Detail masalah dicatat hanya jika diperlukan.</p>
                </div>
            </div>
            <div class="kt-card-content grid gap-3 md:grid-cols-3">
                ${sections.map((section) => `
                    <article class="kt-card kt-card-border shadow-none ${section.tone}">
                        <div class="kt-card-header border-b border-border/70 px-4 py-3">
                            <div class="flex items-center gap-2 text-sm font-semibold text-mono">
                                <i class="ki-filled ${section.icon}"></i>
                                ${section.title}
                            </div>
                        </div>
                        <div class="grid gap-2 p-4">
                            ${section.rows.map((row) => `
                                <div class="flex items-center justify-between gap-3 text-sm">
                                    <span class="text-secondary-foreground">${row}</span>
                                    <span class="text-muted-foreground">-</span>
                                </div>
                            `).join('')}
                        </div>
                    </article>
                `).join('')}
            </div>
        </section>
    `;
}

function renderAuditSummary(state) {
    const exceptions = getInventoryExceptions(state);
    const latestMovement = state.movements[0];
    const latestWaste = state.wasteRecords[0];
    const cards = [
        {
            label: 'Opname pending',
            value: exceptions.pendingOpname,
            note: exceptions.pendingOpname > 0 ? 'Butuh review selisih.' : 'Tidak ada selisih terbuka.',
            badge: exceptions.pendingOpname > 0 ? 'kt-badge-warning' : 'kt-badge-success'
        },
        {
            label: 'Mutasi terakhir',
            value: latestMovement ? latestMovement.sku || latestMovement.item_id || '-' : '-',
            note: latestMovement ? latestMovement.reason || latestMovement.type || 'Tercatat di riwayat.' : 'Belum ada mutasi.',
            badge: 'kt-badge-secondary'
        },
        {
            label: 'Waste terakhir',
            value: latestWaste ? latestWaste.sku || latestWaste.item_id || '-' : '-',
            note: latestWaste ? latestWaste.reason || 'Perlu bukti dan alasan.' : 'Belum ada waste.',
            badge: latestWaste ? 'kt-badge-destructive' : 'kt-badge-success'
        }
    ];

    return `
        <section class="grid gap-3 md:grid-cols-3">
            ${cards.map((card) => `
                <article class="kt-card kt-card-border shadow-none bg-muted/20 p-4 gap-2">
                    <div class="flex items-start justify-between gap-3">
                        <div class="text-sm font-medium text-mono">${card.label}</div>
                        <span class="kt-badge kt-badge-sm kt-badge-light ${card.badge}">${card.value === '-' || card.value === 0 ? 'Aman' : 'Review'}</span>
                    </div>
                    <div class="truncate text-xl font-semibold text-mono">${card.value}</div>
                    <p class="truncate text-sm text-secondary-foreground">${card.note}</p>
                </article>
            `).join('')}
        </section>
    `;
}

function renderActiveView() {
    const state = viewState.state;
    const categories = [...new Set(state.items.map((item) => item.category))];
    const filteredItems = getFilteredItems(state.items);

    if (viewState.activeView === 'daily-stock') {
        return `
            <section class="kt-card">
                <div class="kt-card-header flex-wrap gap-3">
                    <div>
                        <h3 class="kt-card-title">Stok Harian</h3>
                        <p class="kt-card-description">Cari item, cek risiko, dan tindak lanjuti stok yang perlu perhatian dulu.</p>
                    </div>
                </div>
                <div class="kt-card-content grid gap-4">
                    ${InventoryToolbar({
                        categories,
                        activeCategory: viewState.category,
                        activeStatus: viewState.status,
                        query: viewState.query
                    })}
                    ${InventoryTable(filteredItems)}
                </div>
            </section>
        `;
    }

    if (viewState.activeView === 'transactions') {
        return `
            <section class="grid gap-4 md:grid-cols-3">
                ${renderTransactionTile({
                    title: 'Penerimaan Barang',
                    description: 'Catat stok masuk setelah pemeriksaan singkat.',
                    when: 'Dipakai saat bahan datang dari supplier.',
                    action: 'open-stock-in',
                    actionLabel: 'Catat Penerimaan'
                })}
                ${renderTransactionTile({
                    title: 'Penyesuaian Stok',
                    description: 'Koreksi selisih setelah hitung fisik atau timbang ulang.',
                    when: 'Gunakan hanya dengan alasan yang jelas.',
                    action: 'open-adjustment',
                    actionLabel: 'Buat Penyesuaian'
                })}
                ${renderTransactionTile({
                    title: 'Catat Waste',
                    description: 'Catat bahan rusak, expired, susut, atau retur.',
                    when: 'Gunakan saat ada kerugian stok yang perlu bukti.',
                    action: 'open-waste',
                    actionLabel: 'Catat Waste',
                    tone: 'danger'
                })}
            </section>
            ${renderReceivingChecklist()}
        `;
    }

    if (viewState.activeView === 'audit-control') {
        return `
            ${renderAuditSummary(state)}
            <section class="kt-card">
                <div class="kt-card-header">
                    <div>
                        <h3 class="kt-card-title">Stock Opname</h3>
                        <p class="kt-card-description">Catat selisih fisik yang perlu ditindaklanjuti.</p>
                    </div>
                </div>
                <div class="kt-card-content grid gap-4">
                ${StockOpnameTable(state.items)}
                </div>
            </section>
            <section class="kt-card">
                <div class="kt-card-header">
                    <div>
                        <h3 class="kt-card-title">Riwayat Mutasi</h3>
                        <p class="kt-card-description">Telusuri pergerakan stok, alasan, dan role pencatat.</p>
                    </div>
                </div>
                <div class="kt-card-content">
                    ${MovementHistoryTable({ movements: state.movements, items: state.items })}
                </div>
            </section>
            <section class="kt-card">
                <div class="kt-card-header">
                    <div>
                        <h3 class="kt-card-title">Catatan Waste</h3>
                        <p class="kt-card-description">Riwayat waste terakhir untuk pemeriksaan.</p>
                    </div>
                </div>
                <div class="kt-card-content">
                    ${renderWasteTable()}
                </div>
            </section>
        `;
    }

    return '';
}

function renderWasteTable() {
    const rows = viewState.state.wasteRecords.slice(0, 10).map((record) => {
        const item = viewState.state.items.find((candidate) => candidate.item_id === record.item_id);
        return `
            <tr>
                <td>${record.inventory_date || record.created_at || '-'}</td>
                <td>${record.sku || '-'}</td>
                <td>${item ? item.name : record.item_id}</td>
                <td>${record.qty} ${record.unit || ''}</td>
                <td>${record.source || '-'}</td>
                <td>${record.reason || '-'}</td>
                <td>${Number(record.cost_estimate || 0).toLocaleString('id-ID')}</td>
                <td>${renderSvgPreview(record)}</td>
            </tr>
        `;
    }).join('');

    return `
        <div class="kt-table-wrapper overflow-x-auto">
            <table class="kt-table kt-table-border min-w-[920px]">
                <thead>
                    <tr>
                        <th>Tanggal</th>
                        <th>SKU</th>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Sumber</th>
                        <th>Alasan</th>
                        <th>Nilai</th>
                        <th>Bukti SVG</th>
                    </tr>
                </thead>
                <tbody>${rows || '<tr><td colspan="8" class="text-center text-secondary-foreground">Belum ada catatan waste.</td></tr>'}</tbody>
            </table>
        </div>
    `;
}

function renderSvgPreview(record) {
    if (!record.photo_svg) return '<span class="erp-muted">Belum ada</span>';
    const encoded = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(record.photo_svg)}`;
    return `<img class="inventory-svg-proof" src="${encoded}" alt="Bukti SVG waste ${record.sku || ''}">`;
}

function renderInventoryContent() {
    const root = document.getElementById('inventory-root');
    if (!root) return;

    if (viewState.loading) {
        root.innerHTML = LoadingState({
            title: 'Memuat Inventori dari GAS',
            message: 'Mengambil item, batch, movement, opname, dan waste records.'
        });
        return;
    }

    if (viewState.error) {
        root.innerHTML = ErrorState({
            title: 'Inventori tidak bisa dimuat',
            message: viewState.error,
            action: '<button class="kt-btn kt-btn-sm" data-action="refresh-inventory" type="button">Coba Lagi</button>'
        });
        return;
    }

    root.innerHTML = `
        <div class="grid gap-5">
        ${renderExceptionPanel(viewState.state)}
        ${renderViewNav()}
        <div class="grid gap-5">
            ${renderActiveView()}
        </div>
        </div>
        <div id="inventory-modal-root">
            ${viewState.modalMode ? InventoryModal({
                mode: viewState.modalMode,
                items: viewState.state.items,
                selectedItemId: viewState.selectedItemId
            }) : ''}
        </div>
    `;
}

async function loadInventory() {
    viewState.loading = true;
    viewState.error = '';
    renderInventoryContent();

    try {
        viewState.state = await getInventoryState();
    } catch (error) {
        viewState.error = error.message;
    } finally {
        viewState.loading = false;
        renderInventoryContent();
    }
}

function openModal(mode, itemId = '') {
    viewState.modalMode = mode;
    viewState.selectedItemId = itemId;
    renderInventoryContent();
}

function closeModal() {
    viewState.modalMode = '';
    viewState.selectedItemId = '';
    renderInventoryContent();
}

async function handleModalSubmit(form) {
    const formType = form.dataset.form;
    const payload = serializeForm(form);
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Menyimpan...';

    if (formType === 'add-item') await createInventoryItem(payload);
    if (formType === 'stock-in' || formType === 'stock-out') await recordStockMovement(payload, viewState.state);
    if (formType === 'adjustment') await recordAdjustment(payload, viewState.state);
    if (formType === 'waste') await recordWaste(payload, viewState.state);

    closeModal();
    await loadInventory();
}

function bindInventoryEvents() {
    document.addEventListener('input', (event) => {
        if (!document.getElementById('inventory-root')) return;

        if (event.target.id === 'inventory-search' || event.target.id === 'global-search') {
            viewState.query = event.target.value;
            renderInventoryContent();
        }
    });

    document.addEventListener('change', (event) => {
        if (!document.getElementById('inventory-root')) return;

        if (event.target.id === 'inventory-category') {
            viewState.category = event.target.value;
            renderInventoryContent();
        }

        if (event.target.id === 'inventory-status') {
            viewState.status = event.target.value;
            renderInventoryContent();
        }
    });

    document.addEventListener('click', async (event) => {
        if (!document.getElementById('inventory-root')) return;

        if (event.target.matches('[data-modal-backdrop="true"]')) {
            closeModal();
            return;
        }

        const viewButton = event.target.closest('[data-inventory-view]');
        if (viewButton) {
            viewState.activeView = viewButton.dataset.inventoryView;
            renderInventoryContent();
            return;
        }

        const actionTarget = event.target.closest('[data-action]');
        if (!actionTarget) return;

        const action = actionTarget.dataset.action;
        if (action === 'refresh-inventory') await loadInventory();
        if (action === 'download-sku-report') downloadSkuReport();
        if (action === 'open-add-item' || action === 'focus-add-item') openModal('add-item');
        if (action === 'open-stock-in') openModal('stock-in', actionTarget.dataset.id || '');
        if (action === 'open-stock-out') openModal('stock-out', actionTarget.dataset.id || '');
        if (action === 'open-adjustment') openModal('adjustment', actionTarget.dataset.id || '');
        if (action === 'open-waste') openModal('waste', actionTarget.dataset.id || '');
        if (action === 'close-modal') closeModal();
        if (action === 'submit-opname') {
            const opnameDate = document.getElementById('opname-date')?.value || new Date().toISOString().slice(0, 10);
            const records = [...document.querySelectorAll('.opname-input')].map((input) => ({
                item_id: input.dataset.id,
                physical_qty: input.value
            }));
            await submitStockOpname(records, viewState.state, opnameDate);
            await loadInventory();
        }
    });

    document.addEventListener('submit', async (event) => {
        if (!document.getElementById('inventory-root')) return;
        if (event.target.id !== 'inventory-modal-form') return;

        event.preventDefault();
        try {
            await handleModalSubmit(event.target);
        } catch (error) {
            window.alert(error.message);
            const submitButton = event.target.querySelector('button[type="submit"]');
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = 'Coba Lagi';
            }
        }
    });
}

function downloadSkuReport() {
    const headers = ['sku', 'item_id', 'nama', 'kategori', 'satuan', 'stok_saat_ini', 'stok_minimum', 'harga_satuan', 'nilai_stok', 'tanggal_inventori', 'batch_utama', 'tanggal_expired', 'lokasi', 'jumlah_batch'];
    const rows = viewState.state.items.map((item) => [
        item.sku,
        item.item_id,
        item.name,
        item.category,
        item.unit,
        item.currentStock,
        item.minStock,
        item.unitCost,
        item.currentStock * item.unitCost,
        item.inventoryDate,
        item.batchCode,
        item.expiryDate,
        item.location,
        item.batchCount
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-sku-sipagi-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

function csvCell(value) {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
}

let eventsBound = false;

export function InventoryPage() {
    return '<div id="inventory-root"></div>';
}

export function initInventoryPage() {
    viewState.activeView = 'daily-stock';
    if (!eventsBound) {
        bindInventoryEvents();
        eventsBound = true;
    }
    loadInventory();
}
