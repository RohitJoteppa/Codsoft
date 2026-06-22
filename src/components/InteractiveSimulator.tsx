import React, { useState, useEffect } from "react";
import { ModelStats } from "../types";
import { Sliders, HelpCircle, DollarSign, Sparkles, TrendingUp, HelpCircle as TooltipIcon } from "lucide-react";

interface InteractiveSimulatorProps {
  stats: ModelStats;
  data: Record<string, any>[];
  onScenarioChange?: (scenarios: Record<string, number>) => void;
}

export default function InteractiveSimulator({ stats, data, onScenarioChange }: InteractiveSimulatorProps) {
  // Store default states based on overall averages of the loaded dataset
  const [inputs, setInputs] = useState<Record<string, number>>({});

  useEffect(() => {
    const averages: Record<string, number> = {};
    stats.features.forEach((f) => {
      averages[f] = Math.round(
        data.reduce((sum, d) => sum + Number(d[f] ?? 0), 0) / data.length
      );
    });
    setInputs(averages);
  }, [stats.features, data]);

  // Handle slider drags
  const handleSliderChange = (feature: string, val: number) => {
    const updated = { ...inputs, [feature]: val };
    setInputs(updated);
    if (onScenarioChange) {
      onScenarioChange(updated);
    }
  };

  // Compute live prediction
  let predictedSales = stats.intercept;
  stats.features.forEach((f) => {
    predictedSales += (inputs[f] ?? 0) * (stats.coefficients[f] ?? 0);
  });
  // Sales floor constraint
  predictedSales = Math.max(0, predictedSales);

  // Business metrics calculation constants:
  // Each k$ spent represents $1,000 cost.
  // Let's assume 1k units of product sales earns $9,500 in Revenue (ROI constant conversion)
  const totalSpent = stats.features.reduce((sum, f) => sum + (inputs[f] ?? 0), 0) * 1000;
  const estimatedRevenue = predictedSales * 9500;
  const netProfit = estimatedRevenue - totalSpent;
  const roi = totalSpent === 0 ? 0 : (netProfit / totalSpent) * 100;

  // Let's find historical baseline sales for scale context
  const histSalesList = data.map((d) => Number(d[stats.target] ?? 0));
  const maxHistSales = Math.max(...histSalesList, 25);
  const avgHistSales = histSalesList.reduce((sum, v) => sum + v, 0) / histSalesList.length;

  const getSliderColor = (f: string) => {
    if (f === "TV") return "accent-cyan-500 hover:accent-cyan-400";
    if (f === "Radio") return "accent-rose-500 hover:accent-rose-400";
    if (f === "Newspaper") return "accent-amber-500 hover:accent-amber-400";
    return "accent-indigo-500";
  };

  const getSliderLabelColor = (f: string) => {
    if (f === "TV") return "text-cyan-400";
    if (f === "Radio") return "text-rose-400";
    if (f === "Newspaper") return "text-amber-400";
    return "text-indigo-400";
  };

  if (Object.keys(inputs).length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400 font-mono text-xs">
        Initializing Simulator State...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="interactive-simulator">
      {/* Parameters & Sliders Panel */}
      <div className="lg:col-span-6 bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-semibold text-slate-200">Advertising Expenditures (What-If Controls)</h3>
          </div>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            Drag the sliders to allocate marketing budgets (in thousands of dollars) and observe the resulting mathematical predictions.
          </p>

          <div className="space-y-6">
            {stats.features.map((feature) => {
              const maxRange = feature === "TV" ? 350 : (feature === "Radio" ? 100 : 120);
              const step = 0.5;
              const curValue = inputs[feature] ?? 0;
              return (
                <div key={feature} className="space-y-2" id={`ctrl-${feature}`}>
                  <div className="flex justify-between items-center">
                    <label className={`text-xs font-semibold uppercase tracking-wider ${getSliderLabelColor(feature)}`}>
                      {feature} Budget
                    </label>
                    <span className="font-mono text-xs text-slate-200 bg-slate-950 px-2 py-0.5 rounded border border-slate-800/80">
                      ${curValue.toLocaleString(undefined, { minimumFractionDigits: 1 })}k
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={maxRange}
                    step={step}
                    value={curValue}
                    onChange={(e) => handleSliderChange(feature, parseFloat(e.target.value))}
                    className={`w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer border border-slate-800/50 ${getSliderColor(feature)}`}
                  />
                  <div className="flex justify-between text-xxs text-slate-500 font-mono">
                    <span>$0.0k</span>
                    <span>${(maxRange / 2).toFixed(0)}k</span>
                    <span>${maxRange.toFixed(0)}k</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Dynamic Formula Display */}
        <div className="mt-8 pt-4 border-t border-slate-800/60 text-center">
          <span className="text-xxs uppercase tracking-widest text-slate-500 font-bold">Dynamic Prediction Model Formula</span>
          <div className="mt-2 p-3 bg-slate-950 rounded-xl border border-slate-800/60 font-mono text-xxs sm:text-xs text-indigo-300 overflow-x-auto whitespace-nowrap scrollbar-none">
            <span className="text-emerald-400 font-bold">Sales</span> = <span className="text-slate-300 font-semibold">{stats.intercept.toFixed(3)}</span>
            {stats.features.map((f) => {
              const coef = stats.coefficients[f] ?? 0;
              const sign = coef >= 0 ? " + " : " - ";
              return (
                <span key={`f-${f}`}>
                  <span className="text-slate-400">{sign}</span>
                  <span className="text-slate-200 font-semibold">{Math.abs(coef).toFixed(4)}</span>
                  <span className="text-slate-500"> × </span>
                  <strong className={getSliderLabelColor(f)}>{f}</strong>
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Real-time Sales Forecaster Visuals */}
      <div className="lg:col-span-6 flex flex-col gap-6" id="forecaster-panel">
        
        {/* Sales prediction indicator meter */}
        <div className="bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-xl flex-1 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <h4 className="text-sm font-semibold text-slate-200">Predicted Product Demand Quantity</h4>
              <p className="text-xxs text-slate-400 mt-0.5">Model output (in thousands of physical product units)</p>
            </div>
            <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xxs font-bold uppercase tracking-wider">
              Live Output
            </span>
          </div>

          <div className="my-6 text-center">
            <div className="inline-block relative">
              <span className="text-5xl font-black font-sans text-emerald-400 tracking-tight">
                {predictedSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}k
              </span>
              <span className="text-slate-400 text-xs ml-1 font-medium select-none">units</span>
            </div>

            {/* Distribution benchmark slider */}
            <div className="mt-6 space-y-1 text-left px-2">
              <div className="flex justify-between text-xxs text-slate-400 font-medium font-mono">
                <span>Min historical: {Math.min(...histSalesList).toFixed(1)}k</span>
                <span className="text-slate-400 font-bold">Average historical: {avgHistSales.toFixed(1)}k</span>
                <span>Max historical: {maxHistSales.toFixed(1)}k</span>
              </div>
              <div className="w-full h-1.5 bg-slate-950 rounded-full relative border border-slate-800">
                {/* Pointer marker representing current forecast */}
                <div
                  className="absolute w-3.5 h-3.5 rounded-full bg-emerald-400 border border-slate-950 -top-1 shadow-lg ring-4 ring-emerald-500/20 transform -translate-x-1/2 transition-all duration-300"
                  style={{ left: `${Math.min(100, Math.max(0, (predictedSales / maxHistSales) * 100))}%` }}
                />
                {/* Mean line marker */}
                <div
                  className="absolute w-0.5 h-3 bg-indigo-500 -top-0.5 transform -translate-x-1/2"
                  style={{ left: `${(avgHistSales / maxHistSales) * 100}%` }}
                  title={`Baseline Average: ${avgHistSales.toFixed(1)}k`}
                />
              </div>
            </div>
          </div>

          {/* ROI & Commercial metrics */}
          <div className="grid grid-cols-3 gap-3 border-t border-slate-800/60 pt-4 text-center">
            <div className="flex flex-col">
              <span className="text-xxs text-slate-400 uppercase tracking-widest font-semibold flex items-center justify-center gap-1">
                Spent
              </span>
              <span className="text-sm font-bold font-mono text-slate-100 mt-1">
                ${(totalSpent / 1000).toFixed(1)}k
              </span>
            </div>
            
            <div className="flex flex-col border-x border-slate-800/60">
              <span className="text-xxs text-slate-400 uppercase tracking-widest font-semibold flex items-center justify-center gap-1">
                Net Profit
              </span>
              <span className={`text-sm font-bold font-mono mt-1 ${netProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {netProfit >= 0 ? "+" : ""}${(netProfit / 1000).toFixed(1)}k
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-xxs text-slate-400 uppercase tracking-widest font-semibold flex items-center justify-center gap-1">
                Predicted ROI
              </span>
              <span className={`text-sm font-bold font-mono mt-1 ${roi >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {roi.toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        {/* Informative advice on modeling */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xl text-xs space-y-3 leading-relaxed">
          <h4 className="font-semibold text-slate-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Regression Simulation Insights
          </h4>
          <p className="text-slate-400">
            This simulator predicts sales by applying the OLS trained multipliers to your input budgets. Keep in mind that simple Linear Regression models assume individual investments carry <span className="text-slate-200">perfectly linear effects</span> without saturating limits.
          </p>
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/50 text-slate-400 text-xxs">
            <span className="text-slate-300 font-bold">Python eq:</span> <code className="font-mono text-cyan-400 text-xxs">model.predict([[ {stats.features.map(f => (inputs[f] ?? 0)).join(', ')} ]])</code>
          </div>
        </div>
      </div>
    </div>
  );
}
