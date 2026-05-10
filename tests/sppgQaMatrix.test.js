import assert from 'node:assert/strict';
import { test } from 'node:test';

const roles = {
    kepalaSppg: 'kepala_sppg',
    akuntan: 'akuntan',
    ahliGizi: 'ahli_gizi',
    asistenLapangan: 'asisten_lapangan',
    timProduksi: 'tim_produksi',
    timPemorsian: 'tim_pemorsian',
    timPacking: 'tim_packing',
    timDistribusi: 'tim_distribusi',
    kebersihan: 'petugas_kebersihan'
};

const actions = {
    view: 'V',
    createEdit: 'C',
    submit: 'S',
    approve: 'A',
    noAccess: 'N'
};

const permissionMatrix = {
    setupSppg: {
        [roles.kepalaSppg]: ['V', 'A'],
        [roles.akuntan]: ['C', 'S'],
        [roles.ahliGizi]: ['V'],
        [roles.asistenLapangan]: ['V'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    saldoAwal: {
        [roles.kepalaSppg]: ['V', 'A'],
        [roles.akuntan]: ['C', 'S'],
        [roles.ahliGizi]: ['N'],
        [roles.asistenLapangan]: ['N'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    anggaran: {
        [roles.kepalaSppg]: ['V', 'A'],
        [roles.akuntan]: ['C', 'S'],
        [roles.ahliGizi]: ['V'],
        [roles.asistenLapangan]: ['V'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    transaksiKeuangan: {
        [roles.kepalaSppg]: ['V'],
        [roles.akuntan]: ['C', 'S'],
        [roles.ahliGizi]: ['N'],
        [roles.asistenLapangan]: ['N'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    laporanKeuangan: {
        [roles.kepalaSppg]: ['V', 'A'],
        [roles.akuntan]: ['C', 'S'],
        [roles.ahliGizi]: ['N'],
        [roles.asistenLapangan]: ['N'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    menuGizi: {
        [roles.kepalaSppg]: ['V'],
        [roles.akuntan]: ['V'],
        [roles.ahliGizi]: ['C', 'S'],
        [roles.asistenLapangan]: ['N'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    qcMakanan: {
        [roles.kepalaSppg]: ['V'],
        [roles.akuntan]: ['N'],
        [roles.ahliGizi]: ['C', 'S'],
        [roles.asistenLapangan]: ['V'],
        [roles.timProduksi]: ['V'],
        [roles.timPemorsian]: ['V'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    stok: {
        [roles.kepalaSppg]: ['V'],
        [roles.akuntan]: ['C', 'S'],
        [roles.ahliGizi]: ['V'],
        [roles.asistenLapangan]: ['C'],
        [roles.timProduksi]: ['C'],
        [roles.timPemorsian]: ['C'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    produksiHarian: {
        [roles.kepalaSppg]: ['V'],
        [roles.akuntan]: ['V'],
        [roles.ahliGizi]: ['V'],
        [roles.asistenLapangan]: ['V'],
        [roles.timProduksi]: ['C', 'S'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['N'],
        [roles.kebersihan]: ['N']
    },
    distribusi: {
        [roles.kepalaSppg]: ['V'],
        [roles.akuntan]: ['V'],
        [roles.ahliGizi]: ['N'],
        [roles.asistenLapangan]: ['V'],
        [roles.timProduksi]: ['N'],
        [roles.timPemorsian]: ['N'],
        [roles.timPacking]: ['N'],
        [roles.timDistribusi]: ['C', 'S'],
        [roles.kebersihan]: ['N']
    }
};

const approvalTransitions = {
    draft: {
        submit: { role: roles.akuntan, next: 'submitted', audit: true }
    },
    submitted: {
        approve: { role: roles.kepalaSppg, next: 'approved', audit: true },
        requestRevision: { role: roles.kepalaSppg, next: 'revision_requested', audit: true }
    },
    revision_requested: {
        edit: { role: roles.akuntan, next: 'draft', audit: true }
    },
    approved: {
        lock: { role: roles.kepalaSppg, next: 'final', audit: true }
    },
    final: {}
};

function can(role, module, action) {
    return permissionMatrix[module]?.[role]?.includes(action) || false;
}

function transition(status, event, role) {
    const rule = approvalTransitions[status]?.[event];
    if (!rule || rule.role !== role) {
        return { allowed: false, status };
    }

    return {
        allowed: true,
        status: rule.next,
        audit: rule.audit
    };
}

function buildBukuKas({ saldoAwal, penerimaan = [], pengeluaran = [] }) {
    const totalPenerimaan = penerimaan.reduce((sum, row) => sum + row.amount, 0);
    const totalPengeluaran = pengeluaran.reduce((sum, row) => sum + row.amount, 0);

    return {
        totalPenerimaan,
        totalPengeluaran,
        saldoAkhir: saldoAwal + totalPenerimaan - totalPengeluaran
    };
}

function buildRekapPorsi({ produksi, distribusi }) {
    return {
        produksiTotal: produksi.reduce((sum, row) => sum + row.qty, 0),
        distribusiTotal: distribusi.reduce((sum, row) => sum + row.qty, 0),
        selisih: produksi.reduce((sum, row) => sum + row.qty, 0) - distribusi.reduce((sum, row) => sum + row.qty, 0)
    };
}

test('permission matrix blocks non-finance roles from finance modules', () => {
    assert.equal(can(roles.akuntan, 'transaksiKeuangan', actions.createEdit), true);
    assert.equal(can(roles.akuntan, 'transaksiKeuangan', actions.submit), true);
    assert.equal(can(roles.kepalaSppg, 'transaksiKeuangan', actions.view), true);

    for (const role of [roles.ahliGizi, roles.asistenLapangan, roles.timProduksi, roles.timPemorsian, roles.timPacking, roles.timDistribusi, roles.kebersihan]) {
        assert.equal(can(role, 'transaksiKeuangan', actions.createEdit), false, `${role} must not edit finance transactions`);
        assert.equal(can(role, 'laporanKeuangan', actions.approve), false, `${role} must not approve finance reports`);
    }
});

test('only kepala SPPG can approve financial reports', () => {
    assert.equal(can(roles.kepalaSppg, 'laporanKeuangan', actions.approve), true);
    assert.equal(can(roles.akuntan, 'laporanKeuangan', actions.approve), false);
    assert.equal(can(roles.akuntan, 'laporanKeuangan', actions.submit), true);
});

test('operational roles are limited to their assigned modules', () => {
    assert.equal(can(roles.ahliGizi, 'menuGizi', actions.createEdit), true);
    assert.equal(can(roles.ahliGizi, 'qcMakanan', actions.createEdit), true);
    assert.equal(can(roles.timProduksi, 'produksiHarian', actions.submit), true);
    assert.equal(can(roles.timDistribusi, 'distribusi', actions.submit), true);

    assert.equal(can(roles.ahliGizi, 'distribusi', actions.createEdit), false);
    assert.equal(can(roles.timDistribusi, 'qcMakanan', actions.createEdit), false);
    assert.equal(can(roles.timPacking, 'stok', actions.createEdit), false);
});

test('financial approval flow enforces submit, revision, approve, and final lock states', () => {
    let report = { status: 'draft' };

    const rejectedApproval = transition(report.status, 'approve', roles.akuntan);
    assert.equal(rejectedApproval.allowed, false);
    assert.equal(rejectedApproval.status, 'draft');

    const submitted = transition(report.status, 'submit', roles.akuntan);
    assert.deepEqual(submitted, { allowed: true, status: 'submitted', audit: true });
    report.status = submitted.status;

    const revision = transition(report.status, 'requestRevision', roles.kepalaSppg);
    assert.deepEqual(revision, { allowed: true, status: 'revision_requested', audit: true });
    report.status = revision.status;

    const editableAgain = transition(report.status, 'edit', roles.akuntan);
    assert.deepEqual(editableAgain, { allowed: true, status: 'draft', audit: true });
    report.status = 'submitted';

    const approved = transition(report.status, 'approve', roles.kepalaSppg);
    assert.deepEqual(approved, { allowed: true, status: 'approved', audit: true });
    report.status = approved.status;

    const final = transition(report.status, 'lock', roles.kepalaSppg);
    assert.deepEqual(final, { allowed: true, status: 'final', audit: true });
    assert.equal(transition(final.status, 'edit', roles.akuntan).allowed, false);
});

test('buku kas umum balances saldo awal, penerimaan, and pengeluaran', () => {
    const bku = buildBukuKas({
        saldoAwal: 10_000_000,
        penerimaan: [{ amount: 25_000_000 }, { amount: 5_000_000 }],
        pengeluaran: [{ amount: 7_500_000 }, { amount: 3_250_000 }]
    });

    assert.equal(bku.totalPenerimaan, 30_000_000);
    assert.equal(bku.totalPengeluaran, 10_750_000);
    assert.equal(bku.saldoAkhir, 29_250_000);
});

test('rekapitulasi porsi detects production and distribution mismatch', () => {
    const rekap = buildRekapPorsi({
        produksi: [{ qty: 1_000 }, { qty: 500 }],
        distribusi: [{ qty: 900 }, { qty: 450 }]
    });

    assert.equal(rekap.produksiTotal, 1_500);
    assert.equal(rekap.distribusiTotal, 1_350);
    assert.equal(rekap.selisih, 150);
});

