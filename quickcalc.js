// Quick position calculator (modal)
window.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `
#qcBtn{position:fixed;left:16px;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:900;border:0;border-radius:99px;padding:12px 18px;font:700 15px Vazirmatn,sans-serif;background:#6d4fd8;color:#fff;box-shadow:0 4px 14px #0005;cursor:pointer}
#qc{margin:auto;--bg:#fff;--tx:#17152b;--sf:#f1f0f8;width:min(380px,92vw);border:0;border-radius:18px;padding:16px;background:var(--bg);color:var(--tx);font:16px/1.7 Vazirmatn,sans-serif;direction:rtl}
#qc.dark{--bg:#221f3d;--tx:#f1effc;--sf:#15132a}
#qc::backdrop{background:#0008}
#qc label{display:block;font-size:14px}
#qc input{box-sizing:border-box;width:100%;font:600 22px system-ui;direction:ltr;text-align:center;padding:8px;border:1px solid #888;border-radius:12px;background:transparent;color:var(--tx)}
#qc button{font:600 16px Vazirmatn,sans-serif;border:0;border-radius:10px;padding:8px;background:var(--sf);color:var(--tx);cursor:pointer}
#qc .g{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
#qc #qcMargin{display:block;width:100%;font:800 34px system-ui;direction:ltr}
#qc .r{display:flex;justify-content:space-between}
#qc .r b{direction:ltr}
#qcWarn{color:#d6455d;font-weight:700}`;
    document.head.appendChild(style);
    document.body.insertAdjacentHTML('beforeend', `
<button type="button" id="qcBtn">⚡ محاسبه سریع</button>
<dialog id="qc" aria-label="محاسبه سریع">
  <label>حد ضرر ٪<input id="qcStop" inputmode="decimal" autocomplete="off"></label>
  <div class="g"><button type="button" data-s="0.5">0.5</button><button type="button" data-s="1">1</button></div>
  <div class="g">
    <label>ریسک ٪<input id="qcRisk" inputmode="decimal" autocomplete="off"></label>
    <label>اهرم<input id="qcLev" inputmode="decimal" autocomplete="off"></label>
  </div>
  <label>مارجین $ (برای کپی بزن)</label>
  <button type="button" id="qcMargin">—</button>
  <div class="r"><span>ارزش پوزیشن</span><b id="qcPos">—</b></div>
  <div class="r"><span>ضرر در استاپ</span><b id="qcLoss">—</b></div>
  <small id="qcInfo"></small>
  <div id="qcWarn" aria-live="polite"></div>
  <div class="g"><button type="button" id="qcNext">معامله‌ی بعدی</button><button type="button" id="qcClose">بستن</button></div>
</dialog>`);
    const $ = id => document.getElementById(id), dlg = $('qc');
    const fmt = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('jm_quick')) || {}; } catch (e) {}
    $('qcRisk').value = saved.risk || '0.5';
    $('qcLev').value = saved.lev || '5';

    function calc() {
        const cap = getEquity(), vip = activeAccount && activeAccount.vipLevel;
        const fee = getTotalFeePercent(vip);
        const [s, r, l] = ['qcStop', 'qcRisk', 'qcLev'].map(i => parseStrictNumber($(i).value));
        try { localStorage.setItem('jm_quick', JSON.stringify({ risk: $('qcRisk').value, lev: $('qcLev').value })); } catch (e) {}
        $('qcInfo').textContent = `موجودی $${fmt(cap)} • ${vipLabel(vip)} • کارمزد ${fee}%`;
        const m = $('qcMargin'), warn = [];
        delete m.dataset.v;
        m.textContent = $('qcPos').textContent = $('qcLoss').textContent = '—';
        if (cap <= 0) warn.push('اول موجودی حساب را ثبت کن.');
        else if (s > 0 && s < 100 && r > 0 && r <= 100 && l >= 1) {
            const loss = cap * r / 100, pos = loss / ((s + fee) / 100), margin = pos / l;
            m.textContent = fmt(margin); m.dataset.v = margin.toFixed(2);
            $('qcPos').textContent = '$' + fmt(pos); $('qcLoss').textContent = '$' + fmt(loss);
            if (margin > cap) warn.push('⚠️ مارجین از موجودی بیشتر است.');
            if (s / 100 >= 1 / l - 0.005) warn.push('⚠️ خطر لیکویید قبل از استاپ.');
        }
        $('qcWarn').textContent = warn.join(' ');
    }
    dlg.addEventListener('input', e => { if (/^[.٫]/.test(e.target.value)) e.target.value = '0' + e.target.value; calc(); });
    dlg.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { $('qcStop').value = b.dataset.s; calc(); });
    $('qcBtn').onclick = () => {
        dlg.classList.toggle('dark', localStorage.getItem('jm_theme') === 'dark');
        calc(); dlg.showModal(); $('qcStop').focus();
    };
    $('qcNext').onclick = () => { $('qcStop').value = ''; calc(); $('qcStop').focus(); };
    $('qcClose').onclick = () => dlg.close();
    $('qcMargin').onclick = () => {
        const m = $('qcMargin'), v = m.dataset.v;
        if (!v || !navigator.clipboard) return;
        navigator.clipboard.writeText(v).then(() => { m.textContent = 'کپی شد'; setTimeout(calc, 900); }, () => {});
    };
});
