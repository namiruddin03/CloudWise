export const SYSTEM = {
  targetUtilisation: 0.70,
  minimumInstances: 1,
  scaleUpDelayHours: 1,
  hoursPerMonth: 720,
  daysPerMonth: 30,
  prices: {
    iaas: { small: { hourly: 4, capacity: 100 }, medium: { hourly: 8, capacity: 200 }, large: { hourly: 16, capacity: 400 } },
    reservedDiscount: 0.40,
    paas: { hourly: 6, capacity: 150 },
    saasPerUser: 150,
    onPremise: { upfront: 240000, amortisationMonths: 36, monthlyMaintenance: 3000 },
    storagePerGB: 2,
    transferPerGB: 5
  }
} as const;
