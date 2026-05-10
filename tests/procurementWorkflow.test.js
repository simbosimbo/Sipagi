import test from 'node:test';
import assert from 'node:assert/strict';

import {
    buildTransitionAudit,
    deriveLpjStatus,
    getApprovalRequirement,
    getProcurementDashboard,
    validateExceptionPayload,
    validateInvoiceGate,
    validatePurchaseOrderGate,
    validateReceivingGate
} from '../app/modules/purchasing/services/procurementWorkflow.js';

const baseState = {
    vendors: [{ vendor_id: 'V-1', name: 'Supplier A', status: 'active' }],
    items: [{ item_id: 'I-1', sku: 'BERAS-001', name: 'Beras', unit: 'kg' }],
    purchaseRequests: [{ request_id: 'PR-1', status: 'approved' }],
    purchaseOrders: [{ po_id: 'PO-1', vendor_id: 'V-1', status: 'approved', total: 1000000 }],
    purchaseOrderItems: [{ po_id: 'PO-1', item_id: 'I-1', qty: 100, unit_price: 10000, total_price: 1000000 }],
    receivingRecords: [],
    supplierInvoices: [],
    budgets: [{ module: 'purchasing', budget_amount: 5000000, actual_amount: 1000000 }],
    financeTransactions: [],
    auditLogs: []
};

test('PO gate blocks conversion from unapproved PR', () => {
    const state = {
        ...baseState,
        purchaseRequests: [{ request_id: 'PR-2', status: 'submitted' }]
    };

    const gate = validatePurchaseOrderGate({
        request_id: 'PR-2',
        vendor_id: 'V-1',
        item_id: 'I-1',
        delivery_date: '2026-05-11',
        qty: 10,
        unit_price: 10000,
        actor_role: 'purchasing'
    }, state);

    assert.equal(gate.valid, false);
    assert.match(gate.errors.join(' '), /PR harus/);
});

test('approval matrix requires approver for emergency or threshold PO', () => {
    const gate = validatePurchaseOrderGate({
        vendor_id: 'V-1',
        item_id: 'I-1',
        delivery_date: '2026-05-11',
        qty: 1000,
        unit_price: 10000,
        actor_role: 'purchasing',
        emergency_flag: 'on'
    }, baseState);

    assert.equal(gate.valid, false);
    assert.deepEqual(getApprovalRequirement({ role: 'purchasing', amount: 10000000, emergency: true }).approvers, ['kepala_sppg']);
    assert.match(gate.errors.join(' '), /Butuh approval/);
});

test('budget gate blocks overrun without override reason', () => {
    const gate = validatePurchaseOrderGate({
        vendor_id: 'V-1',
        item_id: 'I-1',
        delivery_date: '2026-05-11',
        qty: 1000,
        unit_price: 100000,
        actor_role: 'purchasing',
        approver: 'kepala_sppg'
    }, baseState);

    assert.equal(gate.valid, false);
    assert.match(gate.errors.join(' '), /Budget commitment/);
});

test('receiving gate allows partial delivery and tracks outstanding qty', () => {
    const gate = validateReceivingGate({
        po_id: 'PO-1',
        item_id: 'I-1',
        received_qty: 40,
        rejected_qty: 0,
        exception_reason_code: 'partial_delivery',
        exception_note: 'Supplier kirim bertahap'
    }, baseState);

    assert.equal(gate.valid, true);
    assert.equal(gate.underDelivery, true);
    assert.equal(gate.remainingQty, 100);
});

test('partial delivery cannot bypass exception reason and note', () => {
    const gate = validateReceivingGate({
        po_id: 'PO-1',
        item_id: 'I-1',
        received_qty: 40,
        rejected_qty: 0
    }, baseState);

    assert.equal(gate.valid, false);
    assert.match(gate.errors.join(' '), /reason code/);
    assert.match(gate.errors.join(' '), /catatan/);
});

test('QC rejection requires note and attachment', () => {
    const gate = validateReceivingGate({
        po_id: 'PO-1',
        item_id: 'I-1',
        received_qty: 10,
        rejected_qty: 10
    }, baseState);

    assert.equal(gate.valid, false);
    assert.match(gate.errors.join(' '), /catatan/);
    assert.match(gate.errors.join(' '), /Bukti/);
});

