// Runs inside nar.js to use the exact same price, tax and bonus rules.
function financeSnapshot() {
  const rows = [], payroll = [];
  const months = new Set(Object.keys(D.m));
  for (const month of Object.keys(D.m).sort()) {
    const record = M(month);
    for (const half of ['a','p']) {
      for (const [partId, batches] of Object.entries(record[half])) {
        const part = P(partId);
        if (!part && batches.length) throw Error('Нет расценки для партии');
        for (const batch of batches) {
          const quantity = bv(batch);
          const gross = price(part, month) * quantity * (bm(batch) ? D.msK : 1);
          const net = gross * (1 - D.tax / 100);
          const bonus = net * (bm(batch) ? D.premMs : D.prem) / 100;
          rows.push({month, half, day: bd(batch), quantity, gross, net, bonus});
        }
      }
    }
    if (has(month)) months.add(shift(month, 1));
  }
  for (const month of months) {
    const c = calc(month), previous = prevPrem(month);
    const known = previous.man || has(shift(month,-1));
    if (!known && !has(month)) continue;
    payroll.push({month, advance: c.na, second: c.np, net: c.n,
      earnedBonus: c.pr, previousBonus: known ? previous.v : null,
      manual: !!previous.man, total: c.n + previous.v});
  }
  return JSON.stringify({rows, payroll});
}

function financeStatus() {
  const status = JSON.parse(Android.financeStatus());
  $('financeSetup').hidden = status.enabled || status.revoking;
  $('financeControls').style.display = status.enabled || status.revoking ? 'flex' : 'none';
  $('financeSync').disabled = !status.enabled;
  const last = status.last ? new Date(status.last).toLocaleString('ru-RU') : 'ещё не было';
  $('financeState').textContent = status.message + ' · Последняя синхронизация — ' + last;
  return status;
}

function syncSavedOrders(checkSave) {
  try {
    if (!financeStatus().enabled) return;
    const stored = localStorage.getItem('nar');
    if (!stored || (checkSave && stored !== JSON.stringify(D))) throw Error('Ошибка сохранения');
    Android.syncFinance(financeSnapshot());
    financeStatus();
  } catch (error) {
    $('financeState').textContent = 'Синхронизация не выполнена. ' + error.message;
  }
}

if (window.Android && Android.financeStatus) {
  const box = $('financeBox');
  box.hidden = false;
  $('financeOn').onclick = function() {
    const error = Android.enableFinance($('financeUrl').value.trim(), $('financeKey').value.trim());
    $('financeKey').value = '';
    if (error) { $('financeState').textContent = error; return; }
    syncSavedOrders();
  };
  $('financeOff').onclick = function() { Android.revokeFinance(); financeStatus(); };
  $('financeSync').onclick = () => syncSavedOrders();
  let refresh;
  box.ontoggle = function() {
    clearInterval(refresh);
    if (box.open) { financeStatus(); refresh = setInterval(financeStatus, 3000); }
  };
  if (financeStatus().enabled && hadSavedOrders) syncSavedOrders();
}
