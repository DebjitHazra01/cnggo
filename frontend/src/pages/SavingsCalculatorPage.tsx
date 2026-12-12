import React, { useState } from 'react';
import { Calculator, Fuel, Leaf, TrendingDown } from 'lucide-react';

export const SavingsCalculatorPage: React.FC = () => {
  const [dailyKm, setDailyKm] = useState(80);
  const [daysPerMonth, setDaysPerMonth] = useState(26);
  const [compareFuel, setCompareFuel] = useState<'petrol' | 'diesel'>('petrol');

  const [cngRate, setCngRate] = useState(103);
  const [cngMileage, setCngMileage] = useState(24); // km per kg

  const [liquidRate, setLiquidRate] = useState(105);
  const [liquidMileage, setLiquidMileage] = useState(16); // km per litre

  const handleFuelSwitch = (fuel: 'petrol' | 'diesel') => {
    setCompareFuel(fuel);
    if (fuel === 'petrol') {
      setLiquidRate(105);
      setLiquidMileage(16);
    } else {
      setLiquidRate(92);
      setLiquidMileage(19);
    }
  };

  const monthlyKm = dailyKm * daysPerMonth;
  const cngCostPerKm = cngRate / Math.max(1, cngMileage);
  const liquidCostPerKm = liquidRate / Math.max(1, liquidMileage);

  const monthlyCngCost = monthlyKm * cngCostPerKm;
  const monthlyLiquidCost = monthlyKm * liquidCostPerKm;
  const monthlySavings = Math.max(0, monthlyLiquidCost - monthlyCngCost);
  const annualSavings = monthlySavings * 12;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
          <Calculator className="h-4 w-4" /> Fuel Cost Comparison
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          CNG Fuel Savings Calculator
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Estimate your monthly and annual running cost savings when driving on CNG compared to
          petrol or diesel.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="surface-card space-y-5 rounded-2xl p-6 lg:col-span-7">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Compare CNG against
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-100 p-1">
              {(['petrol', 'diesel'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => handleFuelSwitch(f)}
                  className={`rounded-md py-2 text-xs font-semibold capitalize transition ${
                    compareFuel === f
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Daily Distance (km)
              </label>
              <input
                type="number"
                min={5}
                max={600}
                value={dailyKm}
                onChange={(e) => setDailyKm(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Driving Days / Month
              </label>
              <input
                type="number"
                min={1}
                max={31}
                value={daysPerMonth}
                onChange={(e) => setDaysPerMonth(Math.min(31, Math.max(1, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                CNG Price (₹/kg)
              </label>
              <input
                type="number"
                step="0.5"
                min={10}
                value={cngRate}
                onChange={(e) => setCngRate(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                CNG Mileage (km/kg)
              </label>
              <input
                type="number"
                step="0.5"
                min={5}
                value={cngMileage}
                onChange={(e) => setCngMileage(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 capitalize">
                {compareFuel} Price (₹/litre)
              </label>
              <input
                type="number"
                step="0.5"
                min={10}
                value={liquidRate}
                onChange={(e) => setLiquidRate(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 capitalize">
                {compareFuel} Mileage (km/litre)
              </label>
              <input
                type="number"
                step="0.5"
                min={3}
                value={liquidMileage}
                onChange={(e) => setLiquidMileage(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Results Card */}
        <div className="space-y-4 lg:col-span-5">
          <div className="surface-card rounded-2xl border-emerald-200 bg-emerald-50/50 p-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <TrendingDown className="h-4 w-4" /> Estimated Monthly Savings
            </span>
            <p className="mt-2 font-display text-4xl font-extrabold text-emerald-700 tabular-nums">
              ₹{Math.round(monthlySavings).toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-xs text-emerald-900/80 tabular-nums">
              Annual savings: <strong>₹{Math.round(annualSavings).toLocaleString('en-IN')}</strong>{' '}
              across {monthlyKm.toLocaleString('en-IN')} km/month
            </p>
          </div>

          <div className="surface-card rounded-2xl p-5 text-xs">
            <h2 className="font-display text-sm font-bold text-slate-900">Cost Breakdown</h2>
            <dl className="mt-3 space-y-2.5 tabular-nums">
              <div className="flex justify-between">
                <dt className="text-slate-500">CNG running cost / km</dt>
                <dd className="font-bold text-emerald-700">₹{cngCostPerKm.toFixed(2)}/km</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 capitalize">{compareFuel} running cost / km</dt>
                <dd className="font-bold text-slate-900">₹{liquidCostPerKm.toFixed(2)}/km</dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Monthly CNG spend</dt>
                <dd className="font-semibold text-slate-900">
                  ₹{Math.round(monthlyCngCost).toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 capitalize">Monthly {compareFuel} spend</dt>
                <dd className="font-semibold text-slate-900">
                  ₹{Math.round(monthlyLiquidCost).toLocaleString('en-IN')}
                </dd>
              </div>
            </dl>
          </div>

          <div className="surface-card flex items-start gap-3 rounded-2xl p-4 text-xs text-slate-600">
            <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p>
              Pre-filled regional CNG rates use current Kolkata (₹103–105/kg) or Mumbai (₹91.50/kg)
              references. Adjust the rate field for your city.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