test('invoice matching blocks before receiving and detects mismatch', () => {
    const noGrn = validateInvoiceGate({
        po_id: 'PO-1',
        invoice_number: 'INV-1',
        amount: 1000000
    }, baseState);
    assert.equal(noGrn.valid, false);
    assert.match(noGrn.errors.join(' '), /receiving/);

    const state = {
        ...baseState,
        purchaseOrders: [{ ...baseState.purchaseOrders[0], status: 'fully_received' }],
        receivingRecords: [{ po_id: 'PO-1', item_id: 'I-1', received_qty: 100, rejected_qty: 0, qc_status: 'accepted' }]
    };
    const mismatch = validateInvoiceGate({
        po_id: 'PO-1',
        invoice_number: 'INV-2',
        amount: 1200000
    }, state);
    assert.equal(mismatch.valid, false);
    assert.equal(mismatch.amountMismatch, true);
});

test('controlled exceptions require reason, note, attachment, and approver when relevant', () => {
    const invalid = validateExceptionPayload({ type: 'invoice_mismatch', reason_code: 'amount_mismatch' });
    assert.equal(invalid.valid, false);
    assert.match(invalid.errors.join(' '), /Catatan/);
    assert.match(invalid.errors.join(' '), /Attachment/);

    const budget = validateExceptionPayload({
        type: 'budget_overrun',
        reason_code: 'urgent',
        note: 'Harga naik mendadak'
    });
    assert.equal(budget.valid, false);
    assert.match(budget.errors.join(' '), /Approver/);
});

test('audit payload records actor, role, previous state, new state, reason, attachment', () => {
    const audit = buildTransitionAudit({
        entity: 'purchase_orders',
        entityId: 'PO-1',
        action: 'po_cancelled',
        previousState: 'approved',
        newState: 'cancelled',
        actor: 'pengadaan',
        role: 'purchasing',
        reasonCode: 'supplier_failed',
        note: 'Supplier tidak bisa kirim',
        attachmentRef: 'drive://proof'
    });

    const after = JSON.parse(audit.after_json);
    assert.equal(after.previous_state, 'approved');
    assert.equal(after.new_state, 'cancelled');
    assert.equal(after.role, 'purchasing');
    assert.equal(after.reason_code, 'supplier_failed');
    assert.equal(after.attachment_ref, 'drive://proof');
});

test('LPJ readiness derives from invoice and finance posting evidence', () => {
    const po = { po_id: 'PO-1' };
    const invoice = { invoice_id: 'INV-1', payment_status: 'posted' };
    const financeTransactions = [{ reference_type: 'supplier_invoice', reference_id: 'INV-1' }];

    assert.equal(deriveLpjStatus({ po, invoice, financeTransactions, auditLogs: [] }), 'ready');
    assert.equal(deriveLpjStatus({
        po,
        invoice,
        financeTransactions,
        auditLogs: [{ entity: 'procurement_lpj', entity_id: 'PO-1', action: 'lpj_submitted' }]
    }), 'submitted');
});

test('dashboard metrics include approval, aging, partial delivery, mismatch, LPJ, emergency', () => {
    const dashboard = getProcurementDashboard({
        ...baseState,
        purchaseRequests: [{ request_id: 'PR-OLD', status: 'submitted', request_date: '2020-01-01' }],
        purchaseOrders: [{ ...baseState.purchaseOrders[0], status: 'partially_received', delivery_date: '2020-01-02' }],
        receivingRecords: [{ po_id: 'PO-1', received_qty: 30, rejected_qty: 0 }],
        supplierInvoices: [{ po_id: 'PO-1', payment_status: 'discrepancy' }],
        auditLogs: [{ entity: 'procurement_exception', after_json: '{"type":"emergency_purchase"}' }]
    });

    assert.equal(dashboard.prAging, 1);
    assert.equal(dashboard.poOverdue, 1);
    assert.equal(dashboard.partialDeliveries, 1);
    assert.equal(dashboard.invoiceMismatch, 1);
    assert.equal(dashboard.emergencyPurchases, 1);
});
