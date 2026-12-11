/**
 * Round a floating number safely to a fixed decimal precision.
 */
export function roundTo(value, decimals = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const factor = 10 ** decimals;
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

/**
 * Calculate total DC solar capacity in kWp from panel wattage (Wp) and panel count.
 */
export function calculateSolarCapacityKwp(panelWattageWp, panelQuantity) {
  const wattage = Number(panelWattageWp);
  const qty = Number(panelQuantity);
  if (!Number.isFinite(wattage) || !Number.isFinite(qty) || wattage <= 0 || qty <= 0) {
    return 0;
  }
  return roundTo((wattage * qty) / 1000, 2);
}

/**
 * Return non-blocking technical warnings when DC array and AC inverter sizing look unusual.
 * Never forces 1:1 parity between DC kWp and AC kW.
 */
export function checkSystemCompatibility({
  systemType,
  panelWattageWp,
  panelQuantity,
  inverterCapacityKw,
  inverterCategoryHint = '',
}) {
  const warnings = [];
  const dcKwp = calculateSolarCapacityKwp(panelWattageWp, panelQuantity);
  const acKw = Number(inverterCapacityKw);

  if (dcKwp > 0 && Number.isFinite(acKw) && acKw > 0) {
    const dcAcRatio = dcKwp / acKw;
    if (dcAcRatio > 1.45) {
      warnings.push(
        `DC array (${dcKwp} kWp) is significantly larger than inverter capacity (${acKw} kW) — DC/AC ratio ${roundTo(dcAcRatio, 2)} may cause clipping.`
      );
    } else if (dcAcRatio < 0.7) {
      warnings.push(
        `Inverter capacity (${acKw} kW) is substantially oversized for the DC array (${dcKwp} kWp) — DC/AC ratio ${roundTo(dcAcRatio, 2)}.`
      );
    }
  }

  if (systemType && inverterCategoryHint) {
    const normalizedHint = inverterCategoryHint.toLowerCase();
    const normalizedType = systemType.toLowerCase();
    if (
      (normalizedType === 'on-grid' && normalizedHint.includes('off-grid')) ||
      (normalizedType === 'off-grid' && normalizedHint.includes('on-grid'))
    ) {
      warnings.push(
        `Selected inverter specification mentions "${inverterCategoryHint}", which may not match ${systemType} system type.`
      );
    }
  }

  return warnings;
}
