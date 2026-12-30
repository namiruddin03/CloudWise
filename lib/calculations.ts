import { SYSTEM } from "./config";

export type Workload = {
  name?: string; users: number; traffic: number[]; storageGB: number; dataOutGB: number;
  needsOSControl: boolean; campusData: boolean; template?: string;
};
const ceil = Math.ceil;
const round2 = (n:number) => Math.round((n + Number.EPSILON) * 100) / 100;
const clampInt = (n:number, min:number, max:number) => Math.min(max, Math.max(min, Math.floor(n)));

export function validateWorkload(w: Workload) {
  const errors: string[] = [];
  if (!Number.isFinite(w.users) || w.users < 1 || w.users > 10000000) errors.push("Users must be between 1 and 10,000,000.");
  if (!Array.isArray(w.traffic) || w.traffic.length !== 24) errors.push("Traffic curve must contain exactly 24 hourly values.");
  else if (w.traffic.some(v => !Number.isFinite(v) || v < 0 || v > 10000000)) errors.push("Traffic values must be between 0 and 10,000,000 requests/second.");
  if (!Number.isFinite(w.storageGB) || w.storageGB < 0 || w.storageGB > 10000000) errors.push("Storage must be a non-negative number.");
  if (!Number.isFinite(w.dataOutGB) || w.dataOutGB < 0 || w.dataOutGB > 10000000) errors.push("Data transfer must be a non-negative number.");
  return errors;
}
function instancePlan(traffic:number[], capacity:number) {
  const needed = traffic.map(v => Math.max(SYSTEM.minimumInstances, ceil(v/(capacity*SYSTEM.targetUtilisation))));
  const available:number[] = [];
  for (let h=0; h<24; h++) {
    const previous = h === 0 ? SYSTEM.minimumInstances : available[h-1];
    available.push(Math.min(needed[h], Math.max(SYSTEM.minimumInstances, Math.max(previous, needed[h-1] ?? SYSTEM.minimumInstances))));
  }
  const breaches = needed.map((n,h) => n > available[h] ? h : -1).filter(h => h >= 0);
  const peak = Math.max(...needed);
  const fixedInstanceHours = peak * 24;
  const elasticInstanceHours = available.reduce((a,b)=>a+b,0);
  const waste = fixedInstanceHours ? Math.max(0, (fixedInstanceHours-elasticInstanceHours)/fixedInstanceHours*100) : 0;
  return { needed, available, peak, fixedInstanceHours, elasticInstanceHours, wastePct: round2(waste), breaches };
}
export function estimate(w:Workload) {
  const errors = validateWorkload(w); if (errors.length) throw new Error(errors.join(" "));
  const p = SYSTEM.prices, traffic = w.traffic;
  const storage = round2(w.storageGB*p.storagePerGB), transfer = round2(w.dataOutGB*p.transferPerGB);
  const maxTraffic = Math.max(...traffic);
  const chooseSize = maxTraffic <= 100*p.iaas.small.capacity/100 ? "small" : maxTraffic <= 200*p.iaas.medium.capacity/200 ? "medium" : "large";
  const size = maxTraffic <= 70 ? "small" : maxTraffic <= 140 ? "medium" : "large";
  const capacity = p.iaas[size].capacity, hourly = p.iaas[size].hourly;
  const requiredIaas = traffic.map(v=>Math.max(1,ceil(v/(capacity*SYSTEM.targetUtilisation))));
  const iaasCompute = requiredIaas.reduce((a,b)=>a+b,0) * hourly * 30;
  const reservedCompute = Math.max(1,ceil(maxTraffic/(capacity*SYSTEM.targetUtilisation))) * hourly * 720 * (1-p.reservedDiscount);
  const paasPlan = instancePlan(traffic,p.paas.capacity);
  const paasCompute = paasPlan.available.reduce((a,b)=>a+b,0)*p.paas.hourly*30;
  const saasCompute = w.users*p.saasPerUser;
  const onPremCompute = p.onPremise.upfront/p.onPremise.amortisationMonths+p.onPremise.monthlyMaintenance;
  const costs = [
    { id:"on-demand-iaas", name:"On-demand IaaS", compute:round2(iaasCompute), storage, transfer, total:round2(iaasCompute+storage+transfer), detail:`${size.toUpperCase()} VM, hourly demand-based provisioning` },
    { id:"reserved-iaas", name:"Reserved IaaS", compute:round2(reservedCompute), storage, transfer, total:round2(reservedCompute+storage+transfer), detail:"Peak capacity reserved for all 720 hours; 40% discount" },
    { id:"paas", name:"PaaS", compute:round2(paasCompute), storage, transfer, total:round2(paasCompute+storage+transfer), detail:"₹6/hour per instance; 150 req/s per instance" },
    { id:"saas", name:"SaaS", compute:round2(saasCompute), storage, transfer, total:round2(saasCompute+storage+transfer), detail:"₹150 per user/month; unlimited capacity" },
    { id:"on-premise", name:"On-premise", compute:round2(onPremCompute), storage, transfer, total:round2(onPremCompute+storage+transfer), detail:"₹2,40,000 amortised over 36 months + ₹3,000 upkeep" }
  ].sort((a,b)=>a.total-b.total);
  const recommendation = w.needsOSControl ? "IaaS" : "PaaS";
  const deployment = w.campusData ? "Private Cloud" : "Public Cloud";
  const reasons = [
    w.needsOSControl ? "OS-level control is required, so IaaS provides virtual-machine access." : "OS-level control is not required, so managed PaaS reduces infrastructure operations.",
    w.campusData ? "Campus data residency is required, so a private-cloud deployment is recommended." : "No campus-only data restriction was specified, so public cloud is the simplest fit."
  ];
  const elasticity = instancePlan(traffic,p.paas.capacity);
  const fixedCost = elasticity.peak*24*p.paas.hourly*30;
  const elasticCost = elasticity.elasticInstanceHours*p.paas.hourly*30;
  // Search each reserved base size and select the least-cost reserved + on-demand mix.
  const mixedCandidates = Array.from({length:Math.max(1,elasticity.peak)},(_,i)=>i+1).map(base=>{
    const reserved = base*hourly*720*(1-p.reservedDiscount);
    const peakOnDemand = traffic.reduce((sum,rps)=>{
      const required=Math.max(1,ceil(rps/(capacity*SYSTEM.targetUtilisation)));
      return sum+Math.max(0,required-base)*hourly*30;
    },0);
    return {reservedBaseInstances:base,reservedCost:round2(reserved),onDemandPeakCost:round2(peakOnDemand),total:round2(reserved+peakOnDemand)};
  }).sort((a,b)=>a.total-b.total);
  const cloudAlternative = costs.filter(c=>c.id!=="on-premise").reduce((best,c)=>Math.min(best,c.total),Number.POSITIVE_INFINITY);
  const monthlyAdvantage = cloudAlternative-p.onPremise.monthlyMaintenance;
  const breakEvenMonth = monthlyAdvantage>0 ? ceil(p.onPremise.upfront/monthlyAdvantage) : null;
  return {
    workload:w, recommendation:{serviceModel:recommendation,deploymentModel:deployment,reasons},
    costs, cheapest:costs[0],
    mixedPlan:{...mixedCandidates[0],monthlySavingsVsOnDemand:round2(Math.max(0,iaasCompute-mixedCandidates[0].total))},
    breakEven:{cloudMonthlyCost:round2(cloudAlternative),onPremiseMonthlyUpkeep:p.onPremise.monthlyMaintenance,month:breakEvenMonth},
    elasticity:{...elasticity, fixedMonthlyCost:round2(fixedCost), elasticMonthlyCost:round2(elasticCost), moneySaved:round2(Math.max(0,fixedCost-elasticCost)), slaBreachHours:elasticity.breaches.map(h=>h)},
    assumptions:{...SYSTEM,targetUtilisationPercent:70,monthHours:720,monthDays:30,selectedIaasSize:size}
  };
}
export const templates:Record<string,number[]> = {
  "College ERP":[10,8,7,6,5,8,25,60,90,120,100,80,70,65,90,130,150,110,80,55,35,25,18,12],
  "Food Delivery":[8,5,4,4,8,15,30,45,35,25,30,60,100,80,50,45,65,120,180,160,110,70,35,15],
  "E-commerce":[12,8,6,5,10,20,35,50,65,80,95,110,120,130,145,160,180,200,190,150,100,65,40,22]
};
